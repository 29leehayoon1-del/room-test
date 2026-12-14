# Belde Supabase migration — stage 1

Project: belde-game
Project URL: https://yevbvoakyxvfyqctdnns.supabase.co
Region: West US (Oregon)

The Supabase publishable key is configured in supabase-client.js. It is designed to be public; do not put a Supabase secret/service-role key in browser code.

## What has changed on this branch
- Added supabase-client.js: Supabase Auth adapter plus a Firebase-Realtime-Database-compatible data API for the existing game modules.
- Updated index.html and accounts.html to use Supabase Auth and the new username email domain @belde.game.
- Added a secure SQL compatibility layer in schema.sql for game_data reads, writes, updates and compare-and-swap transactions.
- Added a database trigger that creates a profile for each new Supabase Auth user. The first account named belde becomes the administrator.
- Hid the co-op entry point. The solo battle engine and game UI are retained.
- Firebase password reset and old Firebase-specific account code are not used by this branch.

## Required Supabase dashboard settings
1. Open Authentication > Sign In / Providers > Email.
2. Enable Email provider.
3. Turn OFF Confirm email. Belde uses synthetic username login addresses such as belde@belde.game; no email is delivered to those addresses.
4. Save changes.

## Apply the database schema
1. Open SQL Editor in the Supabase dashboard.
2. Open supabase/schema.sql in this GitHub branch.
3. Copy the entire file into a new SQL query and run it.
4. Confirm it completes without errors.

The schema creates profiles, game_data, admin_audit, app_config, an Auth trigger, and RPCs. Direct browser access to the tables is denied; authenticated game data is read/written through permission-checked RPCs.

## First account
- The FIRST account created in this new Supabase project must use username belde.
- It is automatically made admin by the database trigger if no admin exists.
- Do not create a different username first, or the first-admin bootstrap will need to be done manually in SQL.
- After the schema and Auth settings are ready, the user can create this account on the Belde website after the migration is fully completed and deployed.

## Important: not ready for production deployment yet
This is a staged migration. The browser authentication and generic game-data adapter are in place on the branch, but the pack/wallet/reward backend still calls the old Cloudflare Worker and Firebase Functions. That service must be ported to Supabase before switching the live site. Do NOT merge this branch or deploy it to production yet.

The old Firebase project is untouched. Do not delete it until all solo gameplay, account creation, pack purchases/openings, rewards, inventory, playtime, replays, community wall and bug reports have been tested on Supabase.

## Next implementation stage
- Port wallet purchase/open/reward/tutorial actions to Supabase-backed server APIs or database RPCs.
- Replace Firebase-token validation in the Cloudflare Worker or retire the Worker.
- Remove leftover co-op matchmaking UI and code paths.
- Test replay writes, admin account list, playtime, wall and contact reports.
- Deploy the Vercel site only after these tests pass.
