import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {RIFT, RIFT_REAR_PORTALS,riftDamageReceived,riftDamageGroup,riftSync,riftFrenzy,stepRift} from './rift-combat-v155.mjs';
import {RIFT_FRAMES,RIFT_INTRO_MS,riftFrame,portalFrame} from './rift-visual-v155.js';
assert.equal(RIFT_FRAMES.walk.length,16);assert.equal(RIFT_FRAMES.summon.length,15);
for(const f of new Set(Object.values(RIFT_FRAMES).flat()))assert.ok(existsSync(new URL(`./assets/units/v155/rift/${String(f).padStart(2,'0')}.webp`,import.meta.url)),`Missing frame ${f}`);
assert.ok(existsSync(new URL('./assets/units/v155/rift/portal-atlas.webp',import.meta.url)));
assert.equal(riftFrame({pose:'idle'},0,true,0,false,{}),80);assert.equal(riftFrame({pose:'idle'},0,true,RIFT_INTRO_MS,false,{}),0);assert.equal(riftFrame({pose:'idle'},0,true,0,true,{}),0);
assert.equal(portalFrame(0),0);assert.ok(portalFrame(20)>=16&&portalFrame(20)<=31);
for(const coop of [false,true]){
 const boss={type:'riftfiend',id:'e0',x:68,y:65,hp:18000,maxHp:18000,damage:140,baseDamage:30,baseX:50,baseY:85,next:0,attackUntil:0};const a={id:'a',x:68,y:68,hp:1e8};const s={t:0,coop,enemies:[boss]};const effects=[];const defs={shadowdemon:{damage:43,baseDamage:18},blooddemon:{damage:40,baseDamage:15}};const base={id:'base',x:50,y:87,hp:500};const helpers={aliveA:()=>[a],move:()=>{},dist:(x,y)=>Math.hypot(x.x-y.x,x.y-y.y),closest:(_,xs)=>xs[0],strike:(_,x,d)=>{x.hp-=d;return d;},emit:(_,f)=>effects.push(f),defs,power:4,rates:{move:1},base};
 for(let i=0;i<1800;i++){s.t+=.05;a.x=68;a.y=68;stepRift(s,boss,.05,helpers);}
 assert.equal(boss.riftPortals.length,5);assert.deepEqual(boss.riftPortals.map(p=>[p.x,p.y]),RIFT_REAR_PORTALS);const binders=s.enemies.filter(e=>e.riftBossId===boss.id);assert.equal(binders.length,5);assert.deepEqual(binders.map(p=>[p.x,p.y]),RIFT_REAR_PORTALS);assert.ok(effects.some(x=>x.kind==='riftSmash'));assert.equal(boss.maxHp,18000+5*RIFT.binderHp*(coop?1.125:1));assert.ok(riftDamageGroup(s,boss));
 for(let i=0;i<120;i++)riftDamageReceived(s,boss,boss.hp+1);assert.equal(riftFrenzy(boss),2);boss.hp=boss.maxHp*.29;riftSync(s,boss);for(let i=0;i<160;i++){s.t+=.05;stepRift(s,boss,.05,helpers);}assert.equal(s.enemies.filter(e=>e.riftGuard===boss.id).length,3);boss.hp=0;assert.equal(riftSync(s,boss).length,5);assert.ok(binders.every(e=>e.hp===0));
}
console.log('v1.55 sprite paths, portal positions, portal cap, boss attack speed, shared HP and guard tests passed.');
