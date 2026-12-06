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

The example 250 m is an operator-selected extraction margin, not a measured street width or a claim about the final district boundary. The command also downloads the full centerline network intersecting that query window and preserves it separately from the seed-road file. It builds an elevation-aware endpoint graph and reports connected components, terminal nodes, grade-transition edges, source-node IDs appearing at multiple elevation levels, and coordinate conflicts. It also extracts PBOT line markings (127), curb ramps (130), curbs and shoulders (136), street surface (140), and sidewalks (145), retaining each layer’s source attributes and geometry type. The resulting envelope is a query window only. Road meshes and scene placement must use source geometries projected to EPSG:32610 and later validated against street-specific PBOT design evidence.

## PBOT asset layers\n\n- Line Markings (127): line geometry for lane lines, bike-lane markings, crosswalks, stop bars, curb markings, and related pavement markings.\n- Curb Ramps (130): point geometry.\n- Curbs & Shoulders (136): line geometry, including curb, corner, island, shoulder, and parking-block feature types.\n- Street Surface (140): line geometry with pavement, curb-presence, road-width, and lane-count attributes where recorded.\n- Sidewalks (145): polygon geometry with sidewalk type, material, drainage, ramp-style, and warning-style attributes.\n\nThese are separate asset layers, not a unified street cross-section. The pipeline runs a metric EPSG:32610 proximity audit, using exact street-name candidates for Street Surface and nearest geometry for other assets. Associations beyond the review distance are flagged rather than forced. This is a spatial association check, not proof of asset ownership or a complete cross-section. The output groups nearby asset IDs and selected original PBOT attributes by centerline into compact road-asset bundles. Original geometries remain in the separate source GeoJSON files; profiles reference those source IDs rather than duplicating large geometry payloads. A separate road-profile stage creates one profile per Street Surface record (or a no-width profile when none exists), and only converts RoadWidth/PaveWidth to metres when the curb-geometry calibration supports the feet hypothesis; individual outliers remain unconverted. Street Surface width and lane-count values, curb styles, sidewalk materials, ramp warnings, and marking types are retained as source inputs. Width units are explicitly marked unverified in the bundles. A separate MLK calibration samples perpendicular transects at Street Surface segment midpoints and measures between blockface curb intersections. It compares those measured widths with the `RoadWidth` field under a feet-to-metres hypothesis; even when geometry strongly supports feet, the result remains an inference because the PBOT field metadata does not state the unit. Assets outside the review distance remain flagged and are excluded from cross-section inputs. Their geometries must be reconciled with one another before generating a 3D road profile.\n\n## Graph rules\n\n- Graph node identity is the source node ID plus endpoint elevation level. This prevents a railroad or overpass from being connected to a street merely because the source node ID is shared.\n- Source direction codes are retained and interpreted as: 1 bidirectional, 2 from-node to to-node, 3 to-node to from-node. This remains a partial centerline attribute, not a complete legal-routing model.\n- Railroad-feature candidates remain in the source graph but are labeled separately from street centerlines.\n- Disconnected components and terminal nodes are reported, not silently discarded.\n\n## Coordinate and placement rules

- Source geometry: EPSG:4326 (longitude, latitude).
- Metric rendering projection: EPSG:32610 (UTM Zone 10N, metres).
- Never treat existing illustrative HQ1 local coordinates or venue rectangles as geographic control points.
- Do not place businesses, doors, lots, parking, bus stops, or other assets from the seed-road extraction alone.
- Preserve original GIS IDs and attributes through all derived products.
- No production deployment, DNS changes, branch merge, or destructive edits are part of this workflow.
