V187 — Guided Tutorial and Game Records Permission Fix

- Stronger tutorial spotlight: dims the surrounding screen, adds a gold animated outline, and focuses on one target at a time.
- Interactive tutorial steps now wait for the player to:
  1. Summon units until a matching pair is available.
  2. Merge two units with the same name and rank.
  3. Select a sellable unit.
  4. Press Sell to receive blue crystals.
  5. Upgrade a unit when an upgrade is available.
  6. Hold an enemy portrait for one second to inspect its ability.
- Tutorial input is not blocked when a target is temporarily unavailable; the player can keep playing until the target appears.
- Firebase database rules now grant Belde admin read access at the gameRecords collection root while preserving player access to their own records.
- Game Records shows a clearer message if the latest database rules have not yet been deployed.
- Deploy both the database rules and website for the changes to take effect.

Firebase rules follow-up:
- Removed unsupported Realtime Database Rules method numChildren(), which caused deployment to fail.
- Recording writes still use the client-side 3,600-frame / 20,000-event caps.
- The metadata frameCount and eventCount fields retain their individual validation limits.
- Finished records must include both count fields.
- Deploy database-rules.json again before testing Game Records permissions.
