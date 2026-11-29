# HQ1 Build 027 — intersection corner classification and scene calibration boundary

## Goal
Determine the actual NE/NW/SE/SW corner associated with a matched HQ1 address point at an MLK Boulevard intersection. Keep this separate from east/west side-of-MLK, building frontage, and doorway orientation.

## GIS method
- Continue using the official City of Portland address points and NE MLK Boulevard centerline geometry.
- Retrieve all street centerline features within the existing HQ1 corridor envelope so the cross street is available as well as MLK.
- For side-street addresses, match the cross-street centerline by normalized street name, prefix, and type. For MLK addresses, consider nearby crossing streets.
- Calculate the intersection from the crossing centerline segments; do not estimate it from an address parity rule or a map screenshot.
- Classify the address point relative to that intersection in local east/north coordinates. Points too far away or lying on an axis remain `unknown` rather than being forced into a quadrant.
- The GIS report separately classifies the correlated building-footprint centroid when available. The address-point quadrant and building-centroid quadrant are evidence about location, not proof of the business entrance.

## Confidence boundaries
- `address-point-quadrant-relative-to-city-centerline-intersection`: address point lies in a measurable quadrant relative to the calculated centerline crossing.
- `outside-intersection-corner-radius`, `address-point-near-intersection-axis`, and `no-nearby-centerline-intersection` remain unresolved statuses.
- A building centroid quadrant can support which corner contains the building mass. It does not prove which street the front door faces.
- Corner/door orientation still requires parcel edge and imagery/field confirmation.

## 3D scene calibration
No geographic coordinate is converted into a compressed HQ1 scene coordinate in Build 027. Existing scene placements remain untouched. A transform will only be considered after at least three geographically verified, non-collinear control anchors have independently confirmed scene coordinates, plus a separate validation anchor and a documented residual-error threshold. Until those anchors exist, the transform status is `not-calibrated` and no scene object is moved.

## Safety and publication
This is an isolated review branch stacked on the HQ1 Build 019–026 review branch. No merge, deployment, production-scene movement, DNS, property acquisition, leasing, or real-world outreach is included.

## Release validation
The main-target release gate runs the combined World test suite and Chromium browser smoke against the merged Builds 019–026 baseline plus this corner-classification update. Review the resulting screenshots before merging this build.
