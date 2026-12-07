#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
[ -f worker-v149/wrangler.toml ] && [ -f worker-v149/wallet-service-v151.mjs ] || { echo 'Install v1.51 first.' >&2; exit 1; }
# Update the existing Worker. Its previously configured service account secret remains on Cloudflare.
# Do not run Firebase Functions deployment, change billing, or upload the key again.
(cd worker-v149 && npx --yes wrangler@4 deploy)
url='https://summoning-arena-wallet.summoning-arena-belde.workers.dev'
curl -fsS --retry 3 --retry-delay 2 "$url/health" | python3 -c 'import json,sys; h=json.load(sys.stdin); assert h.get("version")=="v151" and h.get("configured") is True, "Worker is not configured or is still on an older version"; print("v1.51 free wallet health check passed")'
printf '\nGame: https://29leehayoon1-del.github.io/room-test/accounts-v151.html\n'
