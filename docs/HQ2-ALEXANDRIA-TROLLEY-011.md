# HQ2 Regional Build 011 — Alexandria King Street Trolley

Stacked on Regional Build 010 (#68). Adds a reusable King Street Trolley route model using the publicly documented endpoints King St–Old Town Metro and City Hall/Market Square, with a waterfront continuation as a distinct Old Town destination. Models ordered intermediate stop placeholders, bidirectional adjacent-stop trips, virtual ride progress, endpoint clamping and nearest-stop lookup. Service metadata records the published free fare and 15-minute frequency, but explicitly does not claim live departures or real-time service status.

Sources:
- https://www.alexandriava.gov/public-transportation/king-street-trolley
- https://www.dashbus.com/trolley/
- https://www.dashbus.com/schedules/

Seven stop positions are compressed scene-local placeholders, not surveyed coordinates or a complete official stop inventory. The route model is a development foundation; it is not yet wired to a rendered trolley vehicle, animated passenger ride, live DASH feed, actual schedule, accessibility QA or continuous surveyed street geometry. No real-time timetable is displayed. No changes to Metro topology, vehicles, HQ1, financial services, casino play, or production.

Node regression tests are included and should run in CI. No merge or deployment authorized. Rollback by reverting this PR.
