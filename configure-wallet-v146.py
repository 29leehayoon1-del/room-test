#!/usr/bin/env python3
from pathlib import Path
import json
cfg=json.loads(Path('firebase.json').read_text()); db=cfg.get('database');
if not isinstance(db,dict) or not isinstance(db.get('rules'),str):raise SystemExit('Expected the existing single database configuration. No files modified.')
p=Path(db['rules']); rules=json.loads(p.read_text()); r=rules['rules']
r['wallets133']={'$uid': {'.read': "auth != null && (auth.uid === $uid || auth.uid === root.child('adminUid').val()) && root.child('profiles').child($uid).exists()", '.write': "auth != null && auth.uid === $uid && root.child('profiles').child($uid).exists() && newData.exists()", '.validate': "newData.hasChildren(['belde','packs']) && ((!data.exists() && newData.child('belde').val() === 100 && newData.child('packs').val() === 0) || (data.exists() && ((newData.child('belde').val() === data.child('belde').val() - 10 && newData.child('packs').val() === data.child('packs').val() + 1) || (newData.child('belde').val() === data.child('belde').val() - 100 && newData.child('packs').val() === data.child('packs').val() + 10))))", 'belde': {'.validate': 'newData.isNumber() && newData.val() >= 0 && newData.val() % 1 === 0'}, 'packs': {'.validate': 'newData.isNumber() && newData.val() >= 0 && newData.val() % 1 === 0'}, '$other': {'.validate': False}}}
r['wallets133']['$uid']['.read']="auth != null && (auth.uid === $uid || auth.uid === root.child('adminUid').val())"
p.write_text(json.dumps(rules,indent=2)+'\n');print('Wallet rules merged:',p)
