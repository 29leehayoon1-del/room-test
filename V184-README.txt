BELDE TOWER — V184

Community Wall:
- Add a persistent announcement wall directly below Grade odds & bonuses in Shop.
- Normal players unlock the wall after clearing Wave 20 and accumulating at least 60 minutes of account playtime.
- Belde admin can always publish, edit, and delete official announcements; unlocked players can read them.
- Announcements persist in Firebase Realtime Database.

Admin account list:
- Show each account's accumulated playtime inline next to its username.

Wave 20:
- Record the achievement only when the final wave is actually cleared while the base is still alive.

Firebase:
- database-rules.json adds the Wave 20 achievement and gates wall reads to Belde admin or qualified players.
- Publish the updated database rules before testing the new feature.
