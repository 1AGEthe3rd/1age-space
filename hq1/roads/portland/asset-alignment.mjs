import { lonLatToUtm10N } from "./coordinate-transform.mjs";

function toMetric(point) {
  const projected = lonLatToUtm10N(point[0], point[1]);
  return [projected.x, projected.y];
}

function normalizeName(value) {
  return String(value ?? "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function geometryPrimitives(geometry) {
  const points = [];
  const segments = [];
  const polygons = [];
  const addLine = coordinates => {
    const metric = coordinates.map(toMetric);
    points.push(...metric);
    for (let i = 1; i < metric.length; i++) segments.push([metric[i - 1], metric[i]]);
  };
  const addPolygon = rings => {
    const metricRings = rings.map(ring => ring.map(toMetric));
    polygons.push(metricRings);
    for (const ring of metricRings) {
      points.push(...ring);
      for (let i = 1; i < ring.length; i++) segments.push([ring[i - 1], ring[i]]);
    }
  };
  switch (geometry?.type) {
    case "Point":
      points.push(toMetric(geometry.coordinates));
      break;
    case "MultiPoint":
      points.push(...geometry.coordinates.map(toMetric));
      break;
    case "LineString":
      addLine(geometry.coordinates);
      break;
    case "MultiLineString":
      for (const line of geometry.coordinates) addLine(line);
      break;
    case "Polygon":
      addPolygon(geometry.coordinates);
      break;
    case "MultiPolygon":
      for (const polygon of geometry.coordinates) addPolygon(polygon);
      break;
    default:
      throw new TypeError(`Unsupported asset geometry type: ${geometry?.type ?? "missing"}.`);
  }
  return { points, segments, polygons };
}

function bounds(primitives) {
  const points = primitives.points;
  if (!points.length) throw new Error("Geometry has no metric coordinates.");
  return {
    minX: Math.min(...points.map(p => p[0])),
    minY: Math.min(...points.map(p => p[1])),
    maxX: Math.max(...points.map(p => p[0])),
    maxY: Math.max(...points.map(p => p[1]))
  };
}

function boundsDistance(a, b) {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dy = Math.max(0, a.minY - b.maxY, b.minY - a.maxY);
  return Math.hypot(dx, dy);
}

function pointSegmentDistance(point, segment) {
  const [a, b] = segment;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point[0] - a[0], point[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / lengthSquared));
  return Math.hypot(point[0] - (a[0] + t * dx), point[1] - (a[1] + t * dy));
}

function orientation(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function segmentsIntersect(a, b) {
  const [p1, p2] = a, [q1, q2] = b;
  const o1 = orientation(p1, p2, q1), o2 = orientation(p1, p2, q2);
  const o3 = orientation(q1, q2, p1), o4 = orientation(q1, q2, p2);
  const epsilon = 1e-9;
  if (((o1 > epsilon && o2 < -epsilon) || (o1 < -epsilon && o2 > epsilon))
    && ((o3 > epsilon && o4 < -epsilon) || (o3 < -epsilon && o4 > epsilon))) return true;
  return pointSegmentDistance(q1, a) < epsilon || pointSegmentDistance(q2, a) < epsilon
    || pointSegmentDistance(p1, b) < epsilon || pointSegmentDistance(p2, b) < epsilon;
}

function segmentDistance(a, b) {
  if (segmentsIntersect(a, b)) return 0;
  return Math.min(
    pointSegmentDistance(a[0], b),
    pointSegmentDistance(a[1], b),
    pointSegmentDistance(b[0], a),
    pointSegmentDistance(b[1], a)
  );
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    const crosses = ((a[1] > point[1]) !== (b[1] > point[1]))
      && point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0];
    if (crosses) inside = !inside;
  }
  return inside;
}

function pointInPolygon(point, rings) {
  if (!rings.length || !pointInRing(point, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) if (pointInRing(point, rings[i])) return false;
  return true;
}

function distanceToCenterline(asset, centerline) {
  let best = Infinity;
  if (asset.polygons.length) {
    for (const polygon of asset.polygons) {
      if (centerline.points.some(point => pointInPolygon(point, polygon))) return 0;
    }
  }
  if (asset.points.length) {
    for (const point of asset.points) {
      for (const segment of centerline.segments) {
        const d = pointSegmentDistance(point, segment);
        if (d < best) best = d;
        if (best === 0) return 0;
      }
    }
  }
  if (asset.segments.length) {
    for (const assetSegment of asset.segments) {
      for (const centerSegment of centerline.segments) {
        const d = segmentDistance(assetSegment, centerSegment);
        if (d < best) best = d;
        if (best === 0) return 0;
      }
    }
  }
  return best;
}

function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
}

export function auditHq1AssetAlignment(centerlineCollection, assetCollections, { reviewDistanceMeters = 25 } = {}) {
  if (centerlineCollection?.type !== "FeatureCollection" || !Array.isArray(centerlineCollection.features)
    || centerlineCollection.metadata?.complete === false) {
    throw new TypeError("A complete centerline FeatureCollection is required.");
  }
  if (!Number.isFinite(reviewDistanceMeters) || reviewDistanceMeters <= 0) {
    throw new RangeError("reviewDistanceMeters must be positive.");
  }
  const centerlines = centerlineCollection.features.map(feature => {
    const properties = feature.properties ?? {};
    const name = normalizeName([properties.PREFIX, properties.STREETNAME, properties.FTYPE].filter(Boolean).join(" "));
    const primitives = geometryPrimitives(feature.geometry);
    return {
      objectId: properties.OBJECTID ?? feature.id,
      name,
      streetName: properties.STREETNAME ?? null,
      primitives,
      bounds: bounds(primitives)
    };
  });
  const centerlinesByName = new Map();
  for (const centerline of centerlines) {
    const entries = centerlinesByName.get(centerline.name) ?? [];
    entries.push(centerline);
    centerlinesByName.set(centerline.name, entries);
  }

  const associations = {};
  const summaries = {};
  for (const [layerKey, collection] of Object.entries(assetCollections)) {
    if (collection?.type !== "FeatureCollection" || !Array.isArray(collection.features)
      || collection.metadata?.complete === false) {
      throw new Error(`PBOT asset collection ${layerKey} is missing or incomplete.`);
    }
    const layerAssociations = [];
    for (const feature of collection.features) {
      const properties = feature.properties ?? {};
      const assetName = normalizeName(properties.Streetname ?? properties.StreetName);
      const exactNameCandidates = assetName ? centerlinesByName.get(assetName) ?? [] : [];
      const candidates = exactNameCandidates.length ? exactNameCandidates : centerlines;
      const assetPrimitives = geometryPrimitives(feature.geometry);
      const assetBounds = bounds(assetPrimitives);
      let best = null;
      let bestDistance = Infinity;
      for (const candidate of candidates) {
        if (boundsDistance(assetBounds, candidate.bounds) > bestDistance) continue;
        const distance = distanceToCenterline(assetPrimitives, candidate.primitives);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = candidate;
          if (distance === 0) break;
        }
      }
      layerAssociations.push({
        assetObjectId: properties.OBJECTID ?? feature.id ?? null,
        nearestCenterlineObjectId: best?.objectId ?? null,
        nearestCenterlineStreetName: best?.streetName ?? null,
        distanceMeters: Number.isFinite(bestDistance) ? bestDistance : null,
        candidateMode: exactNameCandidates.length ? "exact-street-name" : "nearest-spatial",
        status: bestDistance <= reviewDistanceMeters ? "within-review-distance" : "review-distance-exceeded"
      });
    }
    const distances = layerAssociations.map(item => item.distanceMeters).filter(Number.isFinite);
    summaries[layerKey] = Object.freeze({
      featureCount: layerAssociations.length,
      nearestCandidateCount: layerAssociations.filter(item => item.nearestCenterlineObjectId !== null).length,
      within10Meters: distances.filter(value => value <= 10).length,
      within25Meters: distances.filter(value => value <= reviewDistanceMeters).length,
      reviewDistanceExceeded: distances.filter(value => value > reviewDistanceMeters).length,
      medianDistanceMeters: percentile(distances, 0.5),
      p90DistanceMeters: percentile(distances, 0.9),
      maxDistanceMeters: distances.length ? Math.max(...distances) : null,
      candidateModes: Object.freeze({
        exactStreetName: layerAssociations.filter(item => item.candidateMode === "exact-street-name").length,
        nearestSpatial: layerAssociations.filter(item => item.candidateMode === "nearest-spatial").length
      })
    });
    associations[layerKey] = Object.freeze(layerAssociations);
  }
  return Object.freeze({
    type: "HQ1AssetAlignmentAudit",
    centerlineFeatureCount: centerlines.length,
    metricCrs: "EPSG:32610",
    reviewDistanceMeters,
    summaries: Object.freeze(summaries),
    associations: Object.freeze(associations)
  });
}

export function buildHq1RoadAssetBundles(centerlineCollection, assetCollections, alignmentAudit) {
  if (centerlineCollection?.type !== "FeatureCollection" || !Array.isArray(centerlineCollection.features)) {
    throw new TypeError("A centerline FeatureCollection is required.");
  }
  if (!alignmentAudit?.associations || typeof alignmentAudit.associations !== "object") {
    throw new TypeError("A completed asset-alignment audit is required.");
  }
  const bundles = new Map();
  for (const feature of centerlineCollection.features) {
    const properties = feature.properties ?? {};
    const objectId = properties.OBJECTID ?? feature.id;
    const key = String(objectId);
    bundles.set(key, {
      centerlineObjectId: objectId,
      prefix: properties.PREFIX ?? null,
      streetName: properties.STREETNAME ?? null,
      featureType: properties.FTYPE ?? null,
      streetSurface: [],
      curbsShoulders: [],
      sidewalks: [],
      curbRamps: [],
      lineMarkings: [],
      reviewItems: []
    });
  }

  for (const [layerKey, rows] of Object.entries(alignmentAudit.associations)) {
    if (!Array.isArray(rows)) continue;
    const sourceCollection = assetCollections?.[layerKey];
    if (!sourceCollection || !Array.isArray(sourceCollection.features)) {
      throw new Error(`Missing PBOT source collection for alignment layer ${layerKey}.`);
    }
    const sourceAssetsById = new Map(sourceCollection.features.map(feature => [
      String(feature.properties?.OBJECTID ?? feature.id),
      feature.properties ?? {}
    ]));
    const sourceAssetIds = new Set(sourceAssetsById.keys());
    for (const association of rows) {
      if (!sourceAssetIds.has(String(association.assetObjectId))) {
        throw new Error(`Alignment references missing ${layerKey} asset ID ${association.assetObjectId}.`);
      }
      const bundle = bundles.get(String(association.nearestCenterlineObjectId));
      const target = bundle && association.status === "within-review-distance"
        ? bundle[layerKey] : null;
      const item = {
        assetObjectId: association.assetObjectId,
        distanceMeters: association.distanceMeters,
        candidateMode: association.candidateMode,
        sourceProperties: sourceAssetsById.get(String(association.assetObjectId))
      };
      if (target) target.push(item);
      else {
        const review = {
          layer: layerKey,
          ...item,
          suggestedCenterlineObjectId: association.nearestCenterlineObjectId,
          status: association.status
        };
        if (bundle) bundle.reviewItems.push(review);
      }
    }
  }

  const bundleList = [...bundles.values()].map(bundle => {
    const compactLinks = items => items.map(({ assetObjectId, distanceMeters, candidateMode }) => ({
      assetObjectId, distanceMeters, candidateMode
    }));
    const compactReviewItems = bundle.reviewItems.map(({ sourceProperties, ...item }) => item);
    return Object.freeze({
      centerlineObjectId: bundle.centerlineObjectId,
      prefix: bundle.prefix,
      streetName: bundle.streetName,
      featureType: bundle.featureType,
      streetSurface: compactLinks(bundle.streetSurface),
      curbsShoulders: compactLinks(bundle.curbsShoulders),
      sidewalks: compactLinks(bundle.sidewalks),
      curbRamps: compactLinks(bundle.curbRamps),
      lineMarkings: compactLinks(bundle.lineMarkings),
      reviewItems: compactReviewItems,
      crossSectionInputs: Object.freeze({
        streetSurfaceRecords: bundle.streetSurface.map(item => ({
          assetObjectId: item.assetObjectId,
          alignmentDistanceMeters: item.distanceMeters,
          streetName: item.sourceProperties?.Streetname ?? null,
          beginLocation: item.sourceProperties?.BegLocation ?? null,
          endLocation: item.sourceProperties?.EndLocation ?? null,
          roadWidthRaw: item.sourceProperties?.RoadWidth ?? null,
          paveWidthRaw: item.sourceProperties?.PaveWidth ?? null,
          numberOfLanes: item.sourceProperties?.NumberOfLanes ?? null,
          curbPresent: item.sourceProperties?.Curb ?? null,
          curbHeightRaw: item.sourceProperties?.CurbHeight ?? null,
          surfaceType: item.sourceProperties?.SurfaceType ?? null,
          pavementType: item.sourceProperties?.PaveType ?? null,
          widthUnitsVerified: false
        })),
        curbRecords: bundle.curbsShoulders.map(item => ({
          assetObjectId: item.assetObjectId,
          alignmentDistanceMeters: item.distanceMeters,
          curbType: item.sourceProperties?.CurbType ?? null,
          curbStyle: item.sourceProperties?.CurbStyle ?? null,
          widthRaw: item.sourceProperties?.Width ?? null
        })),
        sidewalkRecords: bundle.sidewalks.map(item => ({
          assetObjectId: item.assetObjectId,
          alignmentDistanceMeters: item.distanceMeters,
          sidewalkType: item.sourceProperties?.SidewalkType ?? null,
          material: item.sourceProperties?.Material ?? null,
          drainageStyle: item.sourceProperties?.DrainageStyle ?? null,
          rampStyle: item.sourceProperties?.RampStyle ?? null,
          warningStyle: item.sourceProperties?.WarningStyle ?? null
        })),
        curbRampRecords: bundle.curbRamps.map(item => ({
          assetObjectId: item.assetObjectId,
          alignmentDistanceMeters: item.distanceMeters,
          adaWarnings: item.sourceProperties?.ADAWarnings ?? null,
          installDate: item.sourceProperties?.InstallDate ?? null,
          inspectionGroup: item.sourceProperties?.InspectionGroup ?? null
        })),
        lineMarkingRecords: bundle.lineMarkings.map(item => ({
          assetObjectId: item.assetObjectId,
          alignmentDistanceMeters: item.distanceMeters,
          lineType: item.sourceProperties?.LineType ?? null,
          lineStyle: item.sourceProperties?.LineStyle ?? null,
          material: item.sourceProperties?.Material ?? null
        })),
        status: bundle.streetSurface.length
          ? "source-linked-units-and-lane-layout-still-require-validation"
          : "no-street-surface-record-linked"
      }),
      assetCounts: Object.freeze({
        streetSurface: bundle.streetSurface.length,
        curbsShoulders: bundle.curbsShoulders.length,
        sidewalks: bundle.sidewalks.length,
        curbRamps: bundle.curbRamps.length,
        lineMarkings: bundle.lineMarkings.length,
        reviewItems: bundle.reviewItems.length
      })
    });
  });
  const reviewItems = [];
  for (const [layerKey, rows] of Object.entries(alignmentAudit.associations)) {
    for (const association of rows) {
      if (association.status !== "within-review-distance") {
        reviewItems.push({
          layer: layerKey,
          assetObjectId: association.assetObjectId,
          suggestedCenterlineObjectId: association.nearestCenterlineObjectId,
          distanceMeters: association.distanceMeters,
          status: association.status
        });
      }
    }
  }
  return Object.freeze({
    type: "HQ1RoadAssetBundles",
    centerlineCount: bundleList.length,
    bundles: Object.freeze(bundleList),
    reviewItems: Object.freeze(reviewItems),
    summary: Object.freeze({
      centerlinesWithStreetSurface: bundleList.filter(bundle => bundle.streetSurface.length > 0).length,
      centerlinesWithSidewalks: bundleList.filter(bundle => bundle.sidewalks.length > 0).length,
      centerlinesWithCurbs: bundleList.filter(bundle => bundle.curbsShoulders.length > 0).length,
      centerlinesWithMarkings: bundleList.filter(bundle => bundle.lineMarkings.length > 0).length,
      centerlinesWithCurbRamps: bundleList.filter(bundle => bundle.curbRamps.length > 0).length,
      reviewItemCount: reviewItems.length
    })
  });
}
