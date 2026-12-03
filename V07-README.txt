SUMMONING ARENA 0.7

Deploy database rules before publishing the game files. Existing account, admin, progress and room-test rules are retained. New matchesV1 rules grant registered accounts read access to matchmaking data and restrict room creation, joining, and votes to valid users.

Solo and co-op use the same 3 goblins and 500 HP crystal. This version uses deterministic client-side combat based on synchronized start and vote timestamps. It is a prototype, not an anti-cheat authoritative server. No player placement, rewards, or wave 2 yet. Leaving a run returns to the lobby; existing account progress is preserved, but active matches do not resume. Matchmaking and rule deployment need live Firebase testing.
