# World Sports & Media 001
Founder-approved handoff 2026-11-28. Additive shared foundation on current production base 0d7f66f26195491bf1c79fc4f621f9193eea6782. No HQ1/HQ2 scene code or production entry modified. No sports subscription, payment, API key, provider scraping, video copying, or new dependency.

Review at /labs/sports-media/ on an isolated branch preview. Loads the documented YouTube example only on explicit interaction. One official iframe with provider controls, advertisements, branding, external fallback and minimum 200x200 dimensions. Expand/collapse changes dialog layout without replacing iframe. Native fullscreen available through player controls where supported. Closing destroys iframe and restores focus; host hooks allow future scene pause/resume. This is a dialog preview, not a 3D jumbotron or actual arena integration. Review mobile viewport, keyboard, controller, iframe failure and focus behavior before release.

Moda Center and Capital One Arena have configuration placeholders with team/sport metadata, empty approved source lists. Authorization flags are trusted catalog metadata, not proof of rights; require editorial review, provider status and applicable permissions, never accept arbitrary user records. No official footage or schedules selected. Shared city scheduling service remains authoritative. No fabricated game dates. Spoiler-free metadata title helper does not control provider thumbnails, titles or recommendations. Do not imply partnership. Future approved catalog and discovery must respect API caching, copyright, youth safety and takedown procedures. Real-member presence is reserved for shared identity/presence; no NPC spectators.

References:
https://developers.google.com/youtube/player_parameters
https://developers.google.com/youtube/terms/required-minimum-functionality
https://developers.google.com/youtube/terms/developer-policies
https://developers.google.com/youtube/iframe_api_reference

13 isolated JS checks passed (10 logic, 3 stripped-module syntax). Three Node test cases added, not run here. Actual iframe playback, WebGL scene lifecycle, browser screenshots, native fullscreen, mobile and controller testing pending. No merge/deploy. Coordinate with HQ1 and HQ2 development; reuse this module, do not duplicate it. Rollback: revert PR after integration.
