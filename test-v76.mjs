import assert from 'node:assert/strict';
import fs from 'node:fs';
import {addDeployment,createCombat,stepCombat,snapshot,strike,enemyLifesteal} from './combat-v76.js';
import {MONSTERS,WAVES,FINAL_WAVE,unitDamage} from './monsters-v76.js';
import {MONSTERS as OLD,WAVES as OLDWAVES} from './monsters-v74.js';
import {RECRUITS,recruitIcon,recruitFrame,promiseStats} from './promise-v76.js';
import {FORMS} from './tempest-v50.js';
import {DEMON_TIMING,demonMotion,demonCell,gemCount} from './demon-motion-v76.js';
let passed=0;
const check=(name,fn)=>{fn();passed++;console.log('PASS '+name)};
const approx=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const mk=(entries)=>createCombat(12,{spawn:entries.map((_,i)=>50+i*3),spawnY:entries.map(()=>50),target:entries.map(()=>50),y:entries.map(()=>85)},entries,MONSTERS);
const dummy=(id,x,y,flying=false)=>({id,unitId:'promise1',owner:id,hp:10000,maxHp:10000,x,y,ready:0,rank:1,level:1,damage:0,flying,pose:'idle',next:1e6,attackUntil:0});
const step=(s,n=1)=>{for(let i=0;i<n;i++)stepCombat(s,.01,MONSTERS,unitDamage)};
check('wave roster and HP unchanged, damage multipliers applied',()=>{assert.deepEqual(WAVES,OLDWAVES);assert.equal(FINAL_WAVE,19);for(const type of Object.keys(OLD)){assert.equal(MONSTERS[type].hp,OLD[type].hp);const mult=type==='roarboss'?1.5:type.endsWith('demon')?1.75:1;for(const k of ['damage','baseDamage'])approx(MONSTERS[type][k],OLD[type][k]*mult);}});
check('Shadow Binder moves at Promise 3 speed, Crimson runs at Assassin speed',()=>{for(const [type,speed] of [['shadowdemon',promiseStats('promise3',1,1).speed],['blooddemon',FORMS.assassin.speed]]){const s=mk([[type,1000]]),e=s.enemies[0];s.allies=[dummy('target',50,75)];const old=e.y;step(s);approx((e.y-old)*1.157/.01,speed);assert.equal(e.pose,'walk');assert.equal(e.demonPoseAt,s.t);}});
check('target-facing walk and attack serialize to remote player',()=>{const s=mk([['blooddemon',1000]]),e=s.enemies[0];s.allies=[dummy('a',40,50)];step(s);assert.equal(e.demonFacing,'left');assert.equal(demonMotion(snapshot(s).enemies[0],s.t).face,-1);e.x=42;step(s);assert.equal(e.pose,'attack');assert.equal(e.aim.x,40);assert.equal(snapshot(s).enemies[0].demonImpactAt,e.demonImpactAt);});
check('3x2 basic retains horizontal footprint and lifesteal',()=>{const s=mk([['blooddemon',1000]]),e=s.enemies[0];const a=dummy('a',50,53),b=dummy('b',58,53),c=dummy('c',50,60),air=dummy('air',51,53,true);s.allies=[a,b,c,air];e.hp=500;e.bloodHits=3;step(s,155);const damage=unitDamage(e,0,12);approx(a.hp,10000-damage);approx(b.hp,10000-damage);approx(c.hp,10000);approx(air.hp,10000);approx(e.hp,500+2*damage);assert.equal(e.bloodHits,4);});
check('Blood Scythe waits a full two seconds and keeps all three gems until impact',()=>{const s=mk([['blooddemon',1000]]),e=s.enemies[0],a=dummy('a',50,53);s.allies=[a];e.bloodStacks=3;e.next=1e6;step(s);assert.equal(e.pose,'cast');approx(e.demonImpactAt-e.demonPoseAt,2);assert.equal(gemCount(e),3);assert(demonMotion(e,s.t).charging);step(s,199);assert.equal(a.hp,10000);assert.equal(gemCount(snapshot(s).enemies[0]),3);step(s);assert.equal(gemCount(e),0);assert.equal(a.hp,9937);assert(a.bloodAffliction);assert(!demonMotion(e,s.t+.001).charging);assert.equal(e.bloodHits||0,0);});
check('extra deaths during charge carry into next cycle and capped indicator',()=>{const s=mk([['blooddemon',1000],['blooddemon',100]]),[e,b]=s.enemies;const a=dummy('a',50,53);s.allies=[a];e.bloodStacks=3;e.next=1e6;b.next=1e6;step(s);strike(a,b,10000,s);assert.equal(e.bloodStacks,4);assert.equal(gemCount(e),3);step(s,200);assert.equal(e.bloodStacks,1);assert.equal(gemCount(e),1);});
check('Shadow Spear follows third attack and exact aimed point',()=>{const s=mk([['shadowdemon',1000]]),e=s.enemies[0],a=dummy('a',47,52),b=dummy('b',42,53),far=dummy('far',70,70);s.allies=[a,b,far];e.demonAttacks=2;step(s,525);assert.equal(e.demonAttacks,3);const warning=s.effects.find(f=>f.kind==='shadowWarning'),hit=s.effects.find(f=>f.kind==='shadowSpear');assert(warning&&hit);assert.equal(warning.x,47);assert.equal(hit.x,47);approx(hit.at-warning.at,2.1);assert.equal(e.demonFacing,'left');assert(a.horrorUntil>s.t);assert(b.horrorUntil>s.t);assert(!far.horrorUntil);});
check('96-frame 3-second basic and cast, 32-frame walk',()=>{for(const type of ['blooddemon','shadowdemon']){for(const pose of ['walk','attack','cast']){const n=pose==='walk'?32:96,seen=new Set();for(let i=0;i<n;i++){const t=i/(pose==='walk'&&type==='blooddemon'?40:32)+.000001,frame=demonMotion({type,pose,demonPoseAt:0,demonImpactAt:2},t).frame;seen.add(frame);const c=demonCell(frame);assert(c.x+c.size<=2048&&c.y+c.size<=(pose==='walk'?1024:3072));}assert.equal(seen.size,n);for(const prefix of ['','rear-'])assert(fs.existsSync(`assets/units/v76/${prefix}${type}-${pose}.webp`));}}});
check('recruit assets exist for every enemy',()=>{for(const type of Object.keys(MONSTERS)){assert(RECRUITS[type]);assert(fs.existsSync(recruitIcon(type)));for(const pose of ['idle','walk','attack','cast','charge','fire','roar'])assert(fs.existsSync(recruitFrame({unitId:'recruit-'+type,pose,poseAt:0,ready:0,attackUntil:1},.2)));}});
check('roster, crescent and spear rendering hooks present',()=>{const js=fs.readFileSync('battle-v76.js','utf8'),html=fs.readFileSync('accounts-v76.html','utf8'),css=fs.readFileSync('battle-v76.css','utf8');for(const key of ['enemyAlive76','enemyDead76','enemyRoster76'])assert(html.includes(key));for(const key of ['syncRoster76(live.enemies','initRoster76();','setPointerCapture','rosterHeld76','1000','blood-crescent.svg','spear-fall.svg'])assert(js.includes(key));assert(css.includes('.roster-highlight76'));});

check('Ravager roar pulse increased to 19.5 and crystal/basic damage multiplied',()=>{
 const s=mk([['roarboss',5500]]),e=s.enemies[0],a=dummy('a',50,51);s.allies=[a];e.roarLeft=1;e.roarNext=.01;e.roarEnd=1;e.roarX=e.x;e.roarY=e.y;step(s);
 approx(a.hp,10000-19.5);approx(MONSTERS.roarboss.damage,67.5);approx(MONSTERS.roarboss.baseDamage,27);
});
check('Recruited demon can be deployed and has active skills',()=>{
 const s=mk([['goblin',10000]]);s.number=13;
 addDeployment(s,'p1',0,[{unitId:'recruit-blooddemon',rank:1,level:1,cell:0,form:'12:27:4'}],0,false);
 const a=s.allies[0];assert(a&&a.unitId==='recruit-blooddemon');const e=s.enemies[0];a.x=e.x;a.y=e.y+2;a.bloodStacks=3;e.next=1e6;
 step(s);assert.equal(a.pose,'cast');approx(a.demonImpactAt-a.demonPoseAt,2);step(s,200);assert.equal(a.bloodStacks,0);assert(e.recruitBlood);
 approx(e.hp,9937);
 assert.equal(snapshot(s).allies[0].bloodStacks,0);
});
check('Recruit Shadow Binder shares a living ally pool and both receive reduced damage',()=>{
 const s=mk([['goblin',10000]]);s.number=13;
 addDeployment(s,'p1',0,[{unitId:'recruit-shadowdemon',rank:1,level:1,cell:0,form:'11:27:0'},{unitId:'knight',rank:1,level:1,cell:1,form:'assassin'}],0,false);
 const a=s.allies.find(u=>u.unitId==='recruit-shadowdemon'),b=s.allies.find(u=>u.unitId==='knight');assert(a&&b);const total=a.hp+b.hp;step(s);assert.equal(a.linkId,b.id);assert.equal(a.hp,total);assert.equal(b.hp,total);strike(s.enemies[0],b,100,s);approx(a.hp,total-70*.85);approx(b.hp,total-70*.85);
});

console.log(`${passed} v76 checks passed`);

