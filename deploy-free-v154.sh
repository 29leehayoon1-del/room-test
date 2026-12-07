#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
[ -f worker-v149/wrangler.toml ] && [ -f worker-v149/wallet-service-v152.mjs ] && [ -f accounts-v154.html ] || { echo 'Install v1.54 first.' >&2; exit 1; }
# Preserve the v152 wallet protocol and existing Worker secret. No paid services.
(cd worker-v149 && npx --yes wrangler@4 deploy)
url='https://summoning-arena-wallet.summoning-arena-belde.workers.dev'
curl -fsS --retry 3 --retry-delay 2 --max-time 20 "$url/health?t=$(date +%s)" | python3 -c 'import json,sys; h=json.load(sys.stdin); print("Worker response:",h); assert h.get("version")=="v152" and h.get("configured") is True and h.get("wave20") is True, "Worker is not configured or the wave 20 update is not active"; print("Wave 20 wallet ready")'
firebase deploy --only database --project room-test-98837
printf '\nGame: https://29leehayoon1-del.github.io/room-test/accounts-v154.html\n'
