Summoning Arena v0.62 — Promise 1 continuity and original monster recruitment

Based on the complete v0.61 archive. The seated Promise 1 actor is deployed as soon as the path is chosen, including prep, and reused when recruitment begins. The recruitment timestamp no longer overwrites the starting coordinates. Butterflies animate during preparation. The 1.2s stand, walk, look and point sequence is retained. She still must survive to recruit.

Enemy definitions and wave damage formulas are shared by enemies and recruits. Recruits retain their source wave HP, base attack damage/cooldowns and movement, and the original abilities. Bodyguard is now a distinct recruit (retains post defense), and Dreadwing can be captured directly; capturing Dragonkeeper still provides a linked dragon. Merge scaling remains 1.8 per rank and uses the destination recruit's original source stats. Bloodlust has a live floating percentage display. Dragons use three claw strikes every 2 seconds, a 3-second fixed-area fire charge and the original area damages; directional fire, heal and claw effects target the correct side. Greed steals and distributes damage; Warlord retains dash and cocoon. New generated rear-view warrior and dragon frames use the original shaded creature style, with held source key poses rather than 24 independently drawn images per second.

Install the ZIP in the existing Git repository root. accounts-v62.html and accounts.html both load v0.62. Older shared files/assets remain in the archive.

Test: node --experimental-default-type=module test-v62.mjs
25 automated checks passed, including previous Promise and Knight mechanics. Versioned JS syntax checks and ZIP integrity passed. Chromium navigation to the local test was blocked by the environment (ERR_BLOCKED_BY_ADMINISTRATOR); live browser appearance, Firebase synchronization and public deployment were not verified. Do not treat the new public URL as live until pushed and deployed.
