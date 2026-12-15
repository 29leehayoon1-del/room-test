# Belde Contact Center

This repository serves the private Contact / Report Center and the Roblox Summer utility download.

## Contact Center
- Username/password sign-in and account creation.
- Bug reports and general feedback.
- Image and video attachments on reports and private replies.
- Resumable Firebase Storage uploads; up to 8 attachments per message, 1 GB per file.
- Private report conversations between each user and Belde.
- Admin report search, Open/Resolved filters, replies, resolve, and reopen.

## Roblox Summer utility
- `roblox_summer.py` is downloadable beneath the Report Center.
- Each download click is recorded as a download request and shown to Belde.
- The desktop program signs in with the user's Contact Center account before it starts.
- While the program is running, it writes a heartbeat every 15 seconds and records the elapsed active session time.
- Belde's admin dashboard shows account profiles, per-user download requests, total download requests, and per-user Roblox Summer runtime.
- Passwords are sent directly to Firebase Authentication over HTTPS. The desktop program does not save them or write them to the database.

## Admin dashboard
The Admin dashboard is visible only to the account whose UID is stored at `adminUid` in Realtime Database. It displays Contact Center profile records, not passwords. Accounts that have never completed their first Contact Center sign-in may not yet have a profile record.

## Firebase setup and deployment
1. Enable Email/Password under Firebase Authentication.
2. In Authentication > Settings > Password policy, choose no additional composition requirements. Firebase email/password accounts still require at least 6 characters.
3. Enable Firebase Storage and make sure the configured default bucket exists. Storage/bandwidth billing requirements depend on the Firebase project and plan.
4. Publish the database and Storage rules from this repository:

```bash
firebase deploy --only database,storage --project room-test-98837
```

The Storage rules allow only the report owner and the Belde administrator to read report media. Each uploaded object is limited to 1 GB and image/video MIME types.

## Website
Deploy the repository root to Vercel. The entry point is `index.html`. If Vercel is connected to the `main` branch, the GitHub commit triggers a deployment.
