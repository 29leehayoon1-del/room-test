Summoning Arena v1.12 — preparation idle animations
Requires v111.
23 distinct animation profiles for allies, enemies, special forms and spirits, plus slower recruited variants. Existing character sprite loops use a staggered preparation clock; Promise 1 looks around, Absorber draws his sword, and Sniper cycles existing reload frames. Other motions are subtle CSS sprite transforms, not new hand-drawn frames. Reduced motion supported. No combat or Firebase rule changes.
Run node test-idle-v112.mjs from the installed repository for profile and integration checks.
