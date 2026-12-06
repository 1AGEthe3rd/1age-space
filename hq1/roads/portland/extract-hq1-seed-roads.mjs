// Run with: node hq1/roads/portland/extract-hq1-seed-roads.mjs
// Optional: HQ1_SEED_OUTPUT=/path/to/seed-roads.geojson
// Optional: HQ1_CORRIDOR_BUFFER_METERS=250 (only used after both junctions validate)
import { writeFile } from "node:fs/promises";
import { extractHq1SeedRoads, discoverHq1CorridorIntersections, deriveBufferedCorridorEnvelope } from "./corridor-discovery.mjs";
import { validateFeatureCollection } from "./arcgis-extractor.mjs";

const collection = await extractHq1SeedRoads();
const validation = validateFeatureCollection(collection);
const discovery = discoverHq1CorridorIntersections(collection);
const outputPath = process.env.HQ1_SEED_OUTPUT;
if (outputPath) {
  await writeFile(outputPath, JSON.stringify(collection, null, 2) + "\n", "utf8");
}

const report = {
  source: collection.metadata.sourceId,
  query: collection.metadata.where,
  outputCrs: collection.metadata.outputCrs,
  pagesFetched: collection.metadata.pagesFetched,
  complete: collection.metadata.complete,
  validation,
  discovery,
  corridorEnvelope: null,
  notes: [
    "No corridor envelope is emitted unless both at-grade junctions are uniquely identified.",
    "A buffer is a query-window parameter, not a measured road width or street cross-section."
  ]
};
const bufferMeters = Number(process.env.HQ1_CORRIDOR_BUFFER_METERS);
if (Number.isFinite(bufferMeters) && bufferMeters > 0 && discovery.intersections.length === 2
  && discovery.intersections.every(item => (item.coordinate || (Array.isArray(item.coordinates) && item.coordinates.length > 0))\n    && Number.isFinite(item.elevationLevel))) {
  report.corridorEnvelope = deriveBufferedCorridorEnvelope(discovery.intersections, bufferMeters);
  report.corridorBufferMeters = bufferMeters;
}
if (outputPath) report.seedGeoJsonPath = outputPath;
console.log(JSON.stringify(report, null, 2));
