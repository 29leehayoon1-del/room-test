V188 — Team Game Password Vault

Purpose
- Add an admin-only way to view a team member's Belde game password.
- Password copies are encrypted server-side with AES-256-GCM. The encryption key is a Firebase Secret and must never be committed to GitHub or placed in browser code.
- Only the UID stored at /adminUid can call the reveal function.
- Each reveal requires fresh Firebase reauthentication (the Belde admin must re-enter their own password; the server accepts a token authenticated within the last five minutes).
- Each reveal writes an audit event to /adminAudit.
- Direct client reads and writes to /teamPasswordVault are explicitly denied.
- The save function verifies the submitted password against Firebase Authentication before encrypting it.

Important limitations
- Firebase Authentication does not expose existing passwords. The vault can capture a player's password only when that player successfully signs in after V188 is deployed.
- Players who are already signed in must log out and sign in again once.
- Do not use personal or reused passwords for Belde. Team members should use unique game-only passwords.
- The existing admin account uses the synthetic email belde@room-test.example, so this build uses admin password reauthentication rather than email OTP. A real deliverable admin email and mail provider are needed to add email verification.

Deployment
1. In Terminal, from the repository:
   cd ~/GameDev/room-test
   git pull origin main
2. Generate a 32-byte vault key:
   openssl rand -base64 32
3. Set the Firebase secret (paste the generated value when prompted):
   npx firebase-tools functions:secrets:set TEAM_PASSWORD_VAULT_KEY --project room-test-98837
4. Deploy database rules and the cards144 Cloud Functions codebase:
   npx firebase-tools deploy --only database,functions:cards144 --project room-test-98837
5. Deploy the website:
   npx vercel@latest --prod

Never regenerate TEAM_PASSWORD_VAULT_KEY after passwords have been saved, or previously stored records cannot be decrypted. Keep the key in a secure password manager.

Admin use
- Open Accounts as Belde admin.
- Click Reveal game password beside a player.
- Re-enter the Belde admin password.
- The password is displayed with a Copy button. Click Hide password when finished.
- If the player has not logged in since deployment, ask them to log out and back in once.

Files
- functions-v144/index.mjs: encrypted vault save/reveal callable functions.
- accounts.html: deployed root page (vercel.json rewrites / to this file).
- index.html: matching account vault integration in the secondary entry page.
- database-rules.json: client access to teamPasswordVault denied.
