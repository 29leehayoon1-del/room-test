Summoning Arena v1.44 — Cards and Grades
Requires installed v1.43.

Three cards per pack. Each card independently rolls a grade family; the family split is 50% minus, 35% neutral, 15% plus (Z has no suffix). Double grade chance 1%, independently rolled second grade; the multiplier is primary + secondary / 1.1. Grade boosts HP and damage (including abilities based on damage); does not alter cooldowns, buff percentages or recruitment odds. Best owned card by effective multiplier applies automatically. Existing ungraded units are unchanged (100%). Normal packs contain the seven ordinary roster units, uniformly selected; recruit-only enemies and special ascensions remain earned through gameplay. Promise 1 has a 0.01% per pack chance, with one per account and the existing 10-copy serial registry; when unavailable, the normal card remains. All cards are retained.

The opener uses a Firebase callable Cloud Function for trusted randomness and atomic debit/collection/serial assignment. Deploy it once before using pack opening. Existing wallet purchase rules and progress are unchanged. Function deployment requires Firebase CLI authorization and a Blaze billing plan; cloud costs may apply. The root transaction is appropriate for a small test game but should be migrated to a narrower authoritative inventory store at larger scale.

After installing:
  cd ~/GameDev/room-test
  (cd functions-v144 && npm install)
  firebase deploy --only functions:cards144,database

Both co-op players should use v1.44. Old versions do not apply grade bonuses. New cloud function and actual account access require live verification after deployment.
