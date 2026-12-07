from pathlib import Path
import copy,json,re
p=Path('database-rules.json');data=json.loads(p.read_text());r=data['rules']
for name in ('publicRoomsV2','privateRoomsV2'):
 node=r[name]['$id'];waves=node['testWaves']
 assert all(str(i) in waves for i in range(2,20)),f'{name}: install and deploy v1.52 rules migration first'
 def change(v):
  if isinstance(v,dict):return {k:change(x) for k,x in v.items()}
  if isinstance(v,str):return re.sub(r'testWaves/(\d+)/',lambda m:'testWaves/'+str(int(m.group(1))+1)+'/',v)
  return v
 if '20' not in waves:waves['20']=change(copy.deepcopy(waves['19']))
 val=node['combat']['.validate'];pat=r"(child\('number'\)\.val\(\)\s*<=\s*)(?:10|19|20)\b";new,n=re.subn(pat,r'\g<1>20',val);assert n==1,f'{name}: unexpected combat rule; no changes saved';node['combat']['.validate']=new
p.write_text(json.dumps(data,indent=2)+'\n')
print('Both co-op room types now allow wave 20. Existing permissions preserved.')
