SUMMONING ARENA v0.60 — Promise and Recruitment animation update

Baseline: all seven versioned v0.59 source files were reconstructed and checked against their GitHub blob SHA-1 values. This archive contains v0.60 source, its unchanged v0.57/v0.50/v0.45 runtime modules, styles and assets, and the new versioned assets. Existing Firebase settings and account data are not modified. Install at the repository root; older versioned files on GitHub remain in place.

Changes:
- Promise 1: new seated dress sprite, independent butterfly motion, seated-to-standing transition, recruit selection starting at surviving unit's actual coordinates. Three crystals granted once per successful recruit reward; no copying if Promise 1 died.
- Recruited Goblin Warrior: newly generated, rear-facing idle, step and sword-raise/swing/recovery images. Front goblin/bodyguard and warrior attacks have revised timing using their existing generated art. Regular and bodyguard recruitment share Goblin identity.
- Promise 2: new generated bubble and 1 shield badge; persistent numeric shield status; new bubble burst on award/consumption. Existing black-haired gun character artwork retained.
- Promise 3: new sword-ready portrait, idle, step, equip and slash sprite frames. 10% shared inheritance continues to exclude deaths of another Promise 3.
- Knight: 5% extra HP per merge step; previous underlying rank and damage scaling retained. Corrected tooltip and page title.

Testing: Node syntax checks passed for 5 changed JS modules; 11 logic/asset/snapshot checks passed (node test-v60.mjs). Browser navigation was blocked by the execution environment. Real login, two-player Firebase sync, actual on-screen battle rendering, and GitHub Pages deployment not verified. No external service writes were performed.

Art limitations: newly generated source has a few key poses per character; in-between images use image-based movement and timed holds, not hand-drawn unique frames. Promise 1's walk uses the standing/pointing art with motion rather than a full dedicated walking cycle; Promise 2's character art and original front-facing goblin/warrior art were not entirely replaced. The generated promotional mockups are not game screenshots and do not represent verified deployment or testing.

Deployment: from ~/GameDev/room-test with your v0.59 repo present, extract this archive into the repository root. Add versioned source and new assets, commit and push main. After Pages deploys, open https://29leehayoon1-del.github.io/room-test/accounts-v60.html.
