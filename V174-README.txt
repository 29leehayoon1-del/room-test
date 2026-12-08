BELDE TOWER v1.74 — Premium Pack Artwork & Reveal Ordering

Requires v1.73 to be installed first.

Changes:
- Replaces the regular and Double Pack shop artwork with newly generated Belde Tower foil pack illustrations.
- Uses a separate generated back-of-pack illustration for the manual seam-tear interaction.
- Adds 12 generated pack-opening keyframes for flip, tear, extraction and card-shuffle animation.
- Renders the new opening animation at 30 FPS with smooth interpolation between generated keyframes.
- Removes the Card collection button from the Shop. The internal card data listener remains available for existing grade selection and inventory logic.
- Changes card reveal order to best-to-worst, retaining the game's existing priority tiers: Z, Mythic, Magic, S-tier/high double-grade, Legendary, Epic, Common.
- Shows a rarity-colored glow during the automatic shuffle based on the best rarity in the opening batch.
- Improves the opening modal and responsive shop styling for desktop, tablet and mobile.

Install:
  bash install-v174.sh

Then publish:
  cd ~/GameDev/room-test
  git add -A
  git commit -m "v1.74 premium pack art and best-to-worst reveal"
  git push origin main

No Cloudflare Worker redeployment is required. This is a static front-end update.
