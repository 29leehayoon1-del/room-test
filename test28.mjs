import assert from 'node:assert/strict';
import {knightStats} from './knight-v28.js';
import {createCombat,addDeployment,stepCombat,snapshot} from './combat-v28.js';
import {MONSTERS,WAVES,formations,unitDamage} from './battle-v28.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(let lv=1;lv<=6;lv++){near(knightStats(1,lv).damage,3*(1+(lv-1)/10));assert.equal(knightStats(1,lv).maxHp,Math.round(18*(1+(lv-1)/10)));}
near(knightStats(2,1).damage,5.4);
const s=createCombat(10,formations[10],WAVES[10],MONSTERS);const b=s.enemies.find(e=>e.type==='stormboss');b.deadAllies=4;s.t=19.99;stepCombat(s,.02,MONSTERS,unitDamage);assert.equal(b.pose,'cocoon');const end=b.cocoonUntil;near(end-s.t,10);const initial=b.maxHp,dmg=b.damage,base=b.baseDamage;
for(const e of s.enemies)if(e!==b)e.hp=0;
addDeployment(s,'p1',0,[{unitId:'knight',cell:0,rank:1,level:1}]);let a=s.allies[0];a.x=b.x;a.y=b.y+2;a.ready=0;a.pending={id:b.id,at:s.t+.01,damage:100,ranged:false};a.attackUntil=s.t+.42;stepCombat(s,.02,MONSTERS,unitDamage);assert.equal(b.hp,initial);
s.allies=[];s.t=end-.01;stepCombat(s,.02,MONSTERS,unitDamage);near(b.maxHp,initial*1.4);near(b.damage,dmg*1.2);near(b.baseDamage,base*1.2);assert.equal(s.effects.at(-1).hpPct,40);assert.equal(s.effects.at(-1).dmgPct,20);s.t=b.gatherReady-.01;b.attackUntil=0;stepCombat(s,.02,MONSTERS,unitDamage);s.t=b.cocoonUntil-.01;stepCombat(s,.02,MONSTERS,unitDamage);near(b.maxHp,initial*1.4**2);near(b.damage,dmg*1.2**2);
const g=createCombat(6,formations[6],WAVES[6],MONSTERS);const greed=g.enemies.find(e=>e.type==='greed');greed.hp=1;greed.stealBonus=7;greed.damage=7;addDeployment(g,'A',0,[{unitId:'knight',cell:0,rank:1,level:1}]);a=g.allies[0];a.x=greed.x;a.y=greed.y;a.ready=0;a.pending={id:greed.id,at:.01,damage:5,ranged:false};a.attackUntil=.42;stepCombat(g,.02,MONSTERS,unitDamage);assert.equal(greed.hp,0);const fx=g.effects.find(f=>f.kind==='greed');assert.equal(fx.targets.length,4);near(fx.targets.reduce((v,t)=>v+t.amount,0),8);assert.equal(snapshot(g).effects[0].kind,'greed');assert.equal(snapshot(s).effects.at(-1).hpPct,40);console.log('PASS: levels 1–6, unchanged merge scaling, 10s invulnerability, repeated 40% HP/20% damage growth, crystal scaling, Greed transfer and synchronized effect payload');
