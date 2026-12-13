# HQ1 — Regional casino expansion handoff 001

Founder request, December 11, 2026. Continue directly in the HQ1 development branch, preserving all existing Portland Soul District, NNB, NorthLeftChef, geographic and shared interaction work. Do not merge HQ2 wholesale or publish.

## Target venues
1. ilani Casino Resort, Ridgefield, Washington — first priority; real venue reference: https://ilaniresort.com/about-ilani/directions/ and https://wsgc.wa.gov/node/6365.
2. Spirit Mountain Casino, Grand Ronde, Oregon — https://spiritmountain.com/ and https://spiritmountain.com/getting-here/.
3. Chinook Winds Casino Resort, Lincoln City, Oregon — https://www.chinookwindscasino.com/contact/. Later regional extension.

## Shared implementation
Use HQ2 PR #111 (https://github.com/1AGEthe3rd/1age-space/pull/111), Build 015 baseline 86575fd and the regional casino expansion commit on that branch. Read the newest validation before porting. Selectively reuse world/gameplay/resort-games.mjs, poker-demo.mjs, poker-classic.mjs, holdem-table.mjs, poker-table-motion.mjs, casino-motion.mjs, reel-motion.mjs and the associated tests. Reuse/adapt hq2/poker-table-visual.mjs, casino-table-visual.mjs, resort-reel-visual.mjs, resort-game-ui.mjs, resort-games.css and the parameterized resort-interior.mjs instead of implementing duplicate rules. Retain HQ1 controls, collision, transitions and return pose. Keep region-specific catalog and scene metadata separate; no MGM-specific restaurant references at new venues. Provide seven free-play formats: Blackjack, Roulette, Reel Match, Texas Hold'em, Omaha, Five-card Draw, Seven-card Stud. Preserve hidden cards, reduced motion, independent cabinet state, seated camera and exact walking return.

## Geographic and release boundaries
Use authoritative public venue locations, verified regional road data and distinct original virtual interiors. Mark separate scene transitions until actual walk/drive connections are validated. No fabricated exterior geometry, exact floorplan, tribal endorsement, operator partnership, real reservations, money, crypto, credits, wagers, purchases, rewards or payouts. Do not copy protected logos, artwork or floorplans. Confirm which games are actually offered if describing the real venues; label the virtual catalog as independent. Verify venue entry, each interaction, return, desktop and touch portrait/landscape, reduced motion, unit tests and regression of existing HQ1/HQ2. Save actual browser screenshots and test results. Keep draft and production unchanged until founder publication approval. Do not claim tests passed until results are retrieved.
