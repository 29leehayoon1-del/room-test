# Belde — Supabase migration and replay preview

This is an isolated implementation branch. It does not change the live deployment or delete the Firebase project.

## Included

- Full battle replay with the original battlefield layout, unit/enemy sprites and HP bars, preparation timer, base health, summon board, crystals and water shards, sell panel, upgrades, enemy roster, teammate board for recorded co-op matches, and a timestamped action timeline.
- Replay frames record the board, teammate board, wave, preparation countdown, base HP, and battle combat state. Older recordings remain readable; details not present in an older recording are not fabricated.
- Supabase Edge Function wallet backend for starter grants, Belde balance, regular/double pack purchases and openings, card grade selection, serial repair, solo wave rewards, tutorial rewards, quests, and daily rewards.
- Idempotent purchase/open request IDs and a database compare-and-swap root lock to avoid double charges and duplicate card grants.
- One-time administrator-issued password recovery codes. Codes expire after 15 minutes, are stored hashed, allow at most five attempts, and can be redeemed only once. The player chooses a new password; administrators never see the original password.
- Browser-side writes to wallets, owned cards, and card grades are now blocked by the database access function. The wallet Edge Function is the only write path for those protected values.
- Co-op matchmaking remains disabled in this solo migration branch. Historical co-op replay records can still show the teammate board if it was recorded.

## 1. Update the Supabase database

Open Supabase → SQL Editor and run the entire current `supabase/schema.sql` from this branch. This is an update to the schema you installed earlier; it adds the wallet transaction functions and reset-code table and tightens wallet/card write permissions.

Do not create player accounts until this updated schema has completed successfully.

## 2. Deploy the Supabase Edge Functions

From the repository root, run:

```bash
supabase login
supabase link --project-ref yevbvoakyxvfyqctdnns
supabase functions deploy wallet
supabase functions deploy admin-password-reset
```

The functions use the Supabase project URL, anon key, and service-role key from the Edge Function environment. Keep the service-role key server-side; never put it in `index.html`, `supabase-client.js`, or any other browser file, and never paste it into chat.

The wallet function requires JWT verification. The password-recovery function verifies the administrator token itself because the player redemption step is intentionally available before login.

## 3. Deploy a Vercel Preview only

Deploy branch `supabase-complete-migration-replay` to a Vercel Preview URL. The root route now serves `index.html`, which includes the replay and account-recovery interfaces. Do not promote this branch to Production yet.

## 4. Create the administrator first

The database trigger grants administrator status only to the first account named `belde`. Create that account first, then sign in and confirm the admin badge and Accounts panel appear. Do not create ordinary player accounts before this step.

The admin reset-code action requires a recent admin sign-in (within 10 minutes). If the session is older, sign out and sign back in before issuing a code.

## 5. Preview validation

- Sign in as the `belde` administrator.
- Create one test player account.
- Issue a reset code from Accounts, copy it, and confirm the code is shown only to the administrator.
- Sign out, open the recovery-code form, enter the player's username and code, and choose a new password.
- Confirm the player can sign in with the new password and that the same reset code cannot be redeemed again.
- Test wallet initialization, a regular pack purchase, a double pack purchase, one pack opening, and card inventory.
- Test grade selection, tutorial completion, a quest claim, daily reward status/claim, and one solo wave reward.
- Confirm retrying the same purchase/open request does not double-charge or duplicate cards.
- Play a short battle, open Game Records from Accounts, and inspect battlefield motion, HP bars, preparation, summon/sell/upgrade panels, crystals, enemy roster, and timeline.
- Confirm the old Firebase project and live website are still unchanged.

Only switch the production domain after all checks pass.
