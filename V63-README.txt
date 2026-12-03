Summoning Arena v0.63 — Promise 2 & 3 animation polish

Based on the complete v0.62 game. All previous files preserved byte-for-byte except the current accounts.html entry point. Versioned v0.63 modules and 218 new sprite files are added.

Promise 3's floating HP and DMG gain labels are slightly smaller (10–16px to 9–14px range, with 1px line gap), still displaying exact gains. Promise 2 and 3 have reordered left/right gait sequences with stable body anchors and motion-warped intermediate frames. Promise 2's walk is 48 frames over 1 second; Promise 3's walk is 56 frames over 1.167 seconds. Both attacks are 33 frames over the existing .67-second animation window, sampled at 48 Hz. Gun attack has a short muzzle flash and faster projectile synchronized to the existing impact time; sword attack uses a generated embedded slash, without the redundant target overlay. Stable walk start and facing are included in co-op snapshots. Character portraits, identities, abilities, damage, HP, attack cooldowns and movement speeds are preserved.

The new artwork uses generated key poses plus optical-flow-interpolated frames, not 48 independently drawn poses per second. Actual displayed FPS depends on device refresh rate and rendering performance. 30 automated checks and all versioned JavaScript syntax checks passed. Sprite contact sheet inspected locally. Live browser rendering/Firebase synchronization and public deployment not verified.

Install the ZIP in the existing Git repository root. accounts-v63.html and accounts.html load v0.63. Test: node --experimental-default-type=module test-v63.mjs
