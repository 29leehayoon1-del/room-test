#!/usr/bin/env python3
"""Add the cards codebase and minimal read rules without replacing existing rules."""
from pathlib import Path
import json
cfgpath=Path('firebase.json');cfg=json.loads(cfgpath.read_text()) if cfgpath.exists() else {'database':{'rules':'database-rules.json'}}
database=cfg.get('database');
if not isinstance(database,dict) or not isinstance(database.get('rules'),str):raise SystemExit('Expected one Firebase database rules file. Configure cards manually; existing config unchanged.')
rpath=Path(database['rules']);rules=json.loads(rpath.read_text());r=rules['rules']
# Restore the wallet rules used by the authenticated purchase transaction.
r['wallets133']={'$uid': {'.read': "auth != null && (auth.uid === $uid || auth.uid === root.child('adminUid').val()) && root.child('profiles').child($uid).exists()", '.write': "auth != null && auth.uid === $uid && root.child('profiles').child($uid).exists() && newData.exists()", '.validate': "newData.hasChildren(['belde','packs']) && ((!data.exists() && newData.child('belde').val() === 100 && newData.child('packs').val() === 0) || (data.exists() && ((newData.child('belde').val() === data.child('belde').val() - 10 && newData.child('packs').val() === data.child('packs').val() + 1) || (newData.child('belde').val() === data.child('belde').val() - 100 && newData.child('packs').val() === data.child('packs').val() + 10))))", 'belde': {'.validate': 'newData.isNumber() && newData.val() >= 0 && newData.val() % 1 === 0'}, 'packs': {'.validate': 'newData.isNumber() && newData.val() >= 0 && newData.val() % 1 === 0'}, '$other': {'.validate': False}}}
# Existing balances are not modified; card opening remains server controlled.
r['cards144']={'$uid':{'.read':"auth != null && (auth.uid === $uid || auth.uid === root.child('adminUid').val())",'.write':False}}
r['cardGrades144']={'$uid':{'.read':'auth != null','.write':False}}
# Only fill missing legacy rules; don't replace a deployed custom policy.
r.setdefault('specialAccess',{'$uid':{'.read':'auth != null','.write':"auth != null && auth.uid === root.child('adminUid').val()",'.validate':"newData.hasChildren() || !newData.exists()",'promise':{'.validate':'newData.isBoolean()'},'spirit':{'.validate':'newData.isBoolean()'},'$other':{'.validate':False}}})
# The trusted opening function writes serials as admin. Previously granted players may still claim their original serial via the existing client.
serial={'.read':'auth != null'}
for n in range(1,11):serial[str(n)]={'.write':"auth != null && !data.exists() && newData.val() === auth.uid && root.child('specialAccess').child(auth.uid).child('promise').val() === true",'.validate':'newData.isString()'}
r.setdefault('promise1Serials',serial)
func=cfg.get('functions',[]);func=[func] if isinstance(func,dict) else func
if not isinstance(func,list):raise SystemExit('Unsupported functions configuration.')
func=[x for x in func if x.get('codebase')!='cards144'];func.append({'source':'functions-v144','codebase':'cards144','ignore':['node_modules','.git','firebase-debug.log','firebase-debug.*.log']});cfg['functions']=func
cfgpath.write_text(json.dumps(cfg,indent=2)+'\n');rpath.write_text(json.dumps(rules,indent=2)+'\n');print('Configured cards144 codebase and merged rules:',rpath)
