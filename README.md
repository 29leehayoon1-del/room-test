# Belde Contact Center

This repository now serves only the private Contact / Report Center.

## Kept
- Existing username/password sign-in and account creation.
- Bug reports and general feedback.
- Device selection and report descriptions.
- Private report conversations between each user and Belde.
- Admin report search, Open/Resolved filters, replies, resolve, and reopen.

## Removed from the active branch
All game pages, gameplay modules, game assets, game APIs, matchmaking, shops, wallets, and game-record features have been removed from the current `main` tree. Earlier source remains in Git history.

## Firebase
The existing Firebase Authentication users, profile records, device registrations, and `arenaReports` data are not deleted. The included `database-rules.json` retains only the Contact Center permissions and denies access to game-specific database paths.

To publish the Contact-only database rules from a local clone:

```bash
firebase deploy --only database --project room-test-98837
```

Publishing these rules disables access to game database features but does not erase their stored data.

## Website
The site is a static page. Deploy the repository root to Vercel or GitHub Pages. The entry point is `index.html`.
