#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
project=room-test-98837
command -v firebase >/dev/null || { echo 'Firebase CLI not found. Install with npm install -g firebase-tools and log in.' >&2; exit 1; }
command -v npm >/dev/null || { echo 'npm not found. Install Node.js first.' >&2; exit 1; }
trap 'echo "Firebase deployment did not finish. Check the error above; do not assume v1.48 is live." >&2' ERR
(cd functions-v144 && npm install --no-audit --no-fund)
firebase deploy --only functions:cards144 --project "$project"
firebase deploy --only database --project "$project"
firebase functions:list --project "$project"
printf '\nDeployment completed. Confirm arenaWallet148 is listed in us-central1, then reload accounts-v148.html.\n'
printf 'If the wallet still fails: firebase functions:log --only arenaWallet148 --project %s\n' "$project"
