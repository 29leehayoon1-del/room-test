#!/usr/bin/env python3
"""Merge v101 serial rules (and missing Contact rules) into existing rules; never publishes."""
import json, subprocess, sys
from pathlib import Path
from datetime import datetime
SERIAL = json.loads(r'''{"promise1Serials": {".read": "(auth != null && auth.uid !== root.child('adminUid').val() && root.child('profiles').child(auth.uid).exists() && root.child('specialAccess').child(auth.uid).child('promise').val() === true) || (auth != null && auth.uid === root.child('adminUid').val())", "$slot": {".write": "(auth != null && auth.uid !== root.child('adminUid').val() && root.child('profiles').child(auth.uid).exists() && root.child('specialAccess').child(auth.uid).child('promise').val() === true) && ($slot.matches(/^[1-9]$/) || $slot === '10') && !data.exists() && newData.val() === auth.uid && ($slot === '1' || newData.parent().child('1').val() !== auth.uid) && ($slot === '2' || newData.parent().child('2').val() !== auth.uid) && ($slot === '3' || newData.parent().child('3').val() !== auth.uid) && ($slot === '4' || newData.parent().child('4').val() !== auth.uid) && ($slot === '5' || newData.parent().child('5').val() !== auth.uid) && ($slot === '6' || newData.parent().child('6').val() !== auth.uid) && ($slot === '7' || newData.parent().child('7').val() !== auth.uid) && ($slot === '8' || newData.parent().child('8').val() !== auth.uid) && ($slot === '9' || newData.parent().child('9').val() !== auth.uid) && ($slot === '10' || newData.parent().child('10').val() !== auth.uid)", ".validate": "newData.isString() && ($slot.matches(/^[1-9]$/) || $slot === '10') && ($slot === '1' || newData.parent().child('1').val() !== auth.uid) && ($slot === '2' || newData.parent().child('2').val() !== auth.uid) && ($slot === '3' || newData.parent().child('3').val() !== auth.uid) && ($slot === '4' || newData.parent().child('4').val() !== auth.uid) && ($slot === '5' || newData.parent().child('5').val() !== auth.uid) && ($slot === '6' || newData.parent().child('6').val() !== auth.uid) && ($slot === '7' || newData.parent().child('7').val() !== auth.uid) && ($slot === '8' || newData.parent().child('8').val() !== auth.uid) && ($slot === '9' || newData.parent().child('9').val() !== auth.uid) && ($slot === '10' || newData.parent().child('10').val() !== auth.uid)"}}}''')
CONTACT = json.loads(r'''{"arenaReports": {".read": "auth != null && auth.uid === root.child('adminUid').val()", "$uid": {".read": "((auth != null && auth.uid === $uid && root.child('profiles').child($uid).exists()) || (auth != null && auth.uid === root.child('adminUid').val()))", "$report": {".validate": "newData.hasChildren(['details','status'])", "details": {".write": "(auth != null && auth.uid === $uid && root.child('profiles').child($uid).exists()) && !data.exists() && newData.exists()", ".validate": "newData.hasChildren(['title','body','device','username','createdAt'])", "title": {".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 120"}, "body": {".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 4000"}, "device": {".validate": "newData.val() === 'Computer' || newData.val() === 'Phone' || newData.val() === 'Tablet' || newData.val() === 'Other'"}, "username": {".validate": "newData.val() === root.child('profiles').child($uid).child('username').val()"}, "createdAt": {".validate": "newData.isNumber() && newData.val() <= now && newData.val() >= now - 60000"}, "$other": {".validate": false}}, "status": {".write": "newData.exists() && ((auth != null && auth.uid === $uid && root.child('profiles').child($uid).exists()) && !data.exists() && newData.val() === 'Open' || (auth != null && auth.uid === root.child('adminUid').val()) && data.exists())", ".validate": "newData.val() === 'Open' || newData.val() === 'Resolved'"}, "messages": {"$message": {".write": "((auth != null && auth.uid === $uid && root.child('profiles').child($uid).exists()) || (auth != null && auth.uid === root.child('adminUid').val())) && !data.exists() && newData.exists() && root.child('arenaReports').child($uid).child($report).child('details').exists()", ".validate": "newData.hasChildren(['author','text','createdAt'])", "author": {".validate": "newData.val() === auth.uid"}, "text": {".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 2000"}, "createdAt": {".validate": "newData.isNumber() && newData.val() <= now && newData.val() >= now - 60000"}, "$other": {".validate": false}}}, "$other": {".validate": false}}}}}''')
def merge(raw):
    doc=json.loads(raw)
    rules=doc.get('rules')
    if not isinstance(rules,dict) or not all(k in rules for k in ('adminUid','profiles','specialAccess','publicRoomsV2','privateRoomsV2')):
        raise ValueError('Not the complete current Summoning Arena rules.')
    if any(rules.get(k,False) not in (False,'false') for k in ('.read','.write')):
        raise ValueError('Root permissions are too broad; stop and review.')
    rules.setdefault('arenaReports',CONTACT['arenaReports'])
    rules['promise1Serials']=SERIAL['promise1Serials']
    return json.dumps(doc,indent=2,ensure_ascii=False)+'\n'
if __name__=='__main__':
    try:
        if len(sys.argv)==3:
            Path(sys.argv[2]).write_text(merge(Path(sys.argv[1]).read_text()))
        elif len(sys.argv)==1:
            raw=subprocess.check_output(['pbpaste'],text=True)
            result=merge(raw)
            folder=Path.home()/'Downloads'
            backup=folder/('firebase-before-v101-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f')+'.json')
            backup.write_text(raw)
            output=folder/'firebase-full-v101.rules.json'
            output.write_text(result)
            subprocess.run(['pbcopy'],input=result,text=True,check=True)
            print('SUCCESS: full rules copied to clipboard. Paste ONLY in Firebase Rules editor, then Publish.')
            print('Saved:',output,'\nBackup:',backup)
        else: raise ValueError('Usage: python3 merge-firebase-v101.py [input.json output.json]')
    except (ValueError,OSError,subprocess.SubprocessError) as e:
        print('STOPPED:',e,'No rules published or clipboard replaced.',file=sys.stderr)
        sys.exit(1)
