# HQ2 Regional Build 012 — Alexandria Official GIS Corridor Importer

Stacked on Build 011 (#69), itself stacked on regional Alexandria build #68.

## Official source layers
- Roads (zoomed in): City of Alexandria GIS ArcGIS MapServer layer 12. Polygon geometry; attributes include OBJECTID, FACILITYID, FEATURE, SURFACE, NAMED and PARKING.
- Building footprints: City of Alexandria Planning and Zoning ArcGIS MapServer layer 1. Polygon geometry; attributes include OBJECTID, BNAME, BCAMPUS, BTYPE, BUSE and STORIES.

Both source layers use Web Mercator (EPSG:3857). The importer requests a bounded envelope, enumerates object IDs, fetches in capped batches, validates complete unique ID coverage and GeoJSON geometry, retains source attribution and keeps road/building collections separate. A projection helper converts source coordinates to local east/north offsets from an explicitly supplied origin.

Official references:
- https://www.alexandriava.gov/gis/open-data
- https://maps.alexandriava.gov/arcgis/rest/services/alxBasemapSimpleForCacheWm/MapServer/12
- https://geoportal.alexandriava.gov/server/rest/services/Building/MapServer/1

## Scope and limitations
This is an importer foundation, not a downloaded city dataset or a production scene integration. No live feature query was run by this build. Corridor bounds, local origin, tile mapping, road-surface reconstruction and building extrusion still need to be selected and visually verified. The city says its GIS datasets are updated bi-annually and are supplied as-is; retain attribution and source date when a real snapshot is captured. No HQ1 edits, no Metro topology or trolley changes, no deployment, merge or financial/casino activation.
