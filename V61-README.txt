Summoning Arena v0.61 — Promise refinements

Based on the actual v0.60 archive. Sniper remains unchanged. Promise 2 retains his original black-haired identity, with new portrait and rear-facing pistol poses. Promise 1 now uses the short orange-haired white blouse/skirt design, with randomized butterfly trajectories and a 1.2-second rise, direct walk, 0.65-second look, arm raise and selection. Promise 3 inherited HP and damage are emitted as numeric text-only events; no inherited buff sprite is drawn. Existing shield and inheritance mechanics are retained.

Install into the existing repository root; the archive contains a complete v0.60/v0.61 build with shared assets. Use accounts-v61.html or accounts.html.

Regression test: node --experimental-default-type=module test-v61.mjs
14 automated checks passed. JavaScript syntax checks passed. Chromium navigation was blocked by the environment; browser gameplay, Firebase sync and published Pages deployment are not verified. New generated sprites use held key poses sampled at 24 Hz, not 24 distinct drawings per second.
