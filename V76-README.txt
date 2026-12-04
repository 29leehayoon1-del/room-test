Summoning Arena v0.76 — Demon combat and enemy roster
Install on top of v0.75. No extra Firebase rules changes if Wave 19 rules were already published.
- Demon basic attacks and special casts use 3-second, 96-frame (32 fps) atlases.
- Motion-warped existing front key poses; newly generated rear three-quarter demon poses.
- Crimson's Blood Scythe still charges for 2 seconds, followed by 1 second of release/recovery.
- Enemy/recruit outlines are render-level styles, not a full replacement of every old character's artwork.
- Masked Ravager: 67.5 unit damage, 27 crystal damage, 19.5 x 20 roar.
- Shadow Binder: 36.75 basic damage, 15.75 crystal damage, 42 spear.
- Crimson Reaper: 42 basic damage, 15.75 crystal damage, 63 Blood Scythe, 5.25/s bleed, 7/s scorch.
- Enemy roster: tap individual portrait to toggle highlight, hold for 1 second to inspect, release to close.
- Both demon recruits now have separate rear-view atlases and functional abilities. Recruited Ravager uses his existing boss artwork as an allied fallback because new rear art was unavailable. Original earlier rear assets remain in use. Guard recruits retain the existing Goblin mapping.
- Demon attack interval is 3 seconds, with separate 3-second casts. Recruited Shadow Binder links only to an eligible same-owner ally.
- 13 focused logic/asset checks passed: node test-v76.mjs. The browser was blocked from navigating to the local test page. Live Firebase and touch gestures have not been verified.
