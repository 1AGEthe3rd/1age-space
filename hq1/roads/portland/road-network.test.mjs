import assert from "node:assert/strict";
import test from "node:test";
import { fetchArcGisFeatureCollection, validateFeatureCollection } from "./arcgis-extractor.mjs";
import { lonLatToUtm10N, geoJsonCoordinatesToUtm10N } from "./coordinate-transform.mjs";
import { PORTLAND_GIS_SOURCES, PORTLAND_ROAD_DATA_POLICY } from "./source-registry.mjs";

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
    envelope, fields: ["OBJECTID", "LOCALID"], pageSize: 1, fetchImpl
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
  await assert.rejects(() => fetchArcGisFeatureCollection({ ...base, fetchImpl: async () => response([{ ...feature(2), properties: {} }]) }), /no stable/);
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
