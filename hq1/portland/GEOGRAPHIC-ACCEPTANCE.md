# HQ1 geographic correction acceptance gate
Expansion paused. Existing playable scene is manually positioned; GIS corridor uses EPSG:32610, origin [-122.66,45.55]. Use that shared metric frame, x east and z south (verify projection implementation before migration). No arbitrary scaling or placement.
## Sources
- https://www.portlandmaps.com/arcgis/rest/services/Public/Street_Centerlines/MapServer
- https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer (active address points 1272, footprints 48)
- https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer
- https://developer.trimet.org/gis/ (route geometry, rail stops; generalized rail lines are not surveyed track geometry)
## Founder reference constraints (not surveyed coordinates)
5601 NLC west of MLK; north-facing entrance, parking ahead, Jessup and KFC farther north, Garfield alley west, bank south. Jessup staggered crossing and refuge island. 2021 NNB west of MLK, between Tillamook and San Rafael. Cason's west, openHAUS east near Alberta. Yellow Line follows Interstate Avenue, not MLK.
## Release gates
Acquire source feature IDs, coordinates and footprints for anchors; report missing or conflicting data. Verify measured distances, junction connectivity, road widths, entrances and parking separately; no invented geometry. Preserve interiors, venue IDs, return poses, Acid Lofi, both avatars and gameplay. Compare actual browser captures facing north/south at NLC, NNB and Alberta, plus overhead map and Yellow Line. Verify walking/driving and portrait/landscape controls. Coordinate exact controller branch SHA before integration; branch search for controller returned no match at audit time. Do not modify shared controller files or merge/publish. Previous frontage correction remains provisional until visual validation.
