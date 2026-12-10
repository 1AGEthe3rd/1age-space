# HQ1 Road Network 002 — geographic streetscape review

Stacked on Road Network 001 (96eb5aed). This adds a separate Three.js review route, not a replacement for the published HQ1 scene. It uses saved official PBOT data, with source identifiers preserved. No new dependency, fee, domain, production scene modification or deployment.

## Workflow
1. Run `node --test hq1/roads/portland/*.test.mjs`.
2. Extract the Road Network 001 source artifacts using its README and existing CI workflow. The workflow now attempts to generate `hq1-streetscape-preview.json` alongside those artifacts. Missing data fails export; no synthetic production fallback.
3. Alternatively run:
   `node hq1/roads/portland/export-streetscape-preview.mjs ASSET_DIR PROFILES_JSON -122.66 45.55 OUTPUT_JSON`
   The two coordinates are a chosen local numerical origin, not a surveyed anchor or a district boundary. Output must not already exist.
4. Serve the repository root locally using `python3 -m http.server 8000`, visit `http://localhost:8000/hq1/roads/portland/review.html`, and load the generated JSON. Overhead and oblique views, pan, rotation, zoom, and layer visibility are independent of the live gamepad.

## Geometry and confidence
- Project WGS84 source positions to UTM 10N, with local X east, Z south and Y up.
- Render individual source Street Surface segments as flat independent strips only when a unique individually calibrated profile has a measured width of 2–60 m, globally supported feet hypothesis, and inferred width within 1 m. These thresholds are conservative preview choices, not municipal design standards. A midpoint measurement is extrapolated over its source feature, not asserted as true continuous pavement.
- Keep rejected source features visible as reference lines and list their IDs/reasons in JSON.
- Preserve official curb and marking polylines, sidewalk polygon rings (outlines only, including holes) and ramp points as separate reference layers.
- No invented lane count, legal turns, intersection joins, sidewalk solids, crosswalk widths, elevations, collision, or existing venue positioning. No buildings or NPC changes.
- Flat render may visually overlap at grade-separated locations; not navigation-ready. Road strips may have gaps/overlaps on curves and junctions. Do not enable driving.

## Release gates
Confirm CI and real-source export, inspect mesh counts and unresolved IDs, review source alignment and WebGL captures on desktop and phone. Then reconcile curb polygons, junctions, slopes and road coverage before connecting existing HQ1. Preserve the current HQ1 scene and Road Network 001 branch. No publication or merge authorized.
