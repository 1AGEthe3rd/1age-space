import { lonLatToUtm10N } from "./coordinate-transform.mjs";

function toMetric(point) {
  const p = lonLatToUtm10N(point[0], point[1]);
  return [p.x, p.y];
}

function lineParts(geometry) {
  if (geometry?.type === "LineString") return [geometry.coordinates];
  if (geometry?.type === "MultiLineString") return geometry.coordinates;
  return [];
}

function metricSegments(geometry) {
  const segments = [];
  for (const line of lineParts(geometry)) {
    const points = line.map(toMetric);
    for (let i = 1; i < points.length; i++) segments.push([points[i - 1], points[i]]);
  }
  return segments;
}

function lengthOfSegments(segments) {
  return segments.reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
}

function pointAtDistance(segments, distance) {
  let remaining = distance;
  for (const [a, b] of segments) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (remaining <= length) {
      const t = length === 0 ? 0 : remaining / length;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    remaining -= length;
  }
  return segments.at(-1)?.[1] ?? null;
}

function cross(a, b) {
  return a[0] * b[1] - a[1] * b[0];
}

function segmentIntersection(a, b) {
  const [p, p2] = a, [q, q2] = b;
  const r = [p2[0] - p[0], p2[1] - p[1]];
  const s = [q2[0] - q[0], q2[1] - q[1]];
  const denominator = cross(r, s);
  if (Math.abs(denominator) < 1e-9) return null;
  const qp = [q[0] - p[0], q[1] - p[1]];
  const t = cross(qp, s) / denominator;
  const u = cross(qp, r) / denominator;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return [p[0] + t * r[0], p[1] + t * r[1]];
}

function sampleCrossSection(surfaceFeature, curbSegments, halfReachMeters, maxCurbOffsetMeters) {
  const segments = metricSegments(surfaceFeature.geometry);
  const totalLength = lengthOfSegments(segments);
  if (totalLength < 10) return null;
  const midpoint = pointAtDistance(segments, totalLength / 2);
  const tangentOffset = Math.min(5, totalLength / 4);
  const before = pointAtDistance(segments, totalLength / 2 - tangentOffset);
  const after = pointAtDistance(segments, totalLength / 2 + tangentOffset);
  const dx = after[0] - before[0], dy = after[1] - before[1];
  const magnitude = Math.hypot(dx, dy);
  if (magnitude < 1e-6) return null;
  const normal = [-dy / magnitude, dx / magnitude];
  const transect = [
    [midpoint[0] - normal[0] * halfReachMeters, midpoint[1] - normal[1] * halfReachMeters],
    [midpoint[0] + normal[0] * halfReachMeters, midpoint[1] + normal[1] * halfReachMeters]
  ];
  const signedHits = [];
  for (const curbSegment of curbSegments) {
    const point = segmentIntersection(transect, curbSegment);
    if (!point) continue;
    signedHits.push((point[0] - midpoint[0]) * normal[0] + (point[1] - midpoint[1]) * normal[1]);
  }
  const negative = signedHits.filter(value => value < -0.1);
  const positive = signedHits.filter(value => value > 0.1);
  if (!negative.length || !positive.length) return null;
  const left = Math.max(...negative);
  const right = Math.min(...positive);
  if (Math.abs(left) > maxCurbOffsetMeters || Math.abs(right) > maxCurbOffsetMeters) return null;
  return {
    measuredCurbToCurbMeters: right - left,
    negativeOffsetMeters: left,
    positiveOffsetMeters: right,
    curbIntersectionCount: signedHits.length,
    sampleCenterMetric: midpoint
  };
}

function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
}

export function calibrateHq1MlkRoadWidth({ assetCollections, halfReachMeters = 80, maxCurbOffsetMeters = 40 } = {}) {
  const surface = assetCollections?.streetSurface;
  const curbs = assetCollections?.curbsShoulders;
  if (!surface?.features || !curbs?.features) {
    throw new TypeError("Street Surface and Curbs & Shoulders PBOT collections are required.");
  }
  if (!Number.isFinite(halfReachMeters) || halfReachMeters < 25) {
    throw new RangeError("Cross-section search reach must be at least 25 metres.");
  }
  if (!Number.isFinite(maxCurbOffsetMeters) || maxCurbOffsetMeters <= 0 || maxCurbOffsetMeters >= halfReachMeters) {
    throw new RangeError("maxCurbOffsetMeters must be positive and less than halfReachMeters.");
  }
  const curbSegments = curbs.features
    .filter(feature => Number(feature.properties?.CurbType) === 3110)
    .flatMap(feature => metricSegments(feature.geometry));
  const samples = [];
  const skipped = [];
  for (const feature of surface.features) {
    const properties = feature.properties ?? {};
    const streetName = String(properties.Streetname ?? "").toUpperCase();
    if (!streetName.includes("MARTIN LUTHER KING")) continue;
    const measurement = sampleCrossSection(feature, curbSegments, halfReachMeters, maxCurbOffsetMeters);
    if (!measurement || !Number.isFinite(Number(properties.RoadWidth))) {
      skipped.push(properties.OBJECTID ?? feature.id ?? null);
      continue;
    }
    const rawRoadWidth = Number(properties.RoadWidth);
    const feetHypothesisMeters = rawRoadWidth * 0.3048;
    samples.push({
      surfaceObjectId: properties.OBJECTID ?? feature.id ?? null,
      streetName: properties.Streetname ?? null,
      beginLocation: properties.BegLocation ?? null,
      endLocation: properties.EndLocation ?? null,
      rawRoadWidth,
      measuredCurbToCurbMeters: measurement.measuredCurbToCurbMeters,
      feetHypothesisMeters,
      absoluteErrorIfFeetMeters: Math.abs(measurement.measuredCurbToCurbMeters - feetHypothesisMeters),
      absoluteErrorIfMeters: Math.abs(measurement.measuredCurbToCurbMeters - rawRoadWidth),
      curbIntersectionCount: measurement.curbIntersectionCount
    });
  }
  const feetErrors = samples.map(sample => sample.absoluteErrorIfFeetMeters);
  const withinTwoMeters = feetErrors.filter(error => error <= 2).length;
  const feetHypothesisSupported = samples.length >= 10
    && withinTwoMeters / samples.length >= 0.8
    && percentile(feetErrors, 0.5) <= 1.5;
  return Object.freeze({
    type: "HQ1MlkRoadWidthCalibration",
    method: "midpoint perpendicular transect between nearest blockface curb (CurbType 3110) intersections",
    halfReachMeters,\n    maxCurbOffsetMeters,
    metricCrs: "EPSG:32610",
    sampleCount: samples.length,
    skippedSurfaceObjectIds: Object.freeze(skipped),
    feetHypothesis: Object.freeze({
      metresPerUnit: 0.3048,
      supportedByGeometry: feetHypothesisSupported,
      samplesWithin2Meters: withinTwoMeters,
      medianAbsoluteErrorMeters: percentile(feetErrors, 0.5),
      p90AbsoluteErrorMeters: percentile(feetErrors, 0.9)
    }),
    rawMeterHypothesisMedianAbsoluteErrorMeters: percentile(
      samples.map(sample => sample.absoluteErrorIfMeters), 0.5
    ),
    outliers: Object.freeze(samples.filter(sample => sample.absoluteErrorIfFeetMeters > 2)),
    samples: Object.freeze(samples),
    interpretation: feetHypothesisSupported
      ? "Feet are strongly supported by this curb-geometry cross-check, but the PBOT field metadata does not state the unit; retain the unit as inferred pending authoritative confirmation."
      : "The available geometry does not support a reliable unit inference; keep RoadWidth as an untyped source value."
  });
}
