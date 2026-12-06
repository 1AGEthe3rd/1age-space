import assert from "node:assert/strict";
import test from "node:test";
import { fetchArcGisFeatureCollection, validateFeatureCollection } from "./arcgis-extractor.mjs";
import { lonLatToUtm10N, geoJsonCoordinatesToUtm10N } from "./coordinate-transform.mjs";
import { PORTLAND_GIS_SOURCES, PORTLAND_ROAD_DATA_POLICY } from "./source-registry.mjs";
import { classifySeedRoad, discoverHq1CorridorIntersections, deriveBufferedCorridorEnvelope, extractHq1CorridorCenterlines } from "./corridor-discovery.mjs";
import { buildPortlandRoadGraph } from "./road-graph.mjs";
import { extractHq1PbotAssets, summarizeHq1PbotAssets } from "./pbot-extractor.mjs";
import { auditHq1AssetAlignment, buildHq1RoadAssetBundles } from "./asset-alignment.mjs";
import { calibrateHq1MlkRoadWidth } from "./cross-section-calibration.mjs";
import { buildHq1RoadProfiles } from "./road-profiles.mjs";

const envelope = { xmin: -122.67, ymin: 45.51, xmax: -122.65, ymax: 45.59 };
const feature = (id, coordinates = [[-122.66, 45.56], [-122.659, 45.561]]) => ({
  type: "Feature", id, properties: { OBJECTID: id, LOCALID: `seg-${id}` },
  geometry: { type: "LineString", coordinates }
});
const response = (features, exceededTransferLimit = false) => ({
  ok: true, json: async () => ({ type: "FeatureCollection", features, exceededTransferLimit })
});
const fetchQueue = queue => async () => queue.shift();

test("source registry separates road centerlines from PBOT physical asset layers", () => {
  assert.equal(PORTLAND_GIS_SOURCES.centerlines.role, "road-centerline-geometry");
  assert.equal(PORTLAND_GIS_SOURCES.pbot.layers.sidewalks.id, 145);
  assert.equal(PORTLAND_ROAD_DATA_POLICY.existingHq1LocalCoordinatesAreGeographicAnchors, false);
});

test("extractor paginates and retains original GeoJSON attributes and coordinates", async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(new URL(url));
    return calls.length === 1 ? response([feature(1)], true) : response([feature(2)]);
  };
  const result = await fetchArcGisFeatureCollection({
    queryUrl: "https://example.test/0/query", sourceId: "test-layer",
    envelope, fields: ["OBJECTID", "LOCALID"], pageSize: 2, fetchImpl
  });
  assert.equal(result.features.length, 2);
  assert.equal(result.features[0].properties.LOCALID, "seg-1");
  assert.deepEqual(result.features[0].geometry.coordinates[0], [-122.66, 45.56]);
  assert.equal(result.metadata.pagesFetched, 2);
  assert.equal(result.metadata.complete, true);
  assert.equal(calls[1].searchParams.get("resultOffset"), "1");
  assert.equal(validateFeatureCollection(result).uniqueIds, 2);
});

test("extractor refuses silent truncation at the page limit", async () => {
  await assert.rejects(() => fetchArcGisFeatureCollection({
    queryUrl: "https://example.test/0/query", sourceId: "test-layer",
    envelope, fields: ["OBJECTID"], pageSize: 1, maxPages: 1,
    fetchImpl: async () => response([feature(1)], true)
  }), /extraction incomplete/);
});

test("extractor rejects an exact-full final page when the page budget prevents checking for more", async () => {
  await assert.rejects(() => fetchArcGisFeatureCollection({
    queryUrl: "https://example.test/0/query", sourceId: "test-layer",
    envelope, fields: ["OBJECTID"], pageSize: 1, maxPages: 1,
    fetchImpl: async () => response([feature(9)], false)
  }), /pagination may continue/);
});

test("extractor rejects duplicate IDs, missing IDs, and invalid geometry", async () => {
  const base = { queryUrl: "https://example.test/0/query", sourceId: "test-layer", envelope, fields: ["OBJECTID"], pageSize: 10 };
  await assert.rejects(() => fetchArcGisFeatureCollection({ ...base, fetchImpl: async () => response([feature(1), feature(1)]) }), /duplicate feature id/);
  await assert.rejects(() => fetchArcGisFeatureCollection({ ...base, fetchImpl: async () => response([{ ...feature(2), id: null, properties: {} }]) }), /no stable/);
  await assert.rejects(() => fetchArcGisFeatureCollection({ ...base, fetchImpl: async () => response([feature(3, [[-122.66, 95], [-122.65, 95]])]) }), /invalid geometry/);
});

test("extractor supports selective named-road seed queries without inventing a corridor envelope", async () => {
  let requested;
  const result = await fetchArcGisFeatureCollection({
    queryUrl: "https://example.test/0/query", sourceId: "seed-roads",
    where: "PREFIX='NE' AND STREETNAME IN ('BROADWAY','MARTIN LUTHER KING JR','COLUMBIA')",
    fields: ["OBJECTID", "STREETNAME", "PDX_F_NODE", "PDX_T_NODE"],
    fetchImpl: async url => { requested = new URL(url); return response([feature(11)]); }
  });
  assert.equal(requested.searchParams.get("where"), "PREFIX='NE' AND STREETNAME IN ('BROADWAY','MARTIN LUTHER KING JR','COLUMBIA')");
  assert.equal(requested.searchParams.has("geometry"), false);
  assert.equal(result.metadata.envelope, null);
});

test("extractor requires a verified finite EPSG:4326 envelope and explicit fields", async () => {
  const base = { queryUrl: "https://example.test/0/query", sourceId: "test-layer", fields: ["OBJECTID"], fetchImpl: async () => response([]) };
  await assert.rejects(() => fetchArcGisFeatureCollection({ ...base, envelope: null }), /envelope/);
  await assert.rejects(() => fetchArcGisFeatureCollection({ ...base, envelope, fields: [] }), /fields array/);
});

test("UTM Zone 10N projection places Portland coordinates in plausible metric coordinates", () => {
  const point = lonLatToUtm10N(-122.6765, 45.5231);
  assert.equal(point.crs, "EPSG:32610");
  assert.ok(point.x > 500000 && point.x < 550000);
  assert.ok(point.y > 5000000 && point.y < 5100000);
  const line = geoJsonCoordinatesToUtm10N([[-122.6765, 45.5231], [-122.6755, 45.5231]]);
  assert.equal(line.length, 2);
  assert.ok(line[1][0] > line[0][0]);
});

test("feature collection validator rejects incomplete snapshots", () => {
  assert.throws(() => validateFeatureCollection({ type: "FeatureCollection", features: [], metadata: { complete: false } }), /incomplete/);
});

const seedFeature = ({ id, name, node, coordinates, fLevel = 0, tLevel = 0, prefix = "NE" }) => ({
  type: "Feature",
  id,
  properties: {
    OBJECTID: id, LOCALID: id + 100, PREFIX: prefix, STREETNAME: name,
    PDX_F_NODE: node, PDX_T_NODE: node + 1, F_ZLEV: fLevel, T_ZLEV: tLevel
  },
  geometry: { type: "LineString", coordinates }
});
const seedCollection = features => ({
  type: "FeatureCollection", features,
  metadata: { sourceId: "portland-seed-test", complete: true }
});

test("seed road classifier tolerates official street-name variants", () => {
  assert.equal(classifySeedRoad({ STREETNAME: "MARTIN LUTHER KING JR" }), "mlk");
  assert.equal(classifySeedRoad({ STREETNAME: "BROADWAY" }), "broadway");
  assert.equal(classifySeedRoad({ STREETNAME: "COLUMBIA" }), "columbia");
  assert.equal(classifySeedRoad({ STREETNAME: "ALBERTA" }), null);
});

test("corridor discovery accepts only shared, coincident, same-level source nodes", () => {
  const data = seedCollection([
    seedFeature({ id: 1, name: "MARTIN LUTHER KING JR", node: 10, coordinates: [[-122.66,45.56],[-122.659,45.56]] }),
    seedFeature({ id: 2, name: "BROADWAY", node: 20, coordinates: [[-122.66,45.56],[-122.66,45.561]] }),
    seedFeature({ id: 3, name: "MARTIN LUTHER KING JR", node: 30, coordinates: [[-122.66,45.57],[-122.659,45.57]] }),
    seedFeature({ id: 4, name: "COLUMBIA", node: 40, coordinates: [[-122.66,45.57],[-122.66,45.571]] })
  ]);
  // Reuse the junction node at the matching endpoint of each road segment.
  data.features[0].properties.PDX_F_NODE = 500;
  data.features[1].properties.PDX_F_NODE = 500;
  data.features[2].properties.PDX_F_NODE = 600;
  data.features[3].properties.PDX_F_NODE = 600;
  const found = discoverHq1CorridorIntersections(data);
  assert.equal(found.intersections.length, 2);
  assert.deepEqual(found.intersections.map(x => x.roadB).sort(), ["broadway", "columbia"]);
  assert.deepEqual(found.intersections.map(x => x.coordinate), [[-122.66,45.56],[-122.66,45.57]]);
});

test("corridor discovery does not accept a grade-separated shared node", () => {
  const data = seedCollection([
    seedFeature({ id: 11, name: "MARTIN LUTHER KING JR", node: 70, coordinates: [[-122.66,45.56],[-122.659,45.56]], fLevel: 1 }),
    seedFeature({ id: 12, name: "BROADWAY", node: 80, coordinates: [[-122.66,45.56],[-122.66,45.561]], fLevel: 0 })
  ]);
  data.features[0].properties.PDX_F_NODE = 900;
  data.features[1].properties.PDX_F_NODE = 900;
  const found = discoverHq1CorridorIntersections(data);
  assert.equal(found.intersections[0].status, "unresolved-grade-or-coordinate");
});

test("corridor envelope requires both verified junctions and an explicit buffer", () => {
  const junctions = [
    { roadA: "mlk", roadB: "broadway", coordinate: [-122.66,45.56], elevationLevel: 0 },
    { roadA: "mlk", roadB: "columbia", coordinate: [-122.66,45.57], elevationLevel: 0 }
  ];
  const bounds = deriveBufferedCorridorEnvelope(junctions, 250);
  assert.ok(bounds.xmin < -122.66 && bounds.xmax > -122.66);
  assert.ok(bounds.ymin < 45.56 && bounds.ymax > 45.57);
  assert.throws(() => deriveBufferedCorridorEnvelope(junctions, 0), /positive/);
  assert.throws(() => deriveBufferedCorridorEnvelope(junctions.slice(0, 1), 250), /Exactly two/);
});

test("corridor discovery reads source endpoints from multipart centerlines", () => {
  const mlk = seedFeature({ id: 21, name: "MARTIN LUTHER KING JR", node: 210,
    coordinates: [[-122.66, 45.56], [-122.659, 45.56]] });
  const broadway = seedFeature({ id: 22, name: "BROADWAY", node: 220,
    coordinates: [[-122.66, 45.56], [-122.66, 45.561]] });
  mlk.properties.PDX_F_NODE = 1200;
  broadway.properties.PDX_F_NODE = 1200;
  broadway.geometry = {
    type: "MultiLineString",
    coordinates: [
      [[-122.66, 45.56], [-122.66, 45.5605]],
      [[-122.66, 45.5606], [-122.66, 45.561]]
    ]
  };
  const found = discoverHq1CorridorIntersections(seedCollection([mlk, broadway]));
  assert.equal(found.intersections[0].nodeId, "1200");
  assert.deepEqual(found.intersections[0].coordinate, [-122.66, 45.56]);
  assert.deepEqual(found.skippedGeometryObjectIds, []);
});

test("Columbia carriageway nodes connected by a Columbia centerline collapse into one junction complex", () => {
  const data = seedCollection([
    seedFeature({ id: 31, name: "MARTIN LUTHER KING JR", node: 310,
      coordinates: [[-122.661, 45.56], [-122.66, 45.56]] }),
    seedFeature({ id: 32, name: "MARTIN LUTHER KING JR", node: 320,
      coordinates: [[-122.6611, 45.56], [-122.6601, 45.56]] }),
    seedFeature({ id: 33, name: "COLUMBIA", node: 3000,
      coordinates: [[-122.66, 45.56], [-122.6601, 45.56]] }),
    seedFeature({ id: 34, name: "MARTIN LUTHER KING JR", node: 410,
      coordinates: [[-122.662, 45.55], [-122.661, 45.55]] }),
    seedFeature({ id: 35, name: "BROADWAY", node: 420,
      coordinates: [[-122.661, 45.55], [-122.661, 45.551]] })
  ]);
  data.features[0].properties.PDX_T_NODE = 3000;
  data.features[1].properties.PDX_T_NODE = 3001;
  data.features[2].properties.PDX_F_NODE = 3000;
  data.features[2].properties.PDX_T_NODE = 3001;
  data.features[3].properties.PDX_T_NODE = 4000;
  data.features[4].properties.PDX_F_NODE = 4000;
  const found = discoverHq1CorridorIntersections(data);
  assert.equal(found.intersections.length, 2);
  const columbia = found.intersections.find(item => item.roadB === "columbia");
  assert.equal(columbia.status, "verified-multi-node-junction-complex");
  assert.deepEqual(columbia.nodeIds, ["3000", "3001"]);
  assert.deepEqual(columbia.connectorSegments, [33]);
  const bounds = deriveBufferedCorridorEnvelope(found.intersections, 100);
  assert.ok(bounds.xmin < -122.6601);
  assert.ok(bounds.xmax > -122.66);
});

test("full corridor extraction uses only the verified envelope and registered source fields", async () => {
  let requested;
  const result = await extractHq1CorridorCenterlines({
    envelope: { xmin: -122.67, ymin: 45.53, xmax: -122.65, ymax: 45.59 },
    fetchImpl: async url => {
      requested = new URL(url);
      return response([feature(99)]);
    }
  });
  assert.equal(result.metadata.sourceId, "portland-public-street-centerlines-0-corridor");
  assert.equal(requested.searchParams.get("geometryType"), "esriGeometryEnvelope");
  assert.deepEqual(JSON.parse(requested.searchParams.get("geometry")), {
    xmin: -122.67, ymin: 45.53, xmax: -122.65, ymax: 45.59
  });
  assert.ok(requested.searchParams.get("outFields").includes("PDX_F_NODE"));
});

test("road graph separates a shared source node by elevation level", () => {
  const first = feature(501);
  first.properties = {
    OBJECTID: 501, LOCALID: 501, STREETNAME: "MLK", PREFIX: "NE", FTYPE: "BLVD",
    PDX_F_NODE: 100, PDX_T_NODE: 101, F_ZLEV: 2, T_ZLEV: 1,
    DIRECTION: 2, STRUC_TYPE: 21, Shape_Length: 50
  };
  const second = feature(502);
  second.properties = {
    OBJECTID: 502, LOCALID: 502, STREETNAME: "UP", PREFIX: "NE", FTYPE: "RR",
    PDX_F_NODE: 100, PDX_T_NODE: 102, F_ZLEV: 1, T_ZLEV: 1,
    DIRECTION: 3, STRUC_TYPE: 10, Shape_Length: 70
  };
  const graph = buildPortlandRoadGraph(seedCollection([first, second]));
  assert.equal(graph.summary.edgeCount, 2);
  assert.equal(graph.summary.nodeCount, 4);
  assert.equal(graph.summary.componentCount, 2);
  assert.equal(graph.summary.gradeTransitionEdgeCount, 1);
  assert.equal(graph.summary.railwayCandidateEdgeCount, 1);
  assert.deepEqual(graph.summary.sourceNodeIdsAtMultipleElevations, [
    { sourceNodeId: "100", elevationLevels: ["2", "1"] }
  ]);
  assert.equal(graph.edges.find(edge => edge.id === "501").direction, "from-to-only");
  assert.equal(graph.edges.find(edge => edge.id === "502").direction, "to-from-only");
});

test("PBOT asset extraction retains each registered geometry type and schema", async () => {
  const geometryByLayer = {
    127: { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] },
    130: { type: "Point", coordinates: [-122.66, 45.56] },
    136: { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] },
    140: { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] },
    145: { type: "Polygon", coordinates: [[[-122.66, 45.56], [-122.659, 45.56], [-122.659, 45.561], [-122.66, 45.56]]] }
  };
  const requests = [];
  const collections = await extractHq1PbotAssets({
    envelope,
    fetchImpl: async url => {
      const parsed = new URL(url);
      requests.push(parsed);
      const layerId = Number(parsed.pathname.split("/").at(-2));
      return response([{
        type: "Feature", id: layerId,
        properties: { OBJECTID: layerId },
        geometry: geometryByLayer[layerId]
      }]);
    }
  });
  assert.equal(Object.keys(collections).length, 5);
  assert.equal(collections.curbRamps.features[0].geometry.type, "Point");
  assert.equal(collections.sidewalks.features[0].geometry.type, "Polygon");
  assert.equal(collections.lineMarkings.features[0].geometry.type, "LineString");
  assert.ok(requests.every(request => request.searchParams.get("geometryType") === "esriGeometryEnvelope"));
  assert.ok(requests.find(request => request.pathname.endsWith("/130/query")).searchParams.get("outFields").includes("ADAWarnings"));
  assert.ok(requests.find(request => request.pathname.endsWith("/140/query")).searchParams.get("outFields").includes("NumberOfLanes"));
  const summary = summarizeHq1PbotAssets(collections);
  assert.equal(summary.curbRamps.featureCount, 1);
  assert.equal(summary.sidewalks.geometryType, "esriGeometryPolygon");
});

test("PBOT extractor rejects a source layer returning the wrong geometry family", async () => {
  await assert.rejects(() => extractHq1PbotAssets({
    envelope,
    fetchImpl: async url => {
      const layerId = Number(new URL(url).pathname.split("/").at(-2));
      return response([{
        type: "Feature", id: layerId,
        properties: { OBJECTID: layerId },
        geometry: { type: "Polygon", coordinates: [[[-122.66, 45.56], [-122.659, 45.56], [-122.659, 45.561], [-122.66, 45.56]]] }
      }]);
    }
  }), /geometry outside its registered type/);
});

test("PBOT asset alignment uses metric geometry and exact street names when available", () => {
  const centerlines = seedCollection([
    {
      type: "Feature", id: 701,
      properties: { OBJECTID: 701, PREFIX: "NE", STREETNAME: "MARTIN LUTHER KING JR", FTYPE: "BLVD" },
      geometry: { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] }
    },
    {
      type: "Feature", id: 702,
      properties: { OBJECTID: 702, PREFIX: "NE", STREETNAME: "ALBERTA", FTYPE: "ST" },
      geometry: { type: "LineString", coordinates: [[-122.66001, 45.56015], [-122.65901, 45.56015]] }
    }
  ]);
  const assets = {
    streetSurface: seedCollection([{
      type: "Feature", id: 801,
      properties: { OBJECTID: 801, Streetname: "NE MARTIN LUTHER KING JR BLVD" },
      geometry: { type: "LineString", coordinates: [[-122.66, 45.56005], [-122.659, 45.56005]] }
    }]),
    curbRamps: seedCollection([{
      type: "Feature", id: 802, properties: { OBJECTID: 802 },
      geometry: { type: "Point", coordinates: [-122.66, 45.56005] }
    }]),
    sidewalks: seedCollection([{
      type: "Feature", id: 803, properties: { OBJECTID: 803 },
      geometry: { type: "Polygon", coordinates: [[
        [-122.66, 45.56005], [-122.659, 45.56005],
        [-122.659, 45.5601], [-122.66, 45.5601], [-122.66, 45.56005]
      ]] }
    }])
  };
  const audit = auditHq1AssetAlignment(centerlines, assets);
  const surface = audit.associations.streetSurface[0];
  assert.equal(surface.nearestCenterlineObjectId, 701);
  assert.equal(surface.candidateMode, "exact-street-name");
  assert.ok(surface.distanceMeters > 5 && surface.distanceMeters < 6);
  assert.equal(audit.associations.curbRamps[0].candidateMode, "nearest-spatial");
  assert.ok(audit.associations.curbRamps[0].distanceMeters > 5);
  assert.ok(audit.summaries.sidewalks.maxDistanceMeters > 5);
});

test("PBOT asset alignment flags assets beyond the review distance", () => {
  const centerlines = seedCollection([{
    type: "Feature", id: 711,
    properties: { OBJECTID: 711, PREFIX: "NE", STREETNAME: "MLK", FTYPE: "BLVD" },
    geometry: { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] }
  }]);
  const assets = {
    curbRamps: seedCollection([{
      type: "Feature", id: 812, properties: { OBJECTID: 812 },
      geometry: { type: "Point", coordinates: [-122.66, 45.561] }
    }])
  };
  const audit = auditHq1AssetAlignment(centerlines, assets, { reviewDistanceMeters: 25 });
  assert.equal(audit.associations.curbRamps[0].status, "review-distance-exceeded");
});

test("road asset bundles retain matched IDs and exclude distance outliers from cross-section inputs", () => {
  const centerlines = seedCollection([{
    type: "Feature", id: 901,
    properties: { OBJECTID: 901, PREFIX: "NE", STREETNAME: "MARTIN LUTHER KING JR", FTYPE: "BLVD" },
    geometry: { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] }
  }]);
  const assets = {
    streetSurface: seedCollection([
      {
        type: "Feature", id: 911,
        properties: { OBJECTID: 911, Streetname: "NE MARTIN LUTHER KING JR BLVD", RoadWidth: 58, NumberOfLanes: 4 },
        geometry: { type: "LineString", coordinates: [[-122.66, 45.56005], [-122.659, 45.56005]] }
      },
      {
        type: "Feature", id: 912,
        properties: { OBJECTID: 912, Streetname: "NE MARTIN LUTHER KING JR BLVD" },
        geometry: { type: "LineString", coordinates: [[-122.66, 45.561], [-122.659, 45.561]] }
      }
    ])
  };
  const audit = auditHq1AssetAlignment(centerlines, assets);
  const bundles = buildHq1RoadAssetBundles(centerlines, assets, audit);
  assert.equal(bundles.summary.centerlinesWithStreetSurface, 1);
  assert.equal(bundles.summary.reviewItemCount, 1);
  assert.deepEqual(bundles.bundles[0].crossSectionInputs.streetSurfaceRecords.map(record => record.assetObjectId), [911]);
  assert.equal(bundles.bundles[0].crossSectionInputs.streetSurfaceRecords[0].widthUnitsVerified, false);
  assert.equal(bundles.bundles[0].crossSectionInputs.streetSurfaceRecords[0].numberOfLanes, 4);
  assert.equal(bundles.bundles[0].crossSectionInputs.streetSurfaceRecords[0].roadWidthRaw, 58);
  assert.equal(bundles.bundles[0].reviewItems[0].assetObjectId, 912);
});

test("MLK curb transect calibration compares raw RoadWidth against a feet hypothesis", () => {
  const offset = 9 / 111320;
  const surface = seedCollection([{
    type: "Feature", id: 1001,
    properties: {
      OBJECTID: 1001, Streetname: "NE MARTIN LUTHER KING JR BLVD",
      RoadWidth: 59, BegLocation: "A ST", EndLocation: "B ST"
    },
    geometry: { type: "LineString", coordinates: [[-122.661, 45.56], [-122.659, 45.56]] }
  }]);
  const curbs = seedCollection([
    {
      type: "Feature", id: 1002, properties: { OBJECTID: 1002, CurbType: 3110 },
      geometry: { type: "LineString", coordinates: [[-122.661, 45.56 - offset], [-122.659, 45.56 - offset]] }
    },
    {
      type: "Feature", id: 1003, properties: { OBJECTID: 1003, CurbType: 3110 },
      geometry: { type: "LineString", coordinates: [[-122.661, 45.56 + offset], [-122.659, 45.56 + offset]] }
    }
  ]);
  const result = calibrateHq1MlkRoadWidth({ assetCollections: { streetSurface: surface, curbsShoulders: curbs } });
  assert.equal(result.sampleCount, 1);
  assert.ok(result.samples[0].absoluteErrorIfFeetMeters < 0.2);
  assert.ok(result.samples[0].absoluteErrorIfMeters > 30);
  assert.equal(result.feetHypothesis.supportedByGeometry, false);
});

test("MLK width calibration skips transects without two curb-side intersections", () => {
  const surface = seedCollection([{
    type: "Feature", id: 1011,
    properties: { OBJECTID: 1011, Streetname: "NE MARTIN LUTHER KING JR BLVD", RoadWidth: 58 },
    geometry: { type: "LineString", coordinates: [[-122.661, 45.56], [-122.659, 45.56]] }
  }]);
  const curbs = seedCollection([{
    type: "Feature", id: 1012, properties: { OBJECTID: 1012, CurbType: 3110 },
    geometry: { type: "LineString", coordinates: [[-122.661, 45.56 + 0.00008], [-122.659, 45.56 + 0.00008]] }
  }]);
  const result = calibrateHq1MlkRoadWidth({ assetCollections: { streetSurface: surface, curbsShoulders: curbs } });
  assert.equal(result.sampleCount, 0);
  assert.deepEqual(result.skippedSurfaceObjectIds, [1011]);
});

test("road profiles convert source widths only when geometry supports feet and the record is not an outlier", () => {
  const line = { type: "LineString", coordinates: [[-122.66, 45.56], [-122.659, 45.56]] };
  const bundles = {
    type: "HQ1RoadAssetBundles",
    centerlineCount: 2,
    bundles: [
      {
        centerlineObjectId: 1, streetName: "MARTIN LUTHER KING JR", prefix: "NE", featureType: "BLVD",
        geometry: line,
        crossSectionInputs: {
          streetSurfaceRecords: [{
            assetObjectId: 911, beginLocation: "A ST", endLocation: "B ST",
            roadWidthRaw: 58, paveWidthRaw: 50, numberOfLanes: 4, curbPresent: "Y",
            curbHeightRaw: 6, surfaceType: "AC/AC", pavementType: "AC/AC", geometry: line
          }, {
            assetObjectId: 912, beginLocation: "B ST", endLocation: "C ST",
            roadWidthRaw: 48, paveWidthRaw: 46, numberOfLanes: 4, curbPresent: "Y",
            curbHeightRaw: 6, surfaceType: "AC/AC", pavementType: "AC/AC", geometry: line
          }],
          curbRecords: [], sidewalkRecords: [], curbRampRecords: [], lineMarkingRecords: []
        }
      },
      {
        centerlineObjectId: 2, streetName: "ALBERTA", prefix: "NE", featureType: "ST",
        geometry: line,
        crossSectionInputs: { streetSurfaceRecords: [], curbRecords: [], sidewalkRecords: [], curbRampRecords: [], lineMarkingRecords: [] }
      }
    ]
  };
  const calibration = {
    feetHypothesis: { supportedByGeometry: true },
    samples: [{ surfaceObjectId: 911, measuredCurbToCurbMeters: 17.7, absoluteErrorIfFeetMeters: 0.02 }],
    outliers: [{ surfaceObjectId: 912 }], skippedSurfaceObjectIds: []
  };
  const profiles = buildHq1RoadProfiles(bundles, calibration);
  assert.equal(profiles.profileCount, 3);
  assert.ok(Math.abs(profiles.profiles[0].roadWidthMetersInferred - 17.6784) < 1e-6);
  assert.ok(Math.abs(profiles.profiles[0].paveWidthMetersInferred - 15.24) < 1e-6);
  assert.equal(profiles.profiles[0].crossSectionStatus, "feet-inferred-and-individually-calibrated");
  assert.equal(profiles.profiles[1].roadWidthMetersInferred, null);
  assert.equal(profiles.profiles[1].crossSectionStatus, "manual-width-review");
  assert.equal(profiles.profiles[2].roadWidthMetersInferred, null);
  assert.equal(profiles.profiles[2].crossSectionStatus, "no-road-width-source-value");
});
