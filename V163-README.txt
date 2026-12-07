BELDE v1.63 — Support/Model cleanup + enemy behavior fixes
Requires installed v1.62 (run install-v162.sh first if you have not already).

This patch updates the Mythic Triplets/Tideweaver art to the v163 assets and keeps the restrained white Mythic frame. It switches all five Mythic portraits to transparent-background character-only icons: Triplets main, Triplets Assassin, Triplets Ranged, Triplets Support, and Tideweaver.

Gameplay fixes in this update:
- Support Triplet aura is corrected to 10% bonus damage while alive, plus 1% extra damage per wave after placement. Healing remains 1.0% max HP per second, scaling by 0.1 percentage points each wave.
- Support scaling is preserved so her wave-based progression actually updates, and the golden prayer field effect can appear in preparation as well as battle.
- Assassin retains the untargetable teleport window, uses the cleaned walk/attack frames, and the v163 portrait/frame set.
- Support and Tideweaver both use the v163 art set.
- Crimson Scythe (blooddemon) gains gems whenever anything dies, not only allied deaths.
- Shadow Binder (shadowdemon) becomes a ranged enemy with a 6-tile attack reach. Its basic shadow-spear active now fires on a 7 second cadence and uses normal-damage scaling.

Existing accounts, Firebase data, co-op rooms, card ownership, and the v162 progression logic are preserved.
