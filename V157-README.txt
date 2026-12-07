Summoning Arena v1.57 — boss motion, Shadow Binder tether, centered HP and crystal drops
Requires installed v1.56. Both co-op players should update.
The new generated sprite sheet is individually cropped and aligned to a common torso and foot baseline. 12 idle, 16 walking, 12 entrance and 12 basic attack generated poses; entrance and attack settle to the idle frame (13 displayed frames each). The remaining special attack poses are reused from v1.56. The 24-frame image-generated tether atlas replaces dotted SVG lines for enemy and recruited binder links, including multiple links to the wave 20 boss. The effects switch hides tethers.
Health bars center on the unit anchor; HP labels are independently centered with their intrinsic text width, including 4–6 digits.
Summoning crystal kill awards: Dragon 5, Dragonkeeper 5, Tempest Warlord 15, Masked Ravager 20, Crimson Rift Fiend 30. Other enemies 1. The amount is carried in the existing kill ledger and credited only once per wave/enemy ID for each participant. Existing saved reward records without an amount retain their original one-crystal award. This does not change golden Belde rewards or the admin's unlimited crystals.
No Firebase/Cloudflare update needed if v1.54 backend/rules are already deployed. Keeps solo save format and existing account data. Browser gameplay and visual motion still need live verification.
Install: bash install-v157.sh
Game: https://29leehayoon1-del.github.io/room-test/accounts-v157.html
