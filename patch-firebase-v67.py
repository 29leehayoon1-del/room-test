import json,copy,sys
from pathlib import Path
def patch(data):
 for key in ('publicRoomsV2','privateRoomsV2'):
  rooms=data['rules'][key]; candidates=[v for k,v in rooms.items() if k.startswith('$') and isinstance(v,dict) and 'combat' in v and 'testWaves' in v]
  if len(candidates)!=1: raise ValueError('Unexpected room rules: '+key)
  room=candidates[0]; combat=room['combat']; old=combat['.validate']; oldcap="newData.child('number').val() <= 10"; newcap="newData.child('number').val() <= 15"
  if oldcap in old: combat['.validate']=old.replace(oldcap,newcap)
  elif newcap not in old: raise ValueError('Unexpected combat validation in '+key)
  waves=room['testWaves']
  for n in range(11,16):
   if str(n) in waves: continue
   prev=copy.deepcopy(waves[str(n-1)])
   a=prev['startAt']['.write']; b=prev['votes']['$uid']['.write']; before=f'testWaves/{n-2}/startAt'; after=f'testWaves/{n-1}/startAt'; next_old=f'testWaves/{n}/startAt'; next_new=f'testWaves/{n+1}/startAt'
   if before not in a or next_old not in b: raise ValueError('Unexpected sequential wave rule: '+key)
   prev['startAt']['.write']=a.replace(before,after); prev['votes']['$uid']['.write']=b.replace(next_old,next_new); waves[str(n)]=prev
 return data
if __name__=='__main__':
 if len(sys.argv)!=3: sys.exit('Usage: python3 patch-firebase-v67.py current-rules.json updated-rules.json')
 src,dst=map(Path,sys.argv[1:]); data=patch(json.loads(src.read_text())); dst.write_text(json.dumps(data,indent=2)+'\n'); print('Patched both room types through wave 15; other rules preserved.')
