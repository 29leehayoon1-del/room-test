#!/bin/bash
set -euo pipefail
cd "$HOME/GameDev/room-test"
# The update must already be extracted here; stage only package files.
test -f accounts-v97.html && test -f V97-files.txt
# Archive obsolete numbered entry pages and the specific modules superseded by v97.
# Do not touch any assets, Firebase files, untracked personal files or shared dependencies.
backup="$HOME/.Trash/Summoning-Arena-v97-backup-$(date +%Y%m%d-%H%M%S)-$$"
mkdir -p "$backup/repo" "$backup/downloads"
for f in accounts-v[0-9]*.html; do
  [ -f "$f" ] || continue
  [ "$f" != accounts-v97.html ] || continue
  if git ls-files --error-unmatch -- "$f" >/dev/null 2>&1; then
    mv -- "$f" "$backup/repo/"
    git add -u -- "$f"
  fi
done
for f in ai-worker-v96.js ai-model-v96.js bot-intent-v96.js bot-v96.js battle-v96.js summon-board-v96.js board-gesture-v96.js combat-v96.js promise-v96.js ability-v96.js test-v96.mjs V96-files.txt V96-README.txt install-v96.sh ai-worker-v95.js ai-model-v95.js bot-intent-v95.js bot-v95.js battle-v95.js summon-board-v95.js board-gesture-v90.js combat-v91.js promise-v90.js ability-v90.js test-v95.mjs V95-files.txt V95-README.txt; do
  if [ -f "$f" ] && git ls-files --error-unmatch -- "$f" >/dev/null 2>&1; then
    mv -- "$f" "$backup/repo/"
    git add -u -- "$f"
  fi
done
# All files required by the current entry point are listed, including old shared dependencies.
git add --pathspec-from-file=V97-files.txt
if ! git diff --cached --quiet; then git commit -m 'v0.97 grounded AI chat and cross-board abilities'; fi
git push origin main
# Only archive old Summoning Arena ZIPs after the push succeeds. Keep the v97 installer.
for f in "$HOME"/Downloads/summoning-arena-v*.zip; do
  [ -f "$f" ] || continue
  case "${f##*/}" in summoning-arena-v97*.zip) continue;; esac
  mv -- "$f" "$backup/downloads/"
done
printf '\nInstalled v0.97. Recoverable old files: %s\n' "$backup"
