V185 — Accounts panel layout

- Fixed the admin Accounts drawer squeezing usernames into a one-character-wide column.
- Each account now has a full-width information section, with the username and total playtime badge together.
- Registration date is displayed on its own line.
- Return/Swap and Copy UID are grouped separately from Promise 1 and Tideweaver access controls.
- The drawer is wider, responsive on smaller screens, scrollable, and keeps its heading visible while scrolling.
- Preserves the existing profile, playtime, admin-audit, and special-access database paths.
- No Firebase rules or database migration is required for this UI-only update.
