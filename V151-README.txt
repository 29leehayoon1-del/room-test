Summoning Arena v1.51 — One-card packs, Double Pack, owned-grade selection

Requires v1.49 with the free Cloudflare Worker already configured (v1.50 supported).
- Standard Pack: 10 Belde per pack, one card, 1% double grade.
- Double Pack: 30 Belde per pack, one card, 5% double grade. Separate unopened inventory.
- Buy/open one or ten of either type. Ten unopened packs produce exactly ten newly rolled cards.
- Existing completed openings are recovered as originally committed (including old three-card results); no rerolls.
- Generated purple and gold Double Pack artwork. Responsive drag-to-pull card stack, constrained tear, swipe cards.
- Click a grade badge in Layout, Lobby or Card Collection to choose a grade you actually own. Identical combinations are grouped with quantities and sorted by effective multiplier.
- Equipped grades are saved server-side and used in the next match. Battle and upgrade icons show that match's grade; mid-battle changes are intentionally not allowed. Default remains best owned grade until explicitly selected.
- Belde remains unlimited; admin cards do not consume public serials. Grade odds, serial limits and all other balance rules are preserved.

Install using install-v151.sh, then run deploy-free-v151.sh from the repository. This updates the same Worker and uses the existing secret; do not generate a new key or redeploy Firebase Functions. No database rules changes. All players should use v1.51, since old client versions expect the old wallet response version.

Verification: local simulated REST transaction and grade tests, syntax and packaging checks. Browser navigation was blocked by the environment; live animation, authentication and multiplayer must be verified after deployment.
