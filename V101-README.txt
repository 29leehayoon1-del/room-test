Summoning Arena v1.01 — Promise 1 serials and adaptive device layouts
Based on v100; no gameplay balance or combat changes.
Installation: unzip the update into a temporary directory and run install-v101.sh.
The installer saves overwritten files and archives known superseded files and update ZIPs to Trash. It preserves shared assets and Firebase settings.
IMPORTANT: Before serials work, copy the CURRENT Firebase Realtime Database rules in the Firebase Rules editor (Cmd+A, Cmd+C). Then run:
python3 ~/GameDev/room-test/merge-firebase-v101.py
The script reads the clipboard, preserves existing rules, adds promise1Serials and missing Contact rules, and copies the complete replacement back to the clipboard. Return to Firebase Rules, Cmd+A, Cmd+V, Publish. Never paste JSON into Terminal. A full replacement and backup are saved in Downloads.
Serials: first eligible non-admin logins get unique numbers 1/10 to 10/10; immutable account allocations. Belde's actual admin UID is exempt. No effect on access or game stats. More than ten eligible accounts remain eligible but unnumbered. No serial assignments are made while the admin is viewing a different account.
Device selection: Computer, Phone, Tablet; stored in browser, independent of account identity. Display button changes preference. Light effects on phone or lower-capability devices. Desktop and landscape tablet use side-by-side battle UI when screen width permits. Small screens scroll vertically to retain controls.
Testing: v100 gameplay regression passed, mocked concurrent serial allocation passed, rules merge preservation passed, JS syntax and CSS parse passed. Browser navigation was blocked in test environment; live visual and Firebase rules enforcement remain unverified.
