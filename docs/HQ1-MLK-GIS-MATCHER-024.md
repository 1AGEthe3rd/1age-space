# HQ1 Build 024 — GIS frontage matcher

## Purpose
Build 023 added address-parity inference. Build 024 adds a strict GIS matcher that can promote an MLK side to GIS-verified only when one exact City address point is matched to a nearby City MLK street-centerline feature.

## Official City data
- Address points: [PortlandMaps Address layer 47](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/47), fields include ADD_NUM, STR_PREDIR, STR_NAME, STR_TYPE_C, UNIT_VALUE, ADD_FULL, TLID, and point geometry. The layer is updated weekly.
- Street centerlines: [PortlandMaps Transportation layer 1412](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/1412), fields include PREFIX, STREETNAME, FULL_NAME, and line geometry. The layer is updated weekly.
- Service root: https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer

## Matching rules
1. Match an explicit NE MLK address by exact street number and street-name attributes. Suite/unit must match when supplied.
2. Require exactly one address-point match. Zero or multiple matches remain unresolved.
3. Find the nearest segment in the MLK centerline geometry, using a local metric projection. Reject a centerline farther than 75 metres from the address point.
4. Determine east/west from the address point's signed offset relative to a northbound-normalized centerline segment. This uses actual GIS geometry rather than address parity.
5. Return source feature IDs, taxlot ID when supplied, coordinates, and centerline distance.
6. Exact parcel boundary, building footprint, corner quadrant, and physical doorway are still separate checks. A GIS frontage result does not claim those have been verified.

## Implementation
- `hq1/portland/mlk-gis-matcher.mjs` contains the pure matcher and optional City REST retrieval helper.
- `tests/mlk-gis-matcher.test.mjs` covers east/west, non-MLK, duplicate, suite, and distance cases using synthetic geometry.
- Existing directory cards remain labelled with Build 023 address-parity inference until a real City GeoJSON dataset has been retrieved and matched. No fabricated coordinates or business placements are included.

## Validation boundary
The PortlandMaps REST query endpoint did not return query data through the current research access path during this build. Therefore no live business has been promoted to GIS-verified in this commit. Run `fetchMlkGisCollections()` in an environment with network access, then pass the returned collections to `matchMlkAddressToGis` for each directory record. The fetch helper requests the documented City address and centerline layers in WGS84 GeoJSON.
