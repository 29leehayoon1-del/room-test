Summoning Arena v0.57
Install over your existing GitHub Pages project. Includes the required module graph and reconstructed asset tree. No Firebase rules changes.
New Promise art uses generated key poses and optical-flow interpolation, with 24 FPS locomotion playback. Rear recruit sequences were reprocessed from the previous rear keyframes and calibrated to original enemy dimensions; they are not newly drawn 1:1 models.
Recruitment uses the same enemy renderer, same wave and same coordinates. Reward commits at selection; both storage areas full means the new recruit is skipped, not an old recruit overwritten.
Promise 3 HP 24, damage 9, inheritance 10%.
Tests: JS import/syntax; ten combat simulations; selection routes; pocket capacity, merge identity, frame availability. Chromium offline DOM test confirmed same coordinates, sprite source and width, selection and next wave; real Firebase and live visual quality not verified.
