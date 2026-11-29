# HQ1 Build 024 — GIS frontage matcher

## Purpose
Build 023 added address-parity inference. Build 024 adds a strict GIS matcher that can promote an MLK side to GIS-verified only when one exact City address point is matched to a nearby City MLK street-centerline feature.

## Official City data
- Address points: [PortlandMaps Address layer 47](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/47), fields include ADD_NUM, STR_PREDIR, STR_NAME, STR_TYPE_C, UNIT_VALUE, ADD_FULL, TLID, and point geometry. The layer is updated weekly.
- Street centerlines: [PortlandMaps Transportation layer 1412](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/1412), fields include PREFIX, STREETNAME, FULL_NAME, and line geometry. The layer is updated weekly.
- Service root: https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer

## Matching rules
1. Retrieve City address points inside a corridor envelope rather than only addresses officially named on MLK. This allows intersection businesses whose official address is on a side street to be evaluated.
2. Match the requested full street address by exact number, prefix, street name, street type, and unit when supplied. Require exactly one address-point match. Zero or multiple matches remain unresolved.
3. Find the nearest NE MLK Boulevard centerline segment, using a local metric projection. Reject east-west cross-street geometry and points farther than 60 metres for direct MLK addresses or 45 metres for side-street/intersection addresses.
4. For direct MLK addresses, also require the number to fall in the centerline segment's left/right address range when ranges are supplied.
5. Determine east/west from the address point's signed offset relative to a northbound-normalized centerline segment. This uses actual GIS geometry rather than address parity.
6. A side-street address can establish which side of MLK its address point lies on, but it is explicitly labelled “side of MLK only”; it does not prove the business fronts MLK or identify the corner quadrant.
7. Return source feature IDs, taxlot ID when supplied, coordinates, and centerline distance. Exact parcel boundary, building footprint, corner quadrant, and physical doorway remain separate checks.

## Implementation
- `hq1/portland/mlk-gis-matcher.mjs` contains the pure matcher and City REST retrieval helper.
- `scripts/verify-mlk-gis.mjs` retrieves the current City data and prints a JSON report for all business candidates and advertised-space leads in the HQ1 corridor directory.
- `tests/mlk-gis-matcher.test.mjs` covers east/west, intersection-side, non-MLK, duplicate, suite, segment-range, cross-street-geometry, and scoped-fetch cases using synthetic geometry.
- `hq1/portland/mlk-gis-verification.mjs` stores the reviewed 2026-11-29 City GIS snapshot. The directory now prefers GIS-confirmed sides and distinguishes building-frontage candidates from address-only side matches. Unresolved addresses remain explicitly unresolved. No fabricated coordinates or business placements are included.

## Validation boundary
The PortlandMaps REST query endpoint did not return feature data through the current research access path. Therefore no live business has been promoted to GIS-verified in this commit. Run `node scripts/verify-mlk-gis.mjs` in an environment with network access. Review the returned JSON report and confirm any unexpected or ambiguous results before promoting records into the live 3D placement inventory. The fetch helper requests the documented City address and centerline layers in WGS84 GeoJSON, spatially limiting address points to the corridor envelope.
