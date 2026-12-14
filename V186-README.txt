V186 — Game Records and Replay

- Records each new Solo and Co-op game under the player's account.
- Saves compact combat snapshots twice per second, plus an event timeline for wave starts, deployments, board actions, ability inspections, speed changes, and game outcomes.
- Admins can open Game Records by clicking a username in Accounts.
- Replay viewer interpolates actor positions between recorded frames and supports 1x, 2x, and 5x playback.
- Records are stored in Firebase at gameRecords/{uid}/{recordId}; rules restrict reads to the account owner and Belde admin.
- Tutorial includes a hold-an-enemy-portrait-to-inspect-its-ability step.
- Contact includes a dedicated Bug report path.
- Older games cannot be reconstructed; recording starts after V186 is deployed.
