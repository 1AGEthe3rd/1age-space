import { PORTLAND_GIS_SOURCES } from "./source-registry.mjs";
import { fetchArcGisFeatureCollection, validateFeatureCollection } from "./arcgis-extractor.mjs";

function geometryMatches(expected, actual) {
  if (expected === "esriGeometryPoint") return actual === "Point";
  if (expected === "esriGeometryPolyline") return actual === "LineString" || actual === "MultiLineString";
  if (expected === "esriGeometryPolygon") return actual === "Polygon" || actual === "MultiPolygon";
  return false;
}

export async function extractHq1PbotAssets({ envelope, fetchImpl = globalThis.fetch, pageSize = 2000 } = {}) {
  if (!envelope) throw new TypeError("A verified corridor query envelope is required.");
  const source = PORTLAND_GIS_SOURCES.pbot;
  const entries = Object.entries(source.layers);
  const extracted = await Promise.all(entries.map(async ([key, layer]) => {
    const collection = await fetchArcGisFeatureCollection({
      queryUrl: `${source.baseUrl}/${layer.id}/query`,
      sourceId: `pbot-assets-${layer.id}-${key}`,
      envelope,
      where: "1=1",
      fields: layer.fields,
      fetchImpl,
      pageSize
    });
    validateFeatureCollection(collection);
    const mismatches = collection.features
      .filter(feature => !geometryMatches(layer.geometryType, feature.geometry?.type))
      .map(feature => feature.properties?.OBJECTID ?? feature.id ?? null);
    if (mismatches.length) {
      throw new Error(`PBOT layer ${layer.id} returned geometry outside its registered type ${layer.geometryType}; feature IDs: ${mismatches.slice(0, 10).join(", ")}.`);
    }
    return [key, Object.freeze({
      ...collection,
      metadata: Object.freeze({
        ...collection.metadata,
        layerId: layer.id,
        layerName: layer.name,
        role: layer.role,
        geometryType: layer.geometryType
      })
    })];
  }));
  return Object.freeze(Object.fromEntries(extracted));
}

export function summarizeHq1PbotAssets(collections) {
  return Object.freeze(Object.fromEntries(Object.entries(collections).map(([key, collection]) => [
    key,
    Object.freeze({
      sourceId: collection.metadata?.sourceId ?? null,
      layerId: collection.metadata?.layerId ?? null,
      geometryType: collection.metadata?.geometryType ?? null,
      featureCount: collection.features?.length ?? 0,
      pagesFetched: collection.metadata?.pagesFetched ?? 0,
      complete: collection.metadata?.complete === true,
      uniqueIds: new Set(collection.features.map(feature =>
        String(feature.properties?.OBJECTID ?? feature.id)
      )).size
    })
  ])));
}
