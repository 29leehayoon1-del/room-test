Summoning Arena v1.55 — Crimson Rift Fiend visual and portal polish
Requires v1.54 (including the previously deployed wave 20 rules and free Worker).
Boss display width is 22.5% of the arena instead of 25% (10% smaller).
The body/feet and HP bar now use the same center anchor. Visual movement is
interpolated without changing the simulation positions, range, damage or speed.
New generated animation sheet: eight entrance poses with seven alpha-blended
intermediate images, sixteen walking poses, and subtle idle poses. Previous
attack/guard frames are retained, cleaned and centered; the portal cast uses
the raising-arm frames without showing an extra portal beside the boss.
The portal is an animated 32-cell atlas: opening sequence then a looping effect.
Portals and their linked Shadow Binders spawn in fixed enemy-side back-row
positions (50,28), (38,28), (62,28), (26,30), (74,30), in arena percentages.
They no longer use the moving boss's position. Five-portal cap, one binder per
portal, boss stats, shared HP, attack counters, guard count and rewards unchanged.
Effects-off hides the separate portal artwork and skips the boss entrance.
No changes to Firebase, Cloudflare, account data, grades or currency. No new
backend deployment if v1.54 was already deployed. Both co-op players update.
Frame and isolated combat tests passed; live browser rendering and gameplay not
verified. The defeat still uses the reversed entrance; intermediate entrance
frames are blends, not separately generated poses.
