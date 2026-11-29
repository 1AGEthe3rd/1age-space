# HQ1 Build 026 — Live MLK frontage verification snapshot

## Retrieval
- Generated: 2026-11-29T03:18:34Z
- Source: City of Portland PortlandMaps ArcGIS REST services
- Address points: Property layer 47
- NE MLK geocoding centerlines: Transportation layer 1412
- Building footprints: Property layer 48
- Taxlots: Public Taxlots layer 0
- Corridor query envelope: -122.666,45.52,-122.655,45.585 (WGS84)

## Result summary
- 30 of 32 business / advertised-space address records matched one unique City address point and a valid NE MLK Boulevard centerline segment.
- 21 of 22 business address candidates matched.
- 9 of 10 advertised-space address candidates matched.
- 27 building footprints correlated to address/taxlot records.
- 23 directory records met the current building-edge-parallel-to-MLK frontage-candidate test.
- The expanded run also checked 45 founder field-note addresses: 43 matched, including 42 direct MLK addresses and one side-street/intersection address. The two unmatched field-note addresses remain unresolved.
- 4 correlated footprints did not show a parallel MLK edge; their address-point side is still known, but direct MLK-facing frontage is not confirmed.
- 1 correlated building footprint was not near enough to MLK to support a frontage claim.
- 2 address records remain unresolved: the SDBA directory address did not match an official MLK address point, and the 2805–2817 listing is an address range with a suite-level address point rather than a verified exact suite.

## Intersection-side example
- Providence — 420 NE Mason St matched an official side-street address point east of the MLK centerline. This establishes the address point's east side of MLK only; it does not prove the business entrance or frontage is on MLK.
- The field-note directory now displays this as a side-street GIS match, not as a direct MLK storefront.
- NorthLeftChef's 5601 NE MLK HQ1-reserved target is mapped on the west side, with a building-footprint frontage candidate. This is location evidence only; real-world acquisition remains pending and GIS data does not establish ownership or occupancy.

## Selected verified sides
- West side: L'Atelier Yaffe, Burgerville, Harder Day Coffee, Portland Cà Phê, ZAAP, Kee's #Loaded Kitchen, Lalibela, Javan Imports, Miss'ipi Chefs, Natural Grocers, Vanport Square, Popeyes, Starbucks, Park the Carts.
- East side: Spirit of 77, Sparky's Pizza, Le Bontemps, Yaad Style, openHAUS parent address, Retro Game Bar, MLK Auto Sales.
- The advertised-space entries inherit the verified physical address point for their building. Multiple listings at 1211 NE MLK refer to one address point and one correlated building footprint, not three separate buildings.

## Important interpretation
- “GIS verified side” means a City address point is matched to a nearby NE MLK Boulevard centerline and its east/west side is calculated from actual geometry. It is stronger than address parity.
- “MLK frontage candidate” additionally requires a taxlot/building-footprint correlation, agreement between address-point and building sides, and a building edge roughly parallel to the MLK centerline.
- A frontage candidate does not prove the business entrance or door faces MLK. Corner buildings may use an entrance on the side street.
- For openHAUS, the City data supplies the parent address point and a matching building footprint; suite #4B is not separately verified in the active address point dataset.
- For Miss'ipi Chefs, the address point is on the west side of MLK, but the associated building record is roughly 342 metres from the boulevard. Do not treat that building as the MLK storefront or claim a frontage candidate.
- For SDBA, the supplied 6607 NE MLK address was not found. Nearby same-number addresses are on other streets; do not assign a side until the official address is corrected.
- For 2805–2817, an official address point exists for 2805 NE MLK #1, but the advertised range does not establish which suite is being offered. Keep the range unresolved.

## Application
\`hq1/portland/mlk-gis-verification.mjs\` stores the reviewed snapshot used by the in-world directory. The directory now displays GIS-confirmed sides and distinguishes building-frontage candidates from address-only side matches. Unresolved records remain visibly unresolved.

## Scene boundary
No latitude/longitude was converted into compressed HQ1 scene coordinates in this build. The live GIS coordinates are retained as provenance and map links only. Exact 3D building placement, corner quadrant, door orientation and entrance trigger remain separate scene-survey tasks. No production merge or deployment is included.
