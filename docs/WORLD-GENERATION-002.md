# World Generation 002 — real geographic footprint lab
Date: 2026-11-28. Base: 1age-space main 731006cddfc2435cbcb1d8816d91088988788c9d. Independent of Live Services #42 and Homes #44/#45. My Home deferred. No domain, production, payments or hosting changes.

## Real data
Use existing committed Microsoft US Building Footprints ODbL 1.0 samples:
- space/data/buildings/portland-area.json: 23 features, bounding box [-122.655,45.525,-122.65,45.53].
- space/data/buildings/vancouver-wa-area.json: 95 features, bounding box [-122.675,45.63,-122.67,45.635].
Neither is a complete city, a Soul District reconstruction, a verified residential inventory, or a current survey. Existing samples are historical and may cross the nominal window. See docs/BUILD-010-BUILDING-ENGINE.md and building_engine/sources.json. Contains Microsoft US Building Footprints, modified via local projection and illustrative extrusion, ODbL 1.0; https://github.com/microsoft/USBuildingFootprints and https://opendatacommons.org/licenses/odbl/1-0/. No endorsement. Preserve attribution and applicable database share-alike obligations; no private data in generated tiles.

## Implemented
Isolated /labs/city-generation/ preview: local tangent approximation, original Three.js extruded polygons and holes, flat terrain, uniform illustrative 3m height, collision-aware walking, safe spawn, overhead view, selectable real footprint tiles, existing joysticks, keyboard, pointer and standard controller. Meshes disposed when replacing tiles. No streets, terrain elevations, actual building heights, building classification, facades, addresses, interior rights or live services inferred. Real geographic location is the footprint source; free walking on the prototype plane is not physical public-access guidance.
Protected-area suppression in shared compiler drops any generated footprint whose bounding box overlaps a supplied exclusion rectangle. It is conservative; actual handcrafted HQ georeferencing and exclusion coordinates must be surveyed and explicitly supplied before any city integration. No existing scene changed.
No paid dependencies or server needed. 
Geometry-only export command, run from repository root with an existing local building database:
  python3 -m scripts.export_world_footprint_tile --db /path/to/buildings.sqlite3 --output /new/file.json --region Oregon --bbox WEST SOUTH EAST NORTH
Replace bounds with reviewed neighborhood extent (at most .025 degrees per axis). Read-only query, bounded 200 features; does not overwrite, download, publish or include addresses. Incomplete sample; further tiling/keyset pagination required. Database availability not established here. 
## Next
Obtain bounded rights-reviewed road networks, heights/elevation, and additional building exports for HQ1 residential surroundings, HQ2 Anacostia and Miami. Florida is not in the four historical imported regions; Miami needs a separate approved data import. Use OSM/Overture only after source-level license and coverage review. Keep original HQ scenes authoritative; do not overlay until georeferenced. Create actual residential associations only using documented public property facts and permission; footprint alone does not establish residential use.
## Validation
Node tests cover both real samples, projection, stable IDs, exclusion, holes, collision and invalid geometry. Python tests cover source filtering and private-field stripping. Browser smoke tests switch samples, toggle walking/overview and capture screenshots. CI, actual mobile/controller and screenshot review pending. No merge or deployment.
