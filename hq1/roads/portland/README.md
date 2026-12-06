# HQ1 Portland road foundation

This folder separates authoritative Portland GIS source data from 1AGE World renderer coordinates.

## Source roles

- City of Portland Public Street Centerlines layer 0 supplies geocoding centerline geometry, segment attributes, endpoint node IDs, and endpoint elevation levels.
- PBOT Assets layers are registered separately for later curb, sidewalk, surface, ramp, and marking extraction.
- The centerline service explicitly says it is not a complete routing network. Do not infer legal turns, lane topology, lane widths, or full driving navigation from it.

## Extract the seed roads

Requires Node.js 22 (or a compatible modern Node runtime with built-in `fetch`).

From the repository root:

```sh
node --test hq1/roads/portland/road-network.test.mjs
HQ1_SEED_OUTPUT=/tmp/hq1-portland-seed-roads.geojson \
  node hq1/roads/portland/extract-hq1-seed-roads.mjs
```

The extraction command queries the official layer using selective street-name LIKE clauses for Broadway, Martin, Columbia, and MLK. It retains original source feature IDs, properties, and WGS84 GeoJSON coordinates. Pagination and duplicate IDs are checked; incomplete responses fail rather than silently truncating.

The report groups segment endpoints by `PDX_F_NODE` / `PDX_T_NODE` and checks:
1. one endpoint belongs to the MLK name family and the other to Broadway or Columbia;
2. the endpoint coordinates coincide to a tight tolerance;
3. both endpoint elevation-level values are present and equal.

Unmatched or grade-ambiguous candidates remain unresolved. They are not promoted to confirmed junctions.

## Corridor envelope

Only after the report identifies one verified MLK–Broadway junction and one verified MLK–Columbia junction complex (which may preserve multiple source nodes), choose an explicit query-window buffer and rerun:

```sh
HQ1_SEED_OUTPUT=/tmp/hq1-portland-seed-roads.geojson \
HQ1_CORRIDOR_BUFFER_METERS=250 \
  node hq1/roads/portland/extract-hq1-seed-roads.mjs
```

The example 250 m is an operator-selected extraction margin, not a measured street width or a claim about the final district boundary. The command also downloads the full centerline network intersecting that query window and preserves it separately from the seed-road file. The resulting envelope is a query window only. Road meshes and scene placement must use source geometries projected to EPSG:32610 and later validated against street-specific PBOT design evidence.

## Coordinate and placement rules

- Source geometry: EPSG:4326 (longitude, latitude).
- Metric rendering projection: EPSG:32610 (UTM Zone 10N, metres).
- Never treat existing illustrative HQ1 local coordinates or venue rectangles as geographic control points.
- Do not place businesses, doors, lots, parking, bus stops, or other assets from the seed-road extraction alone.
- Preserve original GIS IDs and attributes through all derived products.
- No production deployment, DNS changes, branch merge, or destructive edits are part of this workflow.
