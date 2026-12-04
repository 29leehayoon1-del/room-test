Summoning Arena v0.71 — recruit and combat refinement
- Persistent three-slot Promise 1 pocket below main board, drag between owned board and pocket; matching recruits can merge. The old main-board list is removed. Moving a recruit changes future deployments, not already-spawned actors.
- Reworked existing rear-view Goblin and Goblin Warrior artwork, matching the original enemy body height and footprint. 40 walk frames and 32 attack frames each; melee damage lands at 0.30s with distinct club/sword impact effects. Existing stats retained.
- Dragonkeeper prioritizes its paired living dragon; after its death, heals the living ally with highest max HP (including teammate, excluding keeper and invulnerable units), 10 HP every 1.5s. Healing is capped at missing HP.
- Promise 2 shield grants count as healing at grant time, credited to Promise 2. Existing rank +3 requirement remains.
- Base crystal is shifted 5 percentage points rearward and layered behind units; combat geometry unchanged.
- Masked Ravager starts at 5,000 HP; enraged 5% lifesteal applies to actual HP and HP shield damage from all attacks including every Heavenly Roar pulse, excluding nullified hit shields. Roar retains 20 hits of 13 damage.
- Local tests: node --experimental-default-type=module test-v71.mjs (77 checks). Browser navigation was blocked by environment; live interaction/Firebase unverified.
- No new Firebase rules needed beyond published v67 rules.
