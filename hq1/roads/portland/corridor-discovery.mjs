// Discover the HQ1 MLK corridor from authoritative Portland centerline endpoints.
// No coordinates, corridor bounds, or intersection names are hard-coded.
import { PORTLAND_GIS_SOURCES } from "./source-registry.mjs";
import { fetchArcGisFeatureCollection, validateFeatureCollection } from "./arcgis-extractor.mjs";

export const HQ1_SEED_ROAD_WHERE = [
  "STREETNAME LIKE '%BROADWAY%'",
  "STREETNAME LIKE '%MARTIN%'",
  "STREETNAME LIKE '%COLUMBIA%'",
  "STREETNAME LIKE '%MLK%'"
].join(" OR ");

export const HQ1_SEED_ROAD_FIELDS = Object.freeze([
  "OBJECTID", "LOCALID", "PREFIX", "STREETNAME", "FTYPE", "DIRECTION",
  "PDX_F_NODE", "PDX_T_NODE", "F_ZLEV", "T_ZLEV", "STRUC_TYPE",
  "UPD_DATE", "Shape_Length"
]);

function normalize(value) {
  return String(value ?? "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
}

export function classifySeedRoad(properties = {}) {
  const name = normalize(properties.STREETNAME);
  if (name.includes("BROADWAY")) return "broadway";
  if (name.includes("COLUMBIA")) return "columbia";
  if (name.includes("MARTIN LUTHER KING") || name === "MLK" || name.startsWith("MLK ")) return "mlk";
  return null;
}

function endpointRecords(feature) {
  const geometry = feature.geometry;
  let startCoordinate;
  let endCoordinate;
  if (geometry?.type === "LineString") {
    const coordinates = geometry.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
    startCoordinate = coordinates[0];
    endCoordinate = coordinates.at(-1);
  } else if (geometry?.type === "MultiLineString") {
    const parts = geometry.coordinates;
    if (!Array.isArray(parts) || !parts.length
      || parts.some(part => !Array.isArray(part) || part.length < 2)) return [];
    startCoordinate = parts[0][0];
    endCoordinate = parts.at(-1).at(-1);
  } else {
    return [];
  }
  const p = feature.properties ?? {};
  const base = {
    objectId: p.OBJECTID ?? feature.id,
    localId: p.LOCALID ?? null,
    prefix: p.PREFIX ?? null,
    streetName: p.STREETNAME ?? null,
    featureType: p.FTYPE ?? null,
    direction: p.DIRECTION ?? null,
    structureType: p.STRUC_TYPE ?? null,
    updateDate: p.UPD_DATE ?? null
  };
  return [
    { ...base, nodeId: p.PDX_F_NODE, zLevel: p.F_ZLEV, coordinate: startCoordinate, endpoint: "from" },
    { ...base, nodeId: p.PDX_T_NODE, zLevel: p.T_ZLEV, coordinate: endCoordinate, endpoint: "to" }
  ].filter(row => row.nodeId !== null && row.nodeId !== undefined && row.nodeId !== "");
}

function sameCoordinate(a, b, toleranceDegrees = 0.0000001) {
  return Math.abs(a[0] - b[0]) <= toleranceDegrees && Math.abs(a[1] - b[1]) <= toleranceDegrees;
}

function junctionsForPair(byNode, roadA, roadB) {
  const matches = [];
  for (const [nodeId, rows] of byNode) {
    const a = rows.filter(row => row.roadClass === roadA);
    const b = rows.filter(row => row.roadClass === roadB);
    if (!a.length || !b.length) continue;
    const pairs = [];
    for (const left of a) for (const right of b) {
      const levelsKnown = left.zLevel !== null && left.zLevel !== undefined
        && right.zLevel !== null && right.zLevel !== undefined;
      const sameLevel = levelsKnown && Number(left.zLevel) === Number(right.zLevel);
      const coincident = sameCoordinate(left.coordinate, right.coordinate);
      pairs.push({ left, right, levelsKnown, sameLevel, coincident });
    }
    const accepted = pairs.filter(pair => pair.levelsKnown && pair.sameLevel && pair.coincident);
    const unresolved = pairs.filter(pair => !pair.levelsKnown || !pair.sameLevel || !pair.coincident);
    if (accepted.length) {
      matches.push({
        nodeId: String(nodeId),
        coordinate: accepted[0].left.coordinate,
        elevationLevel: Number(accepted[0].left.zLevel),
        roadA,
        roadB,
        sourceSegments: [...new Set(accepted.flatMap(pair => [pair.left.objectId, pair.right.objectId]))]
      });
    } else if (unresolved.length) {
      matches.push({
        nodeId: String(nodeId), roadA, roadB, status: "unresolved-grade-or-coordinate",
        evidence: unresolved.map(pair => ({
          sourceSegments: [pair.left.objectId, pair.right.objectId],
          levelsKnown: pair.levelsKnown,
          sameLevel: pair.sameLevel,
          coincident: pair.coincident
        }))
      });
    }
  }
  return matches;
}

export function discoverHq1CorridorIntersections(collection) {
  validateFeatureCollection(collection);
  const byNode = new Map();
  const skippedGeometry = [];
  for (const feature of collection.features) {
    const roadClass = classifySeedRoad(feature.properties);
    if (!roadClass) continue;
    const endpoints = endpointRecords(feature);
    if (!endpoints.length) {
      skippedGeometry.push(feature.properties?.OBJECTID ?? feature.id ?? null);
      continue;
    }
    for (const endpoint of endpoints) {
      const rows = byNode.get(String(endpoint.nodeId)) ?? [];
      rows.push({ ...endpoint, roadClass });
      byNode.set(String(endpoint.nodeId), rows);
    }
  }
  return Object.freeze({
    sourceId: collection.metadata?.sourceId ?? null,
    seedFeatureCount: collection.features.length,
    nodeCount: byNode.size,
    intersections: Object.freeze([
      ...junctionsForPair(byNode, "mlk", "broadway"),
      ...junctionsForPair(byNode, "mlk", "columbia")
    ]),
    skippedGeometryObjectIds: Object.freeze(skippedGeometry)
  });
}

// Geographic envelope is only a query window; source/render geometry stays in its native
// WGS84 coordinates and is later projected to UTM 10N. The local metres-to-degrees
// conversion is suitable for this small Portland-area window, not for measurement.
export function deriveBufferedCorridorEnvelope(intersections, bufferMeters) {
  if (!Array.isArray(intersections) || intersections.length !== 2) {
    throw new TypeError("Exactly two verified corridor intersections are required.");
  }
  if (!Number.isFinite(bufferMeters) || bufferMeters <= 0) {
    throw new RangeError("A positive, explicitly chosen bufferMeters value is required.");
  }
  const required = new Set(["mlk|broadway", "mlk|columbia"]);
  for (const item of intersections) {
    if (!item.coordinate || !Number.isFinite(item.coordinate[0]) || !Number.isFinite(item.coordinate[1])
      || !Number.isFinite(item.elevationLevel)) {
      throw new Error("Corridor boundary requires verified, at-grade intersection coordinates.");
    }
    required.delete(`${item.roadA}|${item.roadB}`);
  }
  if (required.size) throw new Error("Both MLK–Broadway and MLK–Columbia junctions are required.");
  const lons = intersections.map(item => item.coordinate[0]);
  const lats = intersections.map(item => item.coordinate[1]);
  const midLat = lats.reduce((sum, value) => sum + value, 0) / lats.length;
  const latPad = bufferMeters / 111320;
  const lonPad = bufferMeters / (111320 * Math.cos(midLat * Math.PI / 180));
  return Object.freeze({
    xmin: Math.min(...lons) - lonPad,
    ymin: Math.min(...lats) - latPad,
    xmax: Math.max(...lons) + lonPad,
    ymax: Math.max(...lats) + latPad
  });
}

export async function extractHq1SeedRoads({ fetchImpl = globalThis.fetch, pageSize = 2000 } = {}) {
  const source = PORTLAND_GIS_SOURCES.centerlines;
  return fetchArcGisFeatureCollection({
    queryUrl: source.queryUrl,
    sourceId: source.id,
    where: HQ1_SEED_ROAD_WHERE,
    fields: HQ1_SEED_ROAD_FIELDS,
    fetchImpl,
    pageSize
  });
}
