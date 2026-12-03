SUMMONING ARENA v0.53 — Promise paths
Install over v0.52 in the existing GitHub Pages repository. The patch intentionally references earlier working game assets and modules. Both co-op players must use v0.53.

ONE-TIME FIREBASE SETUP (optional for Belde-only play, required for grants):
Open Firebase Console > room-test > Realtime Database > Rules. Back up the current rules. Add the specialAccess object from v53-firebase-rule-fragment.json INSIDE the existing top-level rules object, as a sibling of profiles, progress, publicRoomsV2, etc. Preserve all other existing rules. Publish. Do not replace the rules with the fragment alone. The rule allows signed-in game profiles to read permission flags; only the authenticated UID recorded in adminUid can grant/revoke flags. In Accounts, Belde can toggle Promise 1 and SpiritSummoner independently. A non-admin account without the flag cannot choose Promise 1 in the normal client. The guest deployment check is performed by the host; this remains a client-hosted game and is not a tamper-proof authoritative server.

Design choices:
- Common 60%, Epic 30%, Legendary 10% when Promise 2 or 3 is selected; free opening Epic remains.
- Knight HP increases by an additional 10% of existing scaled HP per merge step above +1. Attack unchanged.
- Promise 1 starts at +10, Lv.6, 1 HP, does not enter ordinary rolls. One random unit per cleared wave; each captured enemy uses its unbuffed monster-definition HP and damage. Selecting Dragon or Dragonkeeper yields the pair. Recruits deploy once per wave and can be benched/repositioned through Recruits. Dragon placement is on the friendly half.
- Promise 2: 22 base HP, 5 damage, 1.6s SPA; +5 HP per combined Promise 2 board rank, normal merge/upgrade scaling retained. +3 or higher death adds a one-hit shield to every live allied target including co-op teammate.
- Promise 3: 48 base HP, 18 damage, 3.1s SPA; 1.625 movement speed (50% of normal goblin). 30% of the dead ally max HP and pre-steal damage divided among surviving same-owner Promise 3 units.
- Promise portraits face forward; battlefield actors use rear-facing art. Original enemy front-facing art retained. Older monsters reuse the previous directional animation atlas, Greed/Warlord use new rear frames. New Promise motion uses generated keyframes plus alpha-blended intermediate frames. Live visual smoothness not verified.
