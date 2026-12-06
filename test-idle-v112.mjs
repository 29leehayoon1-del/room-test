import assert from 'node:assert/strict';
import {idleClock,idleGesture,idleProfile,idlePhase,applyPreparationIdle,IDLE_PROFILES} from './idle-v112.js';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('./idle-v112.css',import.meta.url),'utf8');
const battle=readFileSync(new URL('./battle-v112.js',import.meta.url),'utf8');
assert.equal(new Set(Object.values(IDLE_PROFILES).map(x=>x[0])).size,Object.keys(IDLE_PROFILES).length);
for(const [id,[name,duration]] of Object.entries(IDLE_PROFILES)){
 const [key,form]=id.split(':');assert.deepEqual(idleProfile(key,form),{name,duration});assert.ok(css.includes('@keyframes idle112-'+name+'{'));
 if(!id.includes(':')&&['goblin','guard','warrior','greed','summoner','dragon','stormboss','roarboss','shadowdemon','blooddemon'].includes(id)){assert.ok(idleProfile('recruit-'+id).duration>duration);}
}
assert.notEqual(idlePhase('a'),idlePhase('b'));assert.equal(idlePhase('a'),idlePhase('a'));assert.ok(idleClock(2000,'a')>idleClock(1000,'a'));assert.equal(idleClock(5000,'a',{reduced:true}),0);assert.equal(idleClock(2000,'a',{light:true})*12,Math.round(idleClock(2000,'a',{light:true})*12));
const a={unitId:'promise1',pose:'idle',hp:1,x:20,y:70};assert.equal(idleGesture(a,5.8).pose,'look');assert.equal(a.pose,'idle');assert.equal(idleGesture(a,5.8,true),a);assert.equal(idleGesture(a,6.9),a);assert.equal(idleGesture({...a,unitId:'promise3'},7.3).pose,'equip');
const values=new Map();let writes=0;const el={dataset:{},style:{setProperty(k,v){values.set(k,v);writes++;},removeProperty(k){values.delete(k);}}};applyPreparationIdle(el,true,'knight','assassin','a');assert.ok(el.dataset.idle112.startsWith('knight:'));assert.equal(values.size,2);applyPreparationIdle(el,true,'knight','assassin','a');assert.equal(writes,2);applyPreparationIdle(el,false,'knight','assassin','a');assert.equal(el.dataset.idle112,undefined);assert.equal(values.size,0);assert.ok(battle.includes('applyPreparationIdle(n.el,s.prep,a.unitId'));assert.ok(battle.includes('applyPreparationIdle(n.el,s.prep,n.type'));
console.log('PASS: 23 distinct animation profiles, recruited variants, staggered clocks, reduced motion, gestures, animation cleanup and both renderer integrations.');
