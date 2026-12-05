Summoning Arena v0.95
- Co-op: select an owned board unit to sell. Refund = floor(base resale price * 2^(rank-1) / 2), base price 1 for epic and below and 2 for legendary. Free recruits discard for 0; unique Promise 1, Rimuru and Tideweaver protected. Existing combat copies are not removed; future deployments use the new board.
- AI rooms shuffled when entering the lobby or clicking Shuffle rooms. All 6000 titles unique within each catalog and disjoint from immediately previous catalog. Population remains explicitly simulated.
- AI requests: persistent target rank for merging, upgrade, sell, guard, collect and roll; existing Rimuru, form and ready commands retained. Model prompt uses concise board facts and actual conversation turns. Known commands and facts use reliable short acknowledgments; invalid JSON, irrelevant assistant boilerplate and overlong model replies are rejected. Model runs locally as before; output quality and live inference not verified in this environment. No new API key.
- Planning phase shows owned and teammate units as visual-only actors, using a wider row spacing for clarity. Existing own dragon placement control retained. Combat deployment geometry unchanged.
- Existing assets from installed v94 required. No new Firebase rules edits included. Live multiplayer and model CDN not verified.
- Tests: node --experimental-default-type=module test-v95.mjs
