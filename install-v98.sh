#!/bin/bash
set -euo pipefail
cd "$HOME/GameDev/room-test"
# The update must already be extracted here; stage only package files.
test -f accounts-v98.html && test -f V98-files.txt
# Archive obsolete numbered entry pages and the specific modules superseded by v98.
# Do not touch any assets, Firebase files, untracked personal files or shared dependencies.
backup="$HOME/.Trash/Summoning-Arena-v98-backup-$(date +%Y%m%d-%H%M%S)-$$"
mkdir -p "$backup/repo" "$backup/downloads"
for f in accounts-v[0-9]*.html; do
  [ -f "$f" ] || continue
  [ "$f" != accounts-v98.html ] || continue
  if git ls-files --error-unmatch -- "$f" >/dev/null 2>&1; then
    mv -- "$f" "$backup/repo/"
    git add -u -- "$f"
  fi
done
for f in ai-worker-v97.js ai-model-v97.js bot-intent-v97.js bot-v97.js battle-v97.js summon-board-v97.js board-gesture-v97.js combat-v97.js promise-v97.js ability-v97.js test-v97.mjs V97-files.txt V97-README.txt install-v97.sh; do
  if [ -f "$f" ] && git ls-files --error-unmatch -- "$f" >/dev/null 2>&1; then
    mv -- "$f" "$backup/repo/"
    git add -u -- "$f"
  fi
done
# All files required by the current entry point are listed, including old shared dependencies.
git add --pathspec-from-file=V98-files.txt
if ! git diff --cached --quiet; then git commit -m 'v0.98 assignment consent, markers, spacing and bot chat'; fi
git push origin main
# Only archive old Summoning Arena ZIPs after the push succeeds. Keep the v98 installer.
for f in "$HOME"/Downloads/summoning-arena-v*.zip; do
  [ -f "$f" ] || continue
  case "${f##*/}" in summoning-arena-v98*.zip) continue;; esac
  mv -- "$f" "$backup/downloads/"
done
printf '\nInstalled v0.98. Recoverable old files: %s\n' "$backup"
