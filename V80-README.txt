Summoning Arena v0.80 — illustrated inspection rebuild
Requires v0.78 or later installed (all earlier game dependencies and assets retained).

- 36 generated, individually cropped fantasy skill illustrations, plus 10 illustrated enemy portrait crops, and 4 existing Rimuru form art assets.
- Shared ability renderer for main-board units, enemy roster/battlefield detail, and all five visible Layout units.
- Pointer capture and release handling for one-second mouse/touch hold; existing tap and drag actions preserved.
- Explicit HP, DMG and SPA; no duplicate legacy ability description on battlefield detail. Existing game balance remains unchanged.
- No Firebase changes required.
- Artwork limitation: portraits are crops of new illustrated skill art, not a separately generated portrait atlas; Rimuru art reuses existing form artwork. Recruited Ravager rear model was not rebuilt.
- Local Chromium tests used the actual game modules, page markup and CSS with a mock Firebase interface and inline WebP assets (normal local navigation blocked). Real login/multiplayer not tested.
