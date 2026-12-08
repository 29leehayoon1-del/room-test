#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
command -v firebase >/dev/null || { echo 'Firebase CLI is required.' >&2; exit 1; }
command -v npx >/dev/null || { echo 'Node.js/npm is required.' >&2; exit 1; }
command -v python3 >/dev/null || { echo 'Python 3 is required.' >&2; exit 1; }
[ "$(git branch --show-current)" = main ] && git diff --quiet && git diff --cached --quiet || { echo 'Use a clean main branch.' >&2; exit 1; }
[ -f worker-v149/worker.mjs ] || { echo 'Install v1.49 first.' >&2; exit 1; }
echo 'Use Cloudflare Workers FREE and Firebase Spark. Do not enable a paid plan.'
echo 'Sign in to your free Cloudflare account in the browser.'
(cd worker-v149 && npx --yes wrangler@4 login)
printf '\nEnter the path of the Firebase service account JSON key (outside the Git repository).\nYou can drag the downloaded file into Terminal or enter its full path.\n> '
IFS= read -r keyfile
keyfile=$(python3 - "$keyfile" <<'PY'
import sys,shlex,json,pathlib
s=sys.argv[1].strip(); p=pathlib.Path(s).expanduser()
if not p.is_file():
 try:
  parts=shlex.split(s)
  if len(parts)==1:p=pathlib.Path(parts[0]).expanduser()
 except ValueError:pass
p=p.resolve(); repo=pathlib.Path.cwd().resolve()
if not p.is_file() or p==repo or repo in p.parents:sys.exit('Key must be an existing file outside the game repository.')
a=json.loads(p.read_text())
if a.get('type')!='service_account' or a.get('project_id')!='room-test-98837' or not a.get('private_key') or not a.get('client_email'):sys.exit('Invalid or wrong-project service account JSON.')
print(p)
PY
)
# Secret is streamed directly to Cloudflare; never copied into the game repository.
(cd worker-v149 && npx --yes wrangler@4 deploy && npx --yes wrangler@4 secret put FIREBASE_SERVICE_ACCOUNT < "$keyfile")
printf '\nPaste the HTTPS workers.dev URL printed by Wrangler (no /wallet): '
IFS= read -r workerurl
python3 - "$workerurl" <<'PY'
import sys,re,json,urllib.request,pathlib
u=sys.argv[1].strip().rstrip('/')
if not re.fullmatch(r'(?:https://summoning-arena-belde\.workers\.dev|https://summoning-arena-wallet\.[a-zA-Z0-9-]+\.workers\.dev)',u):sys.exit('Expected the HTTPS workers.dev URL from the deployment.')
with urllib.request.urlopen(u+'/health',timeout=15) as r: h=json.load(r)
if h.get('version')!='v149' or h.get('configured') is not True:sys.exit('Worker health check failed; verify the secret and retry.')
pathlib.Path('free-wallet-config-v149.js').write_text('// Public Worker URL only.\nexport const WALLET_URL='+json.dumps(u)+';\n')
print('Worker health check passed.')
PY
# Database rules only: never invoke Firebase Functions deployment.
# Roll back the uncommitted endpoint if rules deployment fails, so the script can be retried.
if ! firebase deploy --only database --project room-test-98837; then git restore -- free-wallet-config-v149.js; echo 'Database deployment failed; check Firebase CLI output.' >&2; exit 1; fi
git add -- free-wallet-config-v149.js
if ! git diff --cached --quiet; then git commit -m 'Configure v1.49 free wallet endpoint'; fi
git push origin main
printf '\nFree backend configured. Reload https://29leehayoon1-del.github.io/room-test/accounts-v149.html after GitHub Pages updates.\n'
