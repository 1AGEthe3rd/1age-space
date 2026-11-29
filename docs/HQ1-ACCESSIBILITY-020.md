# HQ1 Build 020 — Alberta crossing access

Build 020 corrects the missing import for the Build 019 Line 6 stop module, then adds curb-ramp transitions at the four approaches to the two existing modeled NE Alberta crossings.

## Added
- Four ramp/landing assemblies at the existing scene crossings (west/east sides at the two crossing locations).
- Detectable-warning tile fields and contrasting ramp-edge strips.
- Curb segments are split to leave openings aligned with those modeled ramp approaches.
- Automated geometry tests cover all four approaches and verify the scene coordinates remain explicitly unverified.

## Accuracy boundary
These are illustrative placements fitted to HQ1's compressed scene, not surveyed curb coordinates or an as-built reconstruction. PBOT's published NE MLK Jr Blvd Safety and Access to Transit project identifies activated crossings at NE Mason, NE Cook and NE Buffalo, plus protected-left-turn work at Killingsworth and Fremont; it does not establish a pedestrian signal at the modeled Alberta crossing. Accordingly, Build 020 does not invent a pedestrian signal, countdown display, audible APS, or live signal timing at Alberta. The city currently describes construction for the newer project as Summer 2027–Summer 2028.

Sources:
- https://www.portland.gov/transportation/pbot-projects/construction/ne-mlk-jr-blvd-safety-and-access-transit-project
- https://www.portland.gov/transportation/planning/construction/ne-mlk-jr-blvd-corridor-safety-investment-strategy

No merge, production deployment, or device test is included in this build.
