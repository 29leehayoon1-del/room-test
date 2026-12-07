Summoning Arena v1.35 — One-time summon entrances

Replaces the v1.34 transform effects with a 10 FPS image-sequence renderer. Allied board pieces play once per match, using stable piece keys; new pieces can play, but movement, merging and repeated deployments do not replay. Promise 1 plays on the initial preparation. Enemies play once in the preparation stage of each wave. Wave 11 waits for the arena blackout. Recruits remain excluded. Turning effects off cancels visuals without affecting combat.

25 separate effect atlases contain ten raster frames each. Knight uses nine newly generated kneeling-to-standing poses; the tenth frame is the live idle sprite. Other profiles reuse the current character's existing image artwork with individually drawn effects, rather than newly generating ten character poses for every unit. The last frame returns to the real idle renderer. Combat timing remains unchanged; skipping preparation can interrupt an entrance. Full browser/co-op appearance and old asset availability have not been verified.

Requires an installed v1.33 or v1.34. No new Firebase rule deployment is required for this patch.
