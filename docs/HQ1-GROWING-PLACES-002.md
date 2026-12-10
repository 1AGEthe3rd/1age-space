# HQ1 Growing Places 002
Stacked on PR #79, preserving regional wildlife and existing directory and controls. Adds four independent concepts (ZAAP, Yaad Style, Kee's #Loaded Kitchen food cart, Lalibela), for seven total. Creative dimensions and facade materials are not measurements; no actual tenant boundaries, ownership, or geographic arrivals inferred.

## Official footprints
Portland Bureau of Planning and Sustainability generalized Building Footprints layer 48: https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/48
The importer requests exact correlated building IDs for Natural Grocers, Vanport Square, ZAAP, Yaad Style and Lalibela, using the existing November GIS snapshot. Kee's and Miss'ipi Chefs are excluded from this batch because a cart/site or remote footprint does not establish the venue's building. Missing, duplicate, malformed or out-of-area polygons stay unresolved. Source height attributes are preserved raw, not converted or asserted as verified dimensions.
Run `node scripts/export-growing-footprints.mjs /tmp/hq1-growing-footprints.json`. Output must not already exist. Load the generated file in the relevant concept viewer through the footprint input. The separate horizontal polygon mode preserves holes and multipart shapes and uses a local approximate metre scale; no building heights, facades or door orientation are inferred. No geographic placement into existing HQ1 or automatic teleport.
Direct live query was not successfully retrieved in the authoring environment; real data export and source review remain pending. Run Node regression tests and browser/device captures before publication.
No merges, deployment, changes to road network branches, new costs, or wildlife-region changes.
