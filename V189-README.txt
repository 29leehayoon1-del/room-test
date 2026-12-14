V189 — Vercel-hosted admin temporary password reset (no Firebase Blaze required)

What this does
- Belde admin can issue a new temporary password for a player from Accounts.
- The temporary password is shown once to the admin and can be copied.
- The old password is replaced, not retrieved or stored.
- Existing player refresh tokens are revoked.
- On the player's next login, the game requires them to choose a new password before entering.
- Admin reset requires a fresh reauthentication and the signed-in UID must match /adminUid.
- Every reset and completion is recorded in /adminAudit.
- The API is hosted as a Vercel serverless function; it does not use Firebase Cloud Functions or Secret Manager.

Required Vercel environment variables (Production)
1. FIREBASE_SERVICE_ACCOUNT_JSON
   - In Firebase Console > Project settings > Service accounts, generate a Firebase Admin SDK private key.
   - Paste the complete downloaded JSON file as the value of this Vercel environment variable.
   - Treat it as a secret. Never commit it to GitHub or send it in chat.
2. FIREBASE_DATABASE_URL
   - https://room-test-98837-default-rtdb.firebaseio.com
3. FIREBASE_WEB_API_KEY
   - Copy the web API key from the firebaseConfig object in accounts.html. This is a public Firebase web API key, not the service-account private key.

Deployment
1. In Vercel, open the cardjourney project > Settings > Environment Variables.
2. Add all three variables for Production. Save.
3. In Terminal:
   cd ~/GameDev/room-test
   git pull origin main
   npm install
   npx firebase-tools deploy --only database --project room-test-98837
   npx vercel@latest --prod
4. No Firebase Functions deployment and no Blaze upgrade are required.

Admin workflow
1. Sign in as Belde admin and open Accounts.
2. Click Issue temporary password next to a player.
3. Re-enter the Belde admin password.
4. Copy the one-time temporary password and share it with that player privately.
5. The player logs in with the temporary password. The game immediately asks them to choose a new password that meets the existing four password requirements.

Notes
- This does not reveal a player's previous password. Firebase Authentication does not expose it.
- A player who has already logged in can be reset immediately; they do not need to be present.
- Do not disable the Firebase Authentication email/password provider.
- Do not delete accounts or change the synthetic username email mapping.
- The old Firebase Secret Manager vault functions were removed. Direct client access to teamPasswordVault remains denied.
