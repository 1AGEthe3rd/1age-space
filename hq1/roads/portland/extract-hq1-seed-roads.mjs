// Run with: node hq1/roads/portland/extract-hq1-seed-roads.mjs
// Optional: HQ1_SEED_OUTPUT=/path/to/seed-roads.geojson
// Optional: HQ1_CORRIDOR_BUFFER_METERS=250 (query margin only, not a final district boundary)
// Optional: HQ1_CORRIDOR_OUTPUT=/path/to/corridor-centerlines.geojson
// Optional: HQ1_ROAD_GRAPH_OUTPUT=/path/to/road-graph.json
// Optional: HQ1_ASSET_ALIGNMENT_OUTPUT=/path/to/asset-alignment.json
// Optional: HQ1_ROAD_ASSET_BUNDLES_OUTPUT=/path/to/road-asset-bundles.json
// Optional: HQ1_CROSS_SECTION_CALIBRATION_OUTPUT=/path/to/cross-section-calibration.json
// Optional: HQ1_ROAD_PROFILES_OUTPUT=/path/to/road-profiles.json
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  extractHq1SeedRoads,
  discoverHq1CorridorIntersections,
  deriveBufferedCorridorEnvelope,
  extractHq1CorridorCenterlines
} from "./corridor-discovery.mjs";
import { validateFeatureCollection } from "./arcgis-extractor.mjs";
import { buildPortlandRoadGraph } from "./road-graph.mjs";
import { extractHq1PbotAssets, summarizeHq1PbotAssets } from "./pbot-extractor.mjs";
import { auditHq1AssetAlignment, buildHq1RoadAssetBundles } from "./asset-alignment.mjs";
import { calibrateHq1MlkRoadWidth } from "./cross-section-calibration.mjs";
import { buildHq1RoadProfiles } from "./road-profiles.mjs";

const collection = await extractHq1SeedRoads();
const validation = validateFeatureCollection(collection);
const discovery = discoverHq1CorridorIntersections(collection);
const seedOutputPath = process.env.HQ1_SEED_OUTPUT;
if (seedOutputPath) {
  await writeFile(seedOutputPath, JSON.stringify(collection, null, 2) + "\n", "utf8");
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
  corridorNetwork: null,
  notes: [
    "The envelope is a source-derived query window around verified at-grade junctions.",
    "The buffer is an extraction margin only; it is not a measured road width or final district boundary.",
    "No business, venue, lot, parking, or street-cross-section placement is inferred from this extraction."
  ]
};
const bufferMeters = Number(process.env.HQ1_CORRIDOR_BUFFER_METERS);
const verifiedJunctions = discovery.intersections.length === 2
  && discovery.intersections.every(item =>
    (item.coordinate || (Array.isArray(item.coordinates) && item.coordinates.length > 0))
    && Number.isFinite(item.elevationLevel));
if (Number.isFinite(bufferMeters) && bufferMeters > 0 && verifiedJunctions) {
  report.corridorEnvelope = deriveBufferedCorridorEnvelope(discovery.intersections, bufferMeters);
  report.corridorBufferMeters = bufferMeters;
  const corridor = await extractHq1CorridorCenterlines({ envelope: report.corridorEnvelope });
  const corridorValidation = validateFeatureCollection(corridor);
  const corridorOutputPath = process.env.HQ1_CORRIDOR_OUTPUT;
  if (corridorOutputPath) {
    await writeFile(corridorOutputPath, JSON.stringify(corridor, null, 2) + "\n", "utf8");
  }
  const graph = buildPortlandRoadGraph(corridor);
  const graphOutputPath = process.env.HQ1_ROAD_GRAPH_OUTPUT;
  if (graphOutputPath) {
    await writeFile(graphOutputPath, JSON.stringify(graph, null, 2) + "\n", "utf8");
  }
  report.roadGraph = graph.summary;
  report.roadGraphOutputPath = graphOutputPath ?? null;
  const pbotCollections = await extractHq1PbotAssets({ envelope: report.corridorEnvelope });
  report.pbotAssets = summarizeHq1PbotAssets(pbotCollections);
  const alignment = auditHq1AssetAlignment(corridor, pbotCollections);
  report.assetAlignment = alignment.summaries;
  const alignmentOutputPath = process.env.HQ1_ASSET_ALIGNMENT_OUTPUT;
  if (alignmentOutputPath) {
    await writeFile(alignmentOutputPath, JSON.stringify(alignment, null, 2) + "\n", "utf8");
  }
  report.assetAlignmentOutputPath = alignmentOutputPath ?? null;
  const roadAssetBundles = buildHq1RoadAssetBundles(corridor, pbotCollections, alignment);
  report.roadAssetBundles = roadAssetBundles.summary;
  const roadAssetBundlesOutputPath = process.env.HQ1_ROAD_ASSET_BUNDLES_OUTPUT;
  if (roadAssetBundlesOutputPath) {
    await writeFile(roadAssetBundlesOutputPath, JSON.stringify(roadAssetBundles, null, 2) + "\n", "utf8");
  }
  report.roadAssetBundlesOutputPath = roadAssetBundlesOutputPath ?? null;
  const crossSectionCalibration = calibrateHq1MlkRoadWidth({ assetCollections: pbotCollections });
  report.crossSectionCalibration = {
    method: crossSectionCalibration.method,
    sampleCount: crossSectionCalibration.sampleCount,
    feetHypothesis: crossSectionCalibration.feetHypothesis,
    rawMeterHypothesisMedianAbsoluteErrorMeters: crossSectionCalibration.rawMeterHypothesisMedianAbsoluteErrorMeters,
    outlierSurfaceObjectIds: crossSectionCalibration.outliers.map(sample => sample.surfaceObjectId),
    skippedSurfaceObjectIds: crossSectionCalibration.skippedSurfaceObjectIds,
    interpretation: crossSectionCalibration.interpretation
  };
  const calibrationOutputPath = process.env.HQ1_CROSS_SECTION_CALIBRATION_OUTPUT;
  if (calibrationOutputPath) {
    await writeFile(calibrationOutputPath, JSON.stringify(crossSectionCalibration, null, 2) + "\n", "utf8");
  }
  report.crossSectionCalibrationOutputPath = calibrationOutputPath ?? null;
  const roadProfiles = buildHq1RoadProfiles(roadAssetBundles, crossSectionCalibration);
  report.roadProfiles = roadProfiles.summary;
  const roadProfilesOutputPath = process.env.HQ1_ROAD_PROFILES_OUTPUT;
  if (roadProfilesOutputPath) {
    await writeFile(roadProfilesOutputPath, JSON.stringify(roadProfiles, null, 2) + "\n", "utf8");
  }
  report.roadProfilesOutputPath = roadProfilesOutputPath ?? null;
  const pbotOutputDir = process.env.HQ1_PBOT_OUTPUT_DIR;
  if (pbotOutputDir) {
    await mkdir(pbotOutputDir, { recursive: true });
    report.pbotAssetOutputPaths = {};
    for (const [key, assetCollection] of Object.entries(pbotCollections)) {
      const outputPath = join(pbotOutputDir, `${key}.geojson`);
      await writeFile(outputPath, JSON.stringify(assetCollection, null, 2) + "\n", "utf8");
      report.pbotAssetOutputPaths[key] = outputPath;
    }
  }
  report.corridorNetwork = {
    sourceId: corridor.metadata.sourceId,
    pagesFetched: corridor.metadata.pagesFetched,
    complete: corridor.metadata.complete,
    validation: corridorValidation,
    envelope: corridor.metadata.envelope,
    outputPath: corridorOutputPath ?? null
  };
}
if (seedOutputPath) report.seedGeoJsonPath = seedOutputPath;
console.log(JSON.stringify(report, null, 2));
