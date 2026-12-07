from pathlib import Path
import json
cfg=json.loads(Path('firebase.json').read_text()); db=cfg.get('database')
if not isinstance(db,dict) or not isinstance(db.get('rules'),str):raise SystemExit('Expected single database config; no changes made.')
p=Path(db['rules']); data=json.loads(p.read_text()); r=data['rules']
# Purchases and pack consumption are now server-only. Keep existing account-scoped reads.
r['wallets133']={'$uid':{'.read':"auth != null && (auth.uid === $uid || auth.uid === root.child('adminUid').val())",'.write':False}}
# Keep existing serial policies and exclude administrator from client claims.
serial=r.get('promise1Serials',{});guard="auth.uid !== root.child('adminUid').val()"
for i in range(1,11):
 rule=serial.get(str(i),{});old=rule.get('.write')
 if isinstance(old,str) and guard not in old:rule['.write']='('+old+') && '+guard
 elif old is True:raise SystemExit('Unexpected permissive serial policy; refusing to overwrite.')
p.write_text(json.dumps(data,indent=2)+'\n');print('Wallet writes now server-only; unrelated database rules preserved:',p)
