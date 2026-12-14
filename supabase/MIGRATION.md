# Belde Supabase migration — integrated build

Project: belde-game
Project URL: https://yevbvoakyxvfyqctdnns.supabase.co
Region: West US (Oregon)

This branch moves the browser game wallet and account recovery onto Supabase while preserving the existing game modules and Firebase-exported player data. It is a test branch; do not replace the production deployment until the checklist below passes.

## 1. Supabase Auth settings

In Supabase Dashboard → Authentication → Sign In / Providers → Email:

1. Enable Email.
2. Turn OFF Confirm email. Belde usernames use synthetic addresses such as belde@belde.game; they do not receive mail.
3. Keep the normal username + password login. Passwords are never readable by the admin or stored in plaintext.

## 2. Apply the database schema

Run the complete supabase/schema.sql file in SQL Editor. It is safe to run again after the earlier stage-one schema: it uses CREATE OR REPLACE, IF NOT EXISTS, and replaces the version trigger.

The integrated schema adds:
- a global optimistic-lock version for atomic wallet operations;
- service-role-only wallet snapshot/commit RPCs;
- hashed, expiring, one-time password reset codes;
- a service-role-only reset-code consume RPC.

The browser still accesses game data through the permission-checked game_data_* RPCs. Do not expose the service-role key in browser code or commit it to GitHub.

## 3. Deploy the Supabase Edge Functions

Install the Supabase CLI, then run from the repository root:

```bash
supabase link --project-ref yevbvoakyxvfyqctdnns
supabase functions deploy wallet
supabase functions deploy admin-password-reset
```

The hosted Edge Functions use SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY from the Supabase function environment. If the service-role secret is not present in the function environment, set it with supabase secrets set SUPABASE_SERVICE_ROLE_KEY=... (never place the value in a source file).

The wallet function ports the existing v153 rules: regular/double pack purchases, idempotent pack openings, grade selection, Promise 1 serial handling, starter cards, daily rewards, tutorial/quest rewards, and solo wave rewards. free-wallet-v152.js now calls this function; it no longer calls the old Cloudflare Worker.

## 4. Create the accounts

Create the first Supabase account with username belde. The database trigger promotes the first belde account to administrator. Create the remaining player accounts with the same usernames used in Firebase.

Firebase passwords cannot be migrated. Each player must choose a new password. The Belde admin can issue a 12-character reset code from Accounts:
- valid for 15 minutes;
- single-use;
- limited to five incorrect attempts;
- only the SHA-256 hash is stored;
- the admin sees the code once, never the user's password.

Players choose their own new password using “Have an administrator reset code?” on the login screen.

## 5. Import existing Firebase game data

Export the Firebase Realtime Database JSON from the Firebase Console. Create all matching Supabase usernames first, including belde. Then run:

```bash
SUPABASE_URL="https://yevbvoakyxvfyqctdnns.supabase.co" SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" node scripts/import-firebase-export-to-supabase.mjs firebase-export.json
```

The importer maps old Firebase UIDs to new Supabase UIDs by username and imports wallets, cards, selected grades, progress, achievements, playtime, special access, game records/replays, arena reports, community-wall posts, Promise 1 serial ownership, and admin audit data. It can be run again safely after creating previously unmapped usernames.

Do not import active public/private rooms or old device-registration records. Firebase Auth passwords and UIDs are not reusable in Supabase; the import maps game data only. Keep the original Firebase project and export untouched until production verification is complete.

## 6. Full-screen battle replay

game-records-v187.js renders the replay as a battle-screen reconstruction: battlefield actors and health bars, wave/preparation state, base health, summon board, pocket, crystals, sell selection, unit upgrades, enemy alive/dead roster, speed, event timeline, and the teammate board for saved co-op records. Board actions, summons, merges, sales, upgrades, inspections, prep skips, speed/effects changes, wave transitions, and teammate board updates are recorded.

New replays sample the combat state every 300 ms (up to 7,200 frames). Existing v186 records remain readable. Replays show the recorded actions and state; they do not execute the original battle simulation or permit actions.

Co-op limitation: the stage-one Supabase migration intentionally disables live matchmaking/room database paths. The replay viewer can reconstruct co-op teammate data already present in saved records, but new co-op matches are not enabled by this branch. Room permissions and realtime sync must be migrated before live co-op can be turned back on.

## 7. Test before production

Use a Vercel preview deployment for this branch, not the production alias. Test with disposable accounts first:

- create belde as the first account and verify the Admin badge;
- create a normal player and confirm the profile appears in Accounts;
- issue a reset code, redeem it, verify it expires and cannot be reused;
- initialize wallet, buy regular and double packs, open packs, and verify retries do not double-charge;
- select grades and verify the first owned card is auto-equipped;
- claim tutorial, quest, daily, and solo wave rewards;
- inspect account playtime and the community wall;
- create a solo run and verify the replay shows battlefield, units, HP, board, upgrades, enemies, actions, and event seeking;
- import a Firebase export into test accounts and compare balances, cards, playtime, and records.

Do not delete Firebase, the old Cloudflare Worker, or the Firebase Functions until the full data comparison and preview tests pass. Do not create the production admin account or switch belde.vercel.app until the preview is verified.
