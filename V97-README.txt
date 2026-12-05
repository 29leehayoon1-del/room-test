Summoning Arena v0.97 — Guard command and model recovery

This update preserves the current gameplay, including cross-board ability targeting.
- Explicit assign/attach/protect/guard/put/send requests distinguish sheep from the target.
- Common sheep spelling variants (ship, ships, sheeps) are recognized.
- Sheep requests with a named target are applied through the same validated board actions used by the player. Explicit sheep requests assign available sheep up to five per target. Completion messages report actual board assignments. Combat deployment applies changes at the next reinforcement cycle.
- Explicit guard targets persist for new sheep; ordinary automatic guarding will not replace existing assignments. Promise 1 peer assignments follow its moved slot.
- Model transport tries Qwen2.5-1.5B q4 WebGPU on browsers exposing WebGPU, then a fresh worker with Qwen2.5-0.5B q4 WASM on failure. Browsers without WebGPU start with the smaller WASM model. Models are fetched from Hugging Face at runtime, not included in the ZIP. Network/device failures can still prevent freeform generated chat. Commands remain available without the model.
- Node simulations cover exact reported inputs, board target encoding, five sheep, moved Promise 1 and next deployment, and mocked backend recovery. Actual CDN/model generation and live Firebase gameplay are not verified.
- Installer archives old tracked version pages and explicitly replaced modules, plus old update ZIPs, in Trash. It preserves shared dependencies, image assets and Firebase files. It does not remove unverified unused assets.

Install: extract into ~/GameDev/room-test, then bash install-v97.sh.
