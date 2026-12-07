from pathlib import Path
import json, copy, re
p=Path('database-rules.json'); data=json.loads(p.read_text()); rules=data['rules']; report=json.loads(Path('contact-rules-v152.json').read_text())['arenaReports']; rules['arenaReports']=report
for room in ('publicRoomsV2','privateRoomsV2'):
    node=rules[room]['$id']; waves=node['testWaves']; template=waves['10']
    for i in range(11,20):
        if str(i) not in waves:
            source=10 if i==19 else 9
            template=waves[str(source)]
            def change(v):
                if isinstance(v,dict): return {k:change(x) for k,x in v.items()}
                if isinstance(v,str): return re.sub(r'testWaves/(\d+)/',lambda m:'testWaves/'+str(i+int(m.group(1))-source)+'/',v)
                return v
            waves[str(i)]=change(copy.deepcopy(template))
    combat=node['combat']; combat['.validate']=re.sub(r"(child\('number'\)\.val\(\)\s*<=\s*)10\b",r'\g<1>19',combat['.validate'])
p.write_text(json.dumps(data,indent=2)+'\n')
print('Private report rules and co-op wave gates restored.')
