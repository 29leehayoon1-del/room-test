import assert from 'node:assert/strict';
import {RIFT,riftDamageReceived,riftDamageGroup,riftSync,riftFrenzy,stepRift} from './rift-combat-v154.mjs';
import {waveReward,totalReward} from './wave-reward-v154.mjs';
import {waveReward as backendReward} from './worker-v149/wave-reward-v152.mjs';
assert.equal(totalReward(20),100);assert.equal(waveReward(20),20);assert.equal(backendReward(20),20);assert.equal(waveReward(21),0);
for(const coop of [false,true]){
 const e={type:'riftfiend',id:'e0',x:50,y:38,hp:18000,maxHp:18000,damage:140,baseDamage:30,baseX:50,baseY:85,next:0,attackUntil:0};const a={id:'a',x:50,y:41,hp:1e8};const s={t:0,coop,enemies:[e]};const effects=[];const defs={shadowdemon:{damage:43,baseDamage:18},blooddemon:{damage:40,baseDamage:15}};const base={id:'base',x:50,y:87,hp:500};const helpers={aliveA:()=>[a],move:()=>{},dist:(x,y)=>Math.hypot(x.x-y.x,x.y-y.y),closest:(_,xs)=>xs[0],strike:(_,x,d)=>{x.hp-=d;return d;},emit:(_,f)=>effects.push(f),defs,power:4,rates:{move:1},base};
 for(let i=0;i<1800;i++){s.t+=.05;a.x=50;a.y=41;stepRift(s,e,.05,helpers);}
 assert.equal(e.riftPortals.length,5);assert.equal(s.enemies.filter(x=>x.riftBossId===e.id).length,5);assert.ok(effects.some(x=>x.kind==='riftSmash'));assert.equal(e.maxHp,18000+5*RIFT.binderHp*(coop?1.125:1));assert.ok(riftDamageGroup(s,e));
 const prev=e.hp;e.hp=prev-100;riftDamageReceived(s,e,prev);riftSync(s,e);assert.ok(s.enemies.every(x=>x.hp===e.hp));for(let i=0;i<120;i++)riftDamageReceived(s,e,e.hp+1);assert.equal(riftFrenzy(e),2);
 e.hp=e.maxHp*.29;riftSync(s,e);for(let i=0;i<80;i++){s.t+=.05;stepRift(s,e,.05,helpers);}assert.equal(s.enemies.filter(x=>x.riftGuard===e.id).length,3);
 for(let i=0;i<80;i++){s.t+=.05;stepRift(s,e,.05,helpers);}assert.equal(s.enemies.filter(x=>x.riftGuard===e.id).length,3);
 e.hp=0;const dead=riftSync(s,e);assert.equal(dead.length,5);assert.ok(dead.every(x=>x.hp===0));assert.ok(s.enemies.filter(x=>x.riftGuard).every(x=>x.hp>0));
}
console.log('Wave 20 mechanics and reward tests passed (solo and co-op).');
