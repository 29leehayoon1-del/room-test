#!/bin/bash
set -euo pipefail
cd "$HOME/GameDev/room-test"
# The update must already be extracted here; stage only package files.
test -f accounts-v96.html && test -f V96-files.txt
# Archive obsolete numbered entry pages and the specific modules superseded by v96.
# Do not touch any assets, Firebase files, untracked personal files or shared dependencies.
backup="$HOME/.Trash/Summoning-Arena-v96-backup-$(date +%Y%m%d-%H%M%S)-$$"
mkdir -p "$backup/repo" "$backup/downloads"
for f in accounts-v[0-9]*.html; do
  [ -f "$f" ] || continue
  [ "$f" != accounts-v96.html ] || continue
  if git ls-files --error-unmatch -- "$f" >/dev/null 2>&1; then
    mv -- "$f" "$backup/repo/"
    git add -u -- "$f"
  fi
done
for f in ai-worker-v95.js ai-model-v95.js bot-intent-v95.js bot-v95.js battle-v95.js summon-board-v95.js board-gesture-v90.js combat-v91.js promise-v90.js ability-v90.js test-v95.mjs V95-files.txt V95-README.txt; do
  if [ -f "$f" ] && git ls-files --error-unmatch -- "$f" >/dev/null 2>&1; then
    mv -- "$f" "$backup/repo/"
    git add -u -- "$f"
  fi
done
# All files required by the current entry point are listed, including old shared dependencies.
git add --pathspec-from-file=V96-files.txt
if ! git diff --cached --quiet; then git commit -m 'v0.96 grounded AI chat and cross-board abilities'; fi
git push origin main
# Only archive old Summoning Arena ZIPs after the push succeeds. Keep the v96 installer.
for f in "$HOME"/Downloads/summoning-arena-v*.zip; do
  [ -f "$f" ] || continue
  case "${f##*/}" in summoning-arena-v96*.zip) continue;; esac
  mv -- "$f" "$backup/downloads/"
done
printf '\nInstalled v0.96. Recoverable old files: %s\n' "$backup"
