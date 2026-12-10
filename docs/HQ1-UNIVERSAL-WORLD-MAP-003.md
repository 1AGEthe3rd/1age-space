# 1AGE World — Universal Interactive Map
## HQ1 Development Handoff 003
Company: 1AGEthe3rd Virtual Studio
Date: December 10, 2026
Source: HQ2 Washington, D.C.
Destination: HQ1 Portland

## 1. Founder Direction
Implement a universal interactive gameplay map inspired by GTA, maintaining the original 1AGE visual identity.
Users must be able to see their position, determine their direction of travel, explore surrounding geography and identify destinations while walking or driving.
The map must be optional and must not interfere with cinematic gameplay.

## 2. Source Repository
Repository: 1AGEthe3rd/1age-space
Source branch: build/hq2-growing-world-001-20261210
Pull request: https://github.com/1AGEthe3rd/1age-space/pull/77
Latest checkpoint: 797442e490f75b7600a353b1576ab83c8fd045d8
Previous validated checkpoint: df0e91650063e41a931a442bdf48fdbe5ff40174

## 3. Shared Modules
Inspect and reuse:
* world/gameplay/world-map.mjs
* world/gameplay/world-map.css

HQ2 integration references:
* hq2/world-map-adapter.mjs
* hq2/hq2.mjs
* hq2/world-driving.mjs
* hq2/drive-review/drive.mjs
* tests/world-map.test.mjs
* docs/HQ2-WORLD-MAP-001.md

Reuse the shared map engine. Develop a Portland-specific geographic adapter rather than copying Washington, D.C. coordinates.
Do not merge the entire HQ2 development branch.

## 4. Map Button
Add an independent Map button to the existing HQ1 gameplay interface.
Requirements:
* Map hidden by default.
* Press Map to display.
* Press the same button again to hide.
* Available during walking and driving.
* Preserve the existing Places menu.
* Preserve cinematic visibility when hidden.
* Do not obstruct the universal gamepad or speedometer.

Keyboard shortcut: G.
Escape closes the map.
Preserve existing vehicle audio controls.

## 5. Interactive Map Controls
Support:
* Zoom in.
* Zoom out.
* Touch pinch zoom.
* Mouse wheel zoom.
* Drag to pan.
* Recenter on player.
* Select a waypoint.
* Clear waypoint.
* Player direction indicator.
* Geographic distance scale.
* North indicator.

The current waypoint distance is straight-line distance, not verified road navigation.

## 6. Real Geographic Data
Use existing HQ1 geographic data to display actual developed streets, highways, properties, parks and businesses.
Prioritize:
* Soul District.
* NE Martin Luther King Jr. Boulevard.
* Alberta Street.
* Killingsworth Street.
* Lombard Street.
* Kenton.
* Javan Imports.
* OpenHAUS.
* NorthLeftChef.
* No Name Besuto.
* Portland International Airport.
* MAX transportation network.

Only display geographic information supported by the applicable source data.
Identify incomplete or provisional geography appropriately.
Never invent connections between disconnected environments.

## 7. Player Tracking
The map must track the actual player’s position.
During driving, track the vehicle position and heading rather than the cinematic camera position.
During walking, track the player’s authoritative movement position.
Changing camera perspectives must not incorrectly change the player’s map location.

## 8. Future Navigation
Prepare the map architecture for:
* GPS-style route guidance.
* Business discovery.
* Residential destinations.
* Parking locations.
* Highway exits.
* Public transportation.
* Airports.
* Multiplayer users.
* Indoor floor maps.
* Custom destination markers.

Only implement route guidance using verified connected geographic topology.

## 9. Performance
Use lightweight 2D map rendering independently of the 3D scene.
Avoid creating unnecessary 3D geometry for map rendering.
Cache acquired geographic data and limit simultaneous requests.
Stop map drawing when the map is hidden.
Preserve mobile performance and existing cinematic quality.

## 10. Validation
Test:
* Mobile portrait.
* Mobile landscape.
* Desktop.
* Touch gestures.
* Keyboard controls.
* Walking.
* Driving.
* Cinematic camera changes.
* Zooming and panning.
* Repeated opening and closing.
* Player tracking.
* Returning from interior environments.

Provide actual rendered screenshots before publication.

## 11. Development Protection
Preserve all existing HQ1 geography, properties, venues, movement controls and transportation systems.
Current HQ2 implementation covers outdoor streets and independent highway driving sections. Indoor, airport and railway maps require additional adapters.
The latest HQ2 map checkpoint is committed but still undergoing validation.
Work in an isolated branch. Do not merge or publish without founder approval.

Final objective: One universal interactive map throughout 1AGE World.

---

## Implementation record
Founder handoff preserved with Markdown formatting. HQ2 latest 797442e passed World workflow 48665811398 and Space workflow 48665811571. HQ1 pre-map release PR #106 at 00fc3e37c1b6e9387356d908f5cd011cc7a32799 passed final browser retry 48663254052, Space and GIS. Publication paused at founder's request. Map branch starts at that exact checkpoint; no HQ2 branch merge. Shared world-map.mjs and world-map.css copied unchanged. Inspected HQ2 adapter, map tests and map documentation; remaining HQ2 integration references are not copied into HQ1.
Portland adapter captures original scene asphalt surface rectangles as dashed local centerlines, and original building footprints from existing builder. Real business entrance markers reuse neighborhood.venues, Javan and openHAUS venue records. Roads are compressed scene coordinates, not verified survey lines; no fabricated connecting roads, no overlays of unrelated UTM highway review coordinates. Source-backed regional data remains in existing separate review tools, pending georeferenced player location and continuous regional world. Airport, MAX, highway, indoor and park map coverage is incomplete; no GPS, real-world distance claim or route guidance. Map credit labels scene-local distances. No external map downloads or unnecessary 3D meshes. Shared engine caches one local layer and skips drawing when hidden.
Independent Map toggle, G, Escape, pan, zoom, wheel, pinch, recenter, straight-line waypoint/clear, north and heading. Player pose from current authoritative vehicle state during driving, walking position/yaw otherwise. Existing Places, M audio and controller bindings retained. Map unavailable in independent interior/airport/rail/preview scenes, hidden on return. Left-side overlay intentionally avoids right speedometer and lower driving deck; actual browser layout verification pending. New tests cover scene geometry, heading and pose independence. Browser checks cover desktop, portrait, landscape, map interaction, walking, stationary vehicle camera invariance and interior return; not full on-road driving or hardware tests. Actual screenshots pending workflow. Do not publish until map and consolidated main-target validation pass. Prior release #106 alone does not include map. No merge/deploy.
