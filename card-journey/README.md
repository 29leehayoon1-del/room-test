# Card Journey — multiplayer-only foundation

This directory is intentionally blank in the browser. No gameplay, menu, artwork, audio, settings, login screen or lobby UI remains. The multiplayer service does not start until imported and called.

## Integration
```js
import { connectMultiplayer } from "./lobby.js";
const mp = connectMultiplayer();
const unsubscribe = mp.subscribe(state => console.log(state));
// Once state.authReady, state.user, state.connected and state.clockReady are ready:
// await mp.createRoom("private", "Crew");
// await mp.joinRoom("private", "ABCDEFGH");
// await mp.startRoom();
// await mp.leaveRoom();
// unsubscribe(); mp.disconnect();
```

Use the existing site's authenticated Firebase account and profile. Public room IDs are returned in state.publicRooms. Private codes use eight characters. Up to four players; only host starts with at least two. Room creation, joining, leaving and starting use Firebase transactions. Saved rooms resume on the same device. Waiting rooms expire after five minutes. This module uses the original V2 room paths and existing database-rules.json at the repository root, unchanged. No game-state sync has been designed yet.

The blank page does not import the module. Add the import to a future UI when requested. Serve via HTTPS or localhost, not file://. Live two-account testing is required to confirm deployed Firebase rules and connectivity. Pure room transition tests were run during this change. Other games and the main branch are untouched.
