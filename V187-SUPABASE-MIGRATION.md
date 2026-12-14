# Belde V187 — Supabase migration and full battle replay

This branch remains separate from the live deployment. Do not merge it to `main` or promote it to Production until the preview checklist below passes.

## What changed

- Game Records now renders a reconstructed battle screen: animated battlefield actors and HP bars, wave/preparation/base status, the 15-slot summon board, crystal count, upgrades, enemy roster, selected-unit details, sale history, Belde rewards, pack counts, and the event timeline.
- Battle snapshots now include the wallet HUD and teammate board when a co-op recording contains one. Existing V186 recordings remain readable; panels that were not captured by an older recording are labelled as unavailable rather than invented.
- Wallet, pack purchase/opening, grade selection, starter grants, tutorial/quest claims, daily rewards, and solo wave rewards now call the same-origin Vercel endpoint at `/api/wallet`.
- The Vercel endpoint verifies the Supabase access token and uses the server-only Supabase service-role key. The key is never included in browser code.
- Browser clients can read their own wallet/card records but cannot directly change balances, card ownership, or grades. Those writes are performed by the service-role transaction function.
- The Vercel root now serves the replay-enabled `index.html`. `accounts.html` is kept aligned with it.
- Co-op matchmaking remains intentionally disabled in this migration branch, consistent with the solo-only database rules.

## Required Vercel environment variable

In Vercel → Project → Settings → Environment Variables, add:

- `SUPABASE_SERVICE_ROLE_KEY` — the **secret service_role key** from the Supabase project API settings. Do not use the publishable key here, do not put this value in any browser file, and do not send it in chat.
- `SUPABASE_URL` is optional because this branch contains the existing project URL as a server-side default. Set it explicitly if the Supabase project URL changes.

For the first test, add the secret to **Preview** only. Keep Production untouched.

## Database update

The earlier SQL setup predates the Vercel wallet API. Before testing this branch, run the entire current `supabase/schema.sql` in the Supabase SQL Editor. It adds the service-role atomic transaction function and tightens browser write permissions for wallets, cards, and card grades. The script is designed to be re-run against the existing schema.

## Preview test checklist

1. Deploy this branch to a Vercel Preview URL only.
2. Confirm login and saved profile loading.
3. Confirm wallet balance and pack counts load.
4. Test a small regular pack purchase, then a double pack purchase.
5. Open one pack and confirm the card receipt and card inventory update.
6. Test grade selection, tutorial completion, a quest claim, and daily reward status.
7. Complete a solo wave and confirm the Belde reward is credited once.
8. Play a short game and open Admin → player → Game Records. Check battlefield motion, summon/sell/upgrade actions, currency, HP, enemy roster, and timeline.
9. Confirm a failed/retried purchase does not double-charge or duplicate cards.

Do not create replacement player accounts or switch the production domain until these checks pass.

## Password recovery security

Readable original passwords are not available from Supabase Auth and must never be exposed to an administrator. The admin-issued recovery-code interface is not included in this V187 change. Use an approved Supabase Auth recovery flow for account recovery; do not store plaintext passwords or publish a service-role key.
