const FEET_TO_METERS = 0.3048;

function sourceProfile(bundle, surfaceRecord, calibration) {
  const assetId = surfaceRecord?.assetObjectId ?? null;
  const rawRoadWidth = surfaceRecord?.roadWidthRaw ?? null;
  const rawPaveWidth = surfaceRecord?.paveWidthRaw ?? null;
  const outlierIds = new Set((calibration?.outliers ?? []).map(sample => String(sample.surfaceObjectId)));
  const skippedIds = new Set((calibration?.skippedSurfaceObjectIds ?? []).map(String));
  const sampleById = new Map((calibration?.samples ?? []).map(sample => [String(sample.surfaceObjectId), sample]));
  const calibrationSample = assetId === null ? null : sampleById.get(String(assetId));
  const isOutlier = assetId !== null && outlierIds.has(String(assetId));
  const unitsSupported = calibration?.feetHypothesis?.supportedByGeometry === true;
  const canInferFeet = unitsSupported && rawRoadWidth !== null && rawRoadWidth !== undefined
    && Number.isFinite(Number(rawRoadWidth)) && !isOutlier;
  const sourceGeometry = surfaceRecord?.geometry ?? bundle.geometry;
  const crossSectionStatus = isOutlier
    ? "manual-width-review"
    : canInferFeet
      ? skippedIds.has(String(assetId))
        ? "feet-inferred-global-not-individually-sampled"
        : "feet-inferred-and-individually-calibrated"
      : rawRoadWidth === null
        ? "no-road-width-source-value"
        : "road-width-unit-unverified";

  return Object.freeze({
    centerlineObjectId: bundle.centerlineObjectId,
    streetName: bundle.streetName,
    prefix: bundle.prefix,
    featureType: bundle.featureType,
    centerlineGeometry: bundle.geometry,
    streetSurfaceAssetId: assetId,
    streetSurfaceGeometry: sourceGeometry,
    beginLocation: surfaceRecord?.beginLocation ?? null,
    endLocation: surfaceRecord?.endLocation ?? null,
    roadWidthRaw: rawRoadWidth,
    paveWidthRaw: rawPaveWidth,
    roadWidthMetersInferred: canInferFeet ? Number(rawRoadWidth) * FEET_TO_METERS : null,
    paveWidthMetersInferred: canInferFeet && rawPaveWidth !== null && rawPaveWidth !== undefined && Number.isFinite(Number(rawPaveWidth))
      ? Number(rawPaveWidth) * FEET_TO_METERS : null,
    widthUnitEvidence: unitsSupported ? "feet-strongly-supported-by-curb-geometry; not documented in layer metadata" : "unverified",
    widthUnitsVerifiedByMetadata: false,
    numberOfLanes: surfaceRecord?.numberOfLanes ?? null,
    curbPresent: surfaceRecord?.curbPresent ?? null,
    curbHeightRaw: surfaceRecord?.curbHeightRaw ?? null,
    surfaceType: surfaceRecord?.surfaceType ?? null,
    pavementType: surfaceRecord?.pavementType ?? null,
    measuredCurbToCurbMeters: calibrationSample?.measuredCurbToCurbMeters ?? null,
    widthCalibrationErrorMeters: calibrationSample?.absoluteErrorIfFeetMeters ?? null,
    crossSectionStatus,
    curbRecords: bundle.crossSectionInputs.curbRecords,
    sidewalkRecords: bundle.crossSectionInputs.sidewalkRecords,
    curbRampRecords: bundle.crossSectionInputs.curbRampRecords,
    lineMarkingRecords: bundle.crossSectionInputs.lineMarkingRecords,
    status: "source-linked-profile; lane placement, medians, parking, bike facilities, and vertical offsets still require geometry validation"
  });
}

export function buildHq1RoadProfiles(roadAssetBundles, calibration) {
  if (roadAssetBundles?.type !== "HQ1RoadAssetBundles" || !Array.isArray(roadAssetBundles.bundles)) {
    throw new TypeError("A completed HQ1 road-asset bundle collection is required.");
  }
  const profiles = [];
  for (const bundle of roadAssetBundles.bundles) {
    const records = bundle.crossSectionInputs?.streetSurfaceRecords ?? [];
    if (!records.length) {
      profiles.push(sourceProfile(bundle, null, calibration));
      continue;
    }
    for (const record of records) profiles.push(sourceProfile(bundle, record, calibration));
  }
  const statusCounts = {};
  for (const profile of profiles) {
    statusCounts[profile.crossSectionStatus] = (statusCounts[profile.crossSectionStatus] ?? 0) + 1;
  }
  return Object.freeze({
    type: "HQ1RoadProfiles",
    profileCount: profiles.length,
    sourceCenterlineCount: roadAssetBundles.centerlineCount,
    calibrationSupportedFeet: calibration?.feetHypothesis?.supportedByGeometry === true,
    profiles: Object.freeze(profiles),
    summary: Object.freeze({
      profileCount: profiles.length,
      withInferredRoadWidth: profiles.filter(profile => profile.roadWidthMetersInferred !== null).length,
      withMeasuredCurbWidth: profiles.filter(profile => profile.measuredCurbToCurbMeters !== null).length,
      manualWidthReview: profiles.filter(profile => profile.crossSectionStatus === "manual-width-review").length,
      noRoadWidthSourceValue: profiles.filter(profile => profile.crossSectionStatus === "no-road-width-source-value").length,
      statusCounts: Object.freeze(statusCounts)
    })
  });
}
