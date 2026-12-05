SUMMONING ARENA v1.00 — free dragon placement and board swaps.

During preparation, press Move dragon on the dragon preview (or select its keeper twice) and tap anywhere in the playable friendly half. The spawn position is saved at 0.1% precision instead of snapping to tiles. The preview image is click-through; its small move button remains interactive. The recruited dragon is excluded from friendly collision separation; normal combat movement and attacks remain.

Drag and release or select two occupied board slots: matching units at the same merge rank below +10 merge as before; otherwise swap intact pieces. A one-second hold on an eligible target still activates Shadow Chain or Sheep Herder assignment. Recruits can swap with other recruits in the pocket, not with normal units outside it.

No balance changes. Existing v99 Contact rule fragment remains applicable. New placement coordinates use the existing deployment form string; peer board metadata retains the legacy grid approximation for compatibility. Both co-op players should use this version. Live Firebase acceptance and browser touch interactions not tested.

SUMMONING ARENA v0.99 — v0.91 baseline, no AI features.

BALANCE: Friendly base HP/DMG reworked for Knight, Sniper, Sheep Herder, all Rimuru forms, Promise 2/3, Tideweaver and spirits, and recruited enemies. Promise 1 remains a 1-HP non-combat recruiter. Rank growth uses 1.78 rather than 1.8 where appropriate. Recruits have independent stats with a limited captured-wave bonus. Enemy HP budgets rise toward the wave-10 boss gate and then by 36% per wave. Enemy damage scales 8.5% per early wave, 13% after wave 10. Co-op applies 1.5x enemy HP, unit damage, crystal damage, damage-over-time and special attack coefficients; enemy dragonkeeper healing is 15 HP per 1.5 seconds. Friendly stats are not multiplied in co-op.

CONTACT: Open Contact from the signed-in header. Players can submit a title, device, description, see their own reports and privately reply. Belde (existing admin UID) can view/filter/search all reports, reply, resolve and reopen them. The report collection is arenaReports in the existing RTDB, separate from game profiles. No external report service.
IMPORTANT: contact-rules-v99.json is an additive fragment, NOT a replacement for your current Firebase rules. Before players can use Contact, add the arenaReports property from the fragment under your CURRENT rules object in the Firebase Realtime Database Rules tab, and publish. Keep every other rule. Verify with a normal test account and the admin; never set global read/write true. Existing game rules must already allow waves 1–19. If root read/write permissions have been broadened, fix those before using the private report feature. No report data from GlobalH is copied here.

INSTALL: unzip in a temporary directory and run install-v100.sh. It checks main and a clean tracked working tree, pulls, copies explicit files, archives explicitly superseded files and old installer ZIPs to Trash, commits, pushes. Existing assets and unrelated files are retained. Does not deploy Firebase rules or edit database data.

TESTS: node test-v100.mjs, node simulate-v100.mjs. Simulation is an automated heuristic, not human or live multiplayer testing. Contact rule structure checked; actual Firebase security/rules publication and browser UX are unverified.
