#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
WORKER_DIR="$ROOT/worker-v149"
WORKER_URL="https://summoning-arena-wallet.summoning-arena-belde.workers.dev"
GAME_ORIGIN="https://belde.vercel.app"

command -v npx >/dev/null 2>&1 || { echo "Node.js/npm (npx) is required." >&2; exit 1; }
command -v curl >/dev/null 2>&1 || { echo "curl is required." >&2; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "Python 3 is required." >&2; exit 1; }

# Deploy a clean copy of the checked-out Git commit, not local cached build files.
command -v git >/dev/null 2>&1 || { echo "Git is required." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js is required." >&2; exit 1; }
REV="$(git -C "$ROOT" rev-parse HEAD)"
STAGE="$(mktemp -d "${TMPDIR:-/tmp}/belde-worker.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT
git -C "$ROOT" archive "$REV" worker-v149 | tar -xf - -C "$STAGE"
WORKER_DIR="$STAGE/worker-v149"
rm -rf "$WORKER_DIR/.wrangler"

echo "Source commit: $REV"
echo "Checking the exact Worker source before uploading..."
(cd "$WORKER_DIR" && node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import {waveReward,totalReward} from './wave-reward-v152.mjs';
const response=await worker.fetch(new Request('https://local.test/health'),{});
const h=await response.json();
console.log(JSON.stringify(h,null,2));
assert.equal(h.version,'v153');
assert.equal(h.dailyReward173,900);
assert.equal(h.questReward178,300);
assert.equal(h.startingBelde178,300);
assert.equal(h.rewardReceipt180,true);
assert.equal(h.autoGrades182,true);
assert.deepEqual(h.waveReward178,[3,54]);
assert.equal(totalReward(20),300);
assert.deepEqual([1,5,10,15,20].map(waveReward),[3,18,36,54,60]);
console.log('Local source checks passed.');
NODE
)

echo "Deploying clean Cloudflare Worker source..."
(cd "$WORKER_DIR" && npx --yes wrangler@4 deploy --config wrangler.toml)

echo
echo "Checking Worker health (allowing for deployment propagation)..."
health=''
for attempt in $(seq 1 12); do
  health="$(curl -fsS --max-time 10 -H 'Cache-Control: no-cache' "$WORKER_URL/health?check=$REV-$(date +%s)-$attempt" || true)"
  if printf '%s\n' "$health" | python3 -c 'import json,sys; h=json.load(sys.stdin); assert h.get("version")=="v153" and h.get("configured") is True and h.get("dailyReward173")==900 and h.get("quest173") is True and h.get("questReward178")==300 and h.get("startingBelde178")==300 and h.get("rewardReceipt180") is True and h.get("autoGrades182") is True and h.get("waveReward178")==[3,54]' 2>/dev/null; then
    break
  fi
  echo "Health check $attempt/12 has not reached the expected release."
  if [ "$attempt" -lt 12 ]; then sleep 3; fi
done
printf '%s\n' "$health" | python3 -c '
import json,sys
h=json.load(sys.stdin)
print(json.dumps(h,indent=2))
assert h.get("version")=="v153", "Unexpected Worker version"
assert h.get("configured") is True, "FIREBASE_SERVICE_ACCOUNT secret is missing"
assert h.get("dailyReward173")==900, "Daily reward endpoint is not deployed"
assert h.get("quest173") is True, "Expanded quest rewards are not deployed"
assert h.get("rewardReceipt180") is True, "Reward receipt fix is not deployed"
assert h.get("autoGrades182") is True, "First grade auto-equip is not deployed"
assert h.get("questReward178")==300 and h.get("startingBelde178")==300 and h.get("waveReward178")==[3,54], "Triple reward update is not deployed"
'

echo
echo "Checking browser preflight for $GAME_ORIGIN..."
headers="$(curl -sS -D - -o /dev/null --max-time 20 -X OPTIONS \
  -H "Origin: $GAME_ORIGIN" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: authorization,content-type" \
  "$WORKER_URL/wallet")"
printf '%s\n' "$headers" | tr -d '\r' | grep -Fqi "access-control-allow-origin: $GAME_ORIGIN" || {
  printf '%s\n' "$headers"
  echo "CORS preflight failed: Worker did not allow $GAME_ORIGIN." >&2
  exit 1
}
printf '%s\n' "$headers" | tr -d '\r' | grep -Fqi "access-control-allow-methods: POST, GET, OPTIONS" || {
  printf '%s\n' "$headers"
  echo "CORS preflight failed: POST is not allowed." >&2
  exit 1
}

echo
echo "SUCCESS: Worker v153 is deployed, configured, and allows $GAME_ORIGIN. Daily reward: 900 Belde at 12:00 AM Pacific Time."
echo "Game: https://belde.vercel.app"
