# Belde Supabase migration (separate branch)

This branch prepares a replacement backend while leaving the current Firebase/Vercel production deployment untouched.

## Target architecture
- Supabase Auth: new username/password accounts. Existing Firebase accounts are not migrated.
- Supabase Postgres: profiles, wallet/inventory data, playtime, achievements, replay records, community posts and bug reports.
- Vercel serverless API: privileged account administration and protected game-data reads/writes.
- Supabase service-role key: Vercel environment variable only; never browser code or GitHub.
- First Belde account: designated admin during a one-time server-side bootstrap.
- Co-op: remove room creation, matchmaking, room subscriptions, shared-board state and co-op-specific controls. Preserve solo battle engine and gameplay visuals.

## New project setup needed
Create a Supabase project. Then provide the Project URL and publishable/anon key.

Do NOT paste the service-role key into chat or GitHub. Put it only in Vercel Project Settings > Environment Variables as SUPABASE_SERVICE_ROLE_KEY.

The Vercel environment will need:
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- BELDE_ADMIN_USERNAME=belde

In Supabase Auth settings, disable email confirmation for synthetic username login addresses, or configure a real email delivery provider before enabling confirmation.

## Schema
Apply schema.sql in the Supabase SQL Editor. It creates profiles, game_data (JSONB path store), admin_audit, app_config, and an atomic compare-and-swap RPC for transactions.

All tables deny direct browser access. A Vercel API must authenticate each Supabase access token and authorize every path before using the service role.

## Data migration
Accounts will be reset as requested. Firebase passwords cannot be exported or recovered. Do not delete Firebase data until the new backend is working and tested.

## Dependency inventory
The production client loads Firebase Auth and Realtime Database in index.html and accounts.html, then passes RTDB primitives into:
- battle-v160.js
- game-records-v186.js
- playtime-v183.js
- community-wall-v184.js
- contact-v152.js
- wallet-v153.js
- cards-v159.js
- quest-board-v173.js
- lobby-v158.js

The pack/reward backend is also Firebase-dependent: free-wallet-v152.js calls the existing Cloudflare Worker, and functions-v144/wallet-service-v148.mjs operates on Firebase Admin Realtime Database. Those operations must be ported to Vercel API + Postgres before removing the Worker.

## Current state
This branch contains the initial schema and migration plan only. It is NOT a completed backend migration and must NOT be deployed as the production site yet.
