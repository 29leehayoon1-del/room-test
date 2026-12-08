#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

WORKER_URL='https://summoning-arena-wallet.summoning-arena-belde.workers.dev'

command -v npx >/dev/null || { echo 'Node.js/npm is required.' >&2; exit 1; }
command -v curl >/dev/null || { echo 'curl is required.' >&2; exit 1; }
command -v python3 >/dev/null || { echo 'Python 3 is required.' >&2; exit 1; }
[ -f worker-v149/wrangler.toml ] && [ -f worker-v149/worker.mjs ] || { echo 'Worker source files are missing.' >&2; exit 1; }

echo 'Checking Cloudflare login...'
if ! (cd worker-v149 && npx --yes wrangler@4 whoami); then
  echo 'Cloudflare login is required. Run: cd worker-v149 && npx --yes wrangler@4 login' >&2
  exit 1
fi

echo 'Deploying the existing FREE Cloudflare Worker (no paid plan or add-ons)...'
(cd worker-v149 && npx --yes wrangler@4 deploy)

health_check() {
  curl -fsS --retry 3 --retry-delay 2 --max-time 20 "${WORKER_URL}/health?check=$(date +%s)"
}

echo 'Checking Worker health...'
if ! HEALTH="$(health_check)"; then
  echo 'Worker deployment did not answer its health endpoint.' >&2
  echo 'Check the workers.dev URL printed by Wrangler and confirm it matches free-wallet-v152.js.' >&2
  exit 1
fi

CONFIGURED="$(python3 -c 'import json,sys; print("yes" if json.loads(sys.argv[1]).get("configured") is True else "no")' "$HEALTH")"
if [ "$CONFIGURED" != 'yes' ]; then
  echo 'The Worker is online, but FIREBASE_SERVICE_ACCOUNT is not configured.'
  printf 'Enter the path to the Firebase service-account JSON key (keep it outside this repository):\n> '
  IFS= read -r KEY_INPUT
  KEY_FILE="$(python3 - "$KEY_INPUT" <<'PY'
import json,pathlib,shlex,sys
raw=sys.argv[1].strip()
p=pathlib.Path(raw).expanduser()
if not p.is_file():
    try:
        parts=shlex.split(raw)
        if len(parts)==1:p=pathlib.Path(parts[0]).expanduser()
    except ValueError: pass
p=p.resolve()
repo=pathlib.Path.cwd().resolve()
if not p.is_file() or p==repo or repo in p.parents:
    sys.exit('Key must be an existing JSON file outside the game repository.')
try: data=json.loads(p.read_text())
except Exception: sys.exit('The selected file is not valid JSON.')
if data.get('type')!='service_account' or data.get('project_id')!='room-test-98837' or not data.get('client_email') or not data.get('private_key'):
    sys.exit('The key must be a Firebase service-account JSON for project room-test-98837.')
print(p)
PY
)"
  echo 'Uploading the key directly to Cloudflare as an encrypted Worker secret (it is not added to Git).'
  (cd worker-v149 && npx --yes wrangler@4 secret put FIREBASE_SERVICE_ACCOUNT < "$KEY_FILE")
  HEALTH="$(health_check)"
fi

python3 - "$HEALTH" <<'PY'
import json,sys
h=json.loads(sys.argv[1])
required={'version':'v152','configured':True,'wave20':True,'starter171':True,'quest172':True,'packBatch172':True}
missing=[f'{k}={v!r} (received {h.get(k)!r})' for k,v in required.items() if h.get(k)!=v]
if missing:
    sys.exit('Worker health check failed: '+'; '.join(missing))
print('PASS: v152 Worker is online, configured, and serving the current wallet features.')
PY

echo
echo 'Worker repair complete. No Firebase Functions deployment or paid Cloudflare service was used.'
echo 'Reload https://belde.vercel.app with Cmd+Shift+R and retry the same pending opening.'
