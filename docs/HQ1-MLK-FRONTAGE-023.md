# HQ1 Build 023 — MLK frontage and intersection placement rules

## Purpose
Businesses on NE Martin Luther King Jr Blvd must be placed on the correct physical side of the boulevard. Address points, parcel polygons, building footprints, street frontage, and main entrances must be reconciled before exact 3D placement, especially at intersections.

## Official Portland addressing rule
The City of Portland states that addresses on north/south streets use even numbers on the east side and odd numbers on the west side. The address is assigned according to the street the main entrance faces; a corner property's front door determines its address street. Source: https://www.portland.gov/ppd/property-addressing and Portland City Code 24.75.010: https://www.portland.gov/code/24/75/010.

For an address explicitly assigned to NE MLK Jr Blvd:
- Even number → east side of MLK; frontage generally faces west toward the boulevard.
- Odd number → west side of MLK; frontage generally faces east toward the boulevard.

## Implementation
- `hq1/portland/mlk-frontage.mjs` derives side from the official parity rule and exposes confidence/basis metadata.
- Directory and field-note UI show the inferred boulevard side.
- Mixed-parity ranges (e.g. 2805–2817) remain unresolved.
- Exact corner quadrant, parcel association, building footprint, frontage and doorway are not guessed from parity. They require City address point / parcel / building geometry matching and, where needed, imagery or field confirmation.
- A business with a side inferred from parity is not labelled GIS-verified.

## Authoritative GIS sources
- City of Portland COP OpenData Property MapServer: https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer
- Active address points layer 1272 and Address layer 47 provide address point geometries and address attributes.
- Buildings layer 184 provides building polygons, address, use, dimensions and center coordinates.
- Taxlot / parcel geometry is available in the same service family.

## Accuracy boundary
This build establishes correct side inference for single, explicit MLK addresses. It does not claim all parcels, building footprints, corner quadrants, or doorways have been GIS matched. Those remain separately verifiable placement tasks.
