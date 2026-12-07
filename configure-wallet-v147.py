from pathlib import Path
import json
cfg=json.loads(Path('firebase.json').read_text()); db=cfg.get('database')
if not isinstance(db,dict) or not isinstance(db.get('rules'),str):raise SystemExit('Expected single database config; no changes made.')
p=Path(db['rules']); data=json.loads(p.read_text()); r=data['rules']
# Preserve existing policy. Only add a zero-cost purchase branch for the verified admin UID.
w=r['wallets133']['$uid']; v=w['.validate']; extra="(data.exists() && auth != null && auth.uid === $uid && auth.uid === root.child('adminUid').val() && newData.hasChildren(['belde','packs']) && newData.child('belde').val() === data.child('belde').val() && (newData.child('packs').val() === data.child('packs').val() + 1 || newData.child('packs').val() === data.child('packs').val() + 10))"
if 'auth.uid === root.child(\'adminUid\').val()' not in v:w['.validate']='('+v+') || '+extra
serial=r['promise1Serials']; guard="auth.uid !== root.child('adminUid').val()"
for n in range(1,11):
 rule=serial[str(n)]; old=rule['.write'];
 if isinstance(old,str) and guard not in old:rule['.write']='('+old+') && '+guard
 elif old is True:raise SystemExit('Unexpected permissive serial policy; refusing to overwrite.')
p.write_text(json.dumps(data,indent=2)+'\n');print('Merged admin-only zero-cost pack purchases and serial exclusion:',p)
