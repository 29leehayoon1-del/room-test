SUMMONING ARENA v0.70

Based on v0.69; retains all previously shipped game files and Firebase v0.67 rules compatibility.
- Friendly overhead number is current HP + remaining HP shield, rounded up. Stacked independent blue shield/red HP gauges remain. Hit-charge text is digits only, small, 80% opacity, no badge background. HP-shield-only units have no separate number/badge.
- Masked Ravager: 88 flow-interpolated roar frames (24 windup, 48 sustained loop, 16 recovery), 48 fps sustained pose sampling; actor-local mouth core and expanding rings with ground area pulses. 13 x 20 damage preserved. Persistent slow-moving black/crimson aura starts when enrage triggers at or below 50% HP; original immunity, attack-speed and lifesteal rules preserved.
- Tempest Warlord: new generated walk key poses interpolated into a 32-frame loop; original idle, attacks and special sprites preserved.
- Knight: additional compounding 1.03 multiplier per merge rank on existing HP and damage scaling; rank 1 unchanged. Existing HP-specific 5% per rank and shop upgrades retained.
- Wave clear/prepare/start banners and server-time-driven actor-layer fade out/in, without changing combat or recruitment timing. Co-op board and hold inspection retained.
- Regression: node test-v70.mjs (70 checks). Art frame coverage and deterministic mechanics checked; live Firebase and browser animation quality not verified.

Install in ~/GameDev/room-test:
  git pull --ff-only origin main
  unzip -o ~/Downloads/summoning-arena-v70.zip
  git add accounts.html accounts-v70.html *-v70.js battle-v70.css assets/units/v70 V70-README.txt test-v70.mjs
  git commit -m "Summoning Arena v0.70 Combat polish"
  git push origin main

https://29leehayoon1-del.github.io/room-test/accounts-v70.html
