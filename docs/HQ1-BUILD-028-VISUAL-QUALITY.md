# HQ1 Build 028 — visual quality foundation

## Objective
Establish a reviewable, performance-aware visual-quality baseline for HQ1 before any production publication. The target is a premium open-world presentation: readable depth, natural material response, believable lighting, soft contact shadows, and consistent color. This is an original 1AGE visual direction, not a reproduction of GTA assets or protected designs.

## Repository and runtime boundary
HQ1's editable browser streetscape is implemented in `1age-space` with Three.js. The public `1age.world` repository currently contains an exported Godot web runtime and packed scene (`index.pck`), not the editable Godot project/source assets. This build therefore does not patch the Godot export or replace its environment. The HQ1 browser scene is the safe editable target for this visual pass.

## Changes
- Adds `hq1/visual-quality.mjs` with explicit `balanced` and opt-in `cinematic` profiles.
- Keeps the default renderer lightweight and unchanged in shadow behavior.
- Adds a review-only cinematic preset, enabled only with `?preview=1&quality=cinematic`.
- Cinematic preview uses a capped 2x device-pixel ratio, ACES filmic tone mapping, a 1,024px soft directional shadow map, bounded shadow-camera volume, and shadow receiving on opaque/solid scene meshes.
- Translucent materials receive shadows but do not cast them, reducing glass artifacts.
- Adds unit tests for balanced fallback, cinematic setup, pixel-ratio cap, and transparent-surface handling.
- No venue coordinates, collision, doors, route, weather behavior, controller behavior, or property records are changed.

## Review URLs

These are branch-preview/local review routes, not links to a deployed preview. The current production site does not contain Build 028; do not expect the cinematic parameter to activate there until a branch preview is explicitly published or the PR is approved and released.
Use the existing HQ1 fixed-camera review views with the cinematic query:
- `/hq1/?preview=1&quality=cinematic&view=plaza-mlk`
- `/hq1/?preview=1&quality=cinematic&view=plaza-entry`
- `/hq1/?preview=1&quality=cinematic&view=plaza-open-area`
- `/hq1/?preview=1&quality=cinematic&view=plaza-intersection`
- `/hq1/?preview=1&quality=cinematic&view=javan-frontage`
- `/hq1/?preview=1&quality=cinematic&view=neighborhood`

## Known limits / next quality passes
This is a rendering foundation, not an AAA asset pass. It does not add high-resolution scanned textures, custom PBR material maps, dense bespoke architecture, character animation, traffic simulation, or ray-traced global illumination. The next pass should compare actual desktop and iPhone captures, tune shadow softness/exposure, then refine one representative block at a time against verified street photography. Do not bulk-add facade detail before checking silhouettes, storefront proportions, sidewalk scale, and entrances.

## Performance and release gates
- Run the Node test suite and syntax checks.
- Capture balanced vs cinematic desktop and iPhone Safari comparisons.
- Check frame pacing, memory, thermal behavior, touch/gamepad navigation, venue entry/return, rain, and driving.
- Keep cinematic mode opt-in until those checks pass; do not force it on production/mobile.
- Draft PR only. No merge, deployment, or production scene changes are authorized by this build.
