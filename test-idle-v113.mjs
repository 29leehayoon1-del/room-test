import assert from 'node:assert/strict';
import {BREATH_SECONDS,idlePhase,applyPreparationIdle} from './idle-v113.js';
import {readFileSync} from 'node:fs';
const read=(name)=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
const css=read('idle-v113.css'),battle=read('battle-v113.js');
assert.equal(BREATH_SECONDS,5.6);
assert.equal((css.match(/@keyframes/g)||[]).length,1);
assert.ok(css.includes('translate:0 -1px')&&css.includes('5.6s ease-in-out'));
assert.ok(!/\b(?:rotate|scale):/.test(css));
assert.ok(css.includes('prefers-reduced-motion:reduce'));
assert.notEqual(idlePhase('ally:1'),idlePhase('ally:2'));
const props=new Map();let writes=0;const el={dataset:{},style:{setProperty(k,v){props.set(k,v);writes++;},removeProperty(k){props.delete(k);}}};
for(const type of ['knight','sniper','promise1','promise3','tempest','recruit-dragon','shadowdemon']){
 applyPreparationIdle(el,true,type,'assassin',type);assert.equal(el.dataset.idle113,'');assert.ok(parseFloat(props.get('--idle-delay113'))<=0);const prev=writes;applyPreparationIdle(el,true,type,'assassin',type);assert.equal(writes,prev);applyPreparationIdle(el,false);assert.equal(el.dataset.idle113,undefined);assert.equal(props.size,0);
}
assert.ok(battle.includes('applyPreparationIdle(n.el,s.prep,a.unitId'));
assert.ok(battle.includes('applyPreparationIdle(n.el,s.prep,n.type'));
assert.ok(battle.includes('s.prep?f[0]')&&battle.includes('frameNo=s.prep?4:sniperFrame(a,time)'));
assert.equal((battle.match(/idleT=s\.prep\?0:waterTime/g)||[]).length,2);
assert.ok(!battle.includes('idleGesture')&&!battle.includes('idleClock'));
for(const page of ['accounts.html','accounts-v113.html']){assert.ok(read(page).includes('idle-v113.css')&&read(page).includes('battle-v113.js'));}
console.log('PASS: one subtle 1px breathing loop, stable phase, reduced motion, cleanup, frozen preparation frames, both renderer integrations and entry pages.');
