# HQ1 Build 018 — Line 6 stop accuracy and bus cabin detail
- Corrected the earlier illustrative intersection list: those eight intersections were not verified as actual Line 6 stops and must not be presented as a complete stop inventory.
- Replaced it with five official schedule timepoints: Goose Hollow MAX Station (1114), NE Grand & Holladay (2175), NE M L King & Alberta (northbound 5890 / southbound 5889), N Vancouver Way & Jubitz (northbound 13635 / southbound 13643), and Jantzen Beach Main Stop (1026).
- The route remains a selected-timepoint passenger simulation, not the full stop-by-stop route. Full stop inventory, exact stop coordinates, GTFS realtime, and real arrival times are not connected.
- The official schedule preview is effective 2026-11-29; no schedule times are cached. Verify service changes before live integration.
- Added original cabin details: fare reader placeholder, priority/mobility space, stop-request buttons, handrails, driver partition and interior stop display. These are generic original geometry, not a claim of exact TriMet vehicle specification or livery.
- No fares or payment flows are enabled. No HQ2 scene code is changed; only its World identity label is reconciled to current main.
Sources: https://trimet.org/schedules/r006.htm ; https://trimet.org/schedules/preview/w/t1006_0.htm ; https://trimet.org/schedules/preview/w/t1006_1.htm ; https://trimet.org/schedules/r006text.htm
