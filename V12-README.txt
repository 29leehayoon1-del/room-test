SUMMONING ARENA v0.12
Deploy database rules and push files using the instructions accompanying the update.
Wave 4: four 45 HP goblins and one 80 HP warrior.
Wave 5: 30 HP Dragonkeeper, 3 x 70 HP guards, 300 HP Dreadwing Dragon. Dragon width 23.37% vs normal 7.79%.
Dragon attacks the crystal with 3 claws, followed by a 3-second charge and fire; each strike costs 1 crystal HP. Unit damage values: 12 claw, 45 fire.
Enemy inspection describes special abilities. Test next wave remains available through wave 5.
Target filtering, area damage, healing and guard pursuit/return are exported pure functions in battle.js for the future friendly-unit simulation. There are currently no friendly units; the guard and summoner remain at their posts, dragon stays at full HP, and only dragon attacks the crystal in wave 5.
Tests: Node assertions passed for attack timing, crystal damage, wave progression, shared skip voting, targeting, AoE, healing and guard movement. Browser navigation was blocked by environment policy, so visual and live Firebase testing are outstanding.
