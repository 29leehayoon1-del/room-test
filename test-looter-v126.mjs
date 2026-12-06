import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LOOTER,LOOTER_TIMING,looterFrame,looterStats,lootOutcome,searchDuration,stepLooter,applyLuckyCooldown} from './looter-v126.js';
import {createCombat,addDeployment,stepCombat,snapshot,strike} from './combat-v126.js';
import {MONSTERS,unitDamage} from './monsters-v116.js';
import {createRun,rollUnit,upgrade,boardUnitStats,deploymentPlan,ALL_UNITS} from './summon-board-v122.js';
import {chooseLootTarget,lootTargetIndex,dragAction} from './board-gesture-v122.js';
import {boardSnapshot,decodeBoard} from './board-layout-v122.js';
import {preparationActors} from './preview-v122.js';
import {abilityInfo,portraitFor} from './ability-v122.js';
import {normalize} from './loadout-v122.js';
assert(ALL_UNITS.some(u=>u.id===LOOTER.id));assert(normalize(['looter']).includes('looter'));
const b=createRun();b.freeEpic=false;assert(rollUnit(b,[LOOTER],()=>0).ok);assert(!rollUnit(b,[LOOTER],()=>0).ok);assert(!upgrade(b,'looter',[LOOTER]).ok);
b.cells[1]={id:'knight',rank:1};assert.equal(dragAction(b,0,1),'loot');assert(chooseLootTarget(b,0,1).ok);assert.equal(lootTargetIndex(b,b.cells[0]),1);assert.equal(deploymentPlan(b,[LOOTER])[0].form,'loot:1:knight:0');
b.cells[0].rank=2.5;assert.equal(boardUnitStats(b,0).damage,39);assert.equal(decodeBoard(boardSnapshot(b),()=>true).cells[0].rank,2.5);assert.equal(deploymentPlan(b,[LOOTER])[0].form,'loot:1:knight:1');
for(const c of abilityInfo('looter'))assert(fs.existsSync(c.icon));assert.equal(abilityInfo('looter').length,4);assert(fs.existsSync(portraitFor('looter')));
for(const k of ['idle','kneel','search','stand','stand-charm','bottle','charm','upgrade'])assert(fs.existsSync('assets/units/v126/looter/'+k+'-atlas.webp'));
assert.equal(lootOutcome(()=>.699),'bottle');assert.equal(lootOutcome(()=>.7),'charm');assert.equal(lootOutcome(()=>.9),'both');for(let i=0;i<1000;i++){const n=searchDuration();assert(n>=3&&n<=15);}
const defs={...MONSTERS,goblin:{...MONSTERS.goblin,damage:0,baseDamage:0,walkMs:1e9,stationary:true},dragon:{...MONSTERS.dragon,damage:0,baseDamage:0,fireDamage:0,fireBaseDamage:0,walkMs:1e9}};
const formation={spawn:[30,32,40,70],spawnY:[30,30,30,30],target:[30,32,40,70],y:[85,85,85,85]};const entries=[['dragon',500],['goblin',500],['goblin',500],['goblin',500]];
const plan=[{unitId:'looter',rank:1,level:1,cell:0,form:'loot:1:knight:0'},{unitId:'knight',rank:1,level:1,cell:1,form:'assassin'}];
function game(){const s=createCombat(1,formation,entries,defs);addDeployment(s,'a',0,plan);return s;}
let s=game(),a=s.allies[0];for(let i=0;i<39;i++)stepCombat(s,.05,defs,unitDamage);assert.equal(a.pose,'kneel');stepCombat(s,.05,defs,unitDamage);assert.equal(a.pose,'search');assert.equal(a.x,30);assert.equal(a.y,65);addDeployment(s,'a',1,plan);assert.equal(s.allies.filter(x=>x.unitId==='looter').length,1);a.hp=0;stepCombat(s,.05,defs,unitDamage);addDeployment(s,'a',2,plan);assert(!s.allies.some(x=>x.unitId==='looter'));
for(const roll of [.1,.8,.95]){s=game();a=s.allies[0];const ally=s.allies[1],fx=[];const api={strike,emit:(s,e)=>fx.push(e),aliveE:()=>s.enemies.filter(e=>e.hp>0),aliveA:()=>s.allies.filter(e=>e.hp>0),dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)};s.t=2;stepLooter(s,a,api,()=>roll);assert.equal(a.pose,'search');s.t=a.next;stepLooter(s,a,api,()=>roll);assert.equal(a.pose,roll>=.7&&roll<.9?'stand-charm':'stand');assert.equal(snapshot(s).allies[0].pose,a.pose);s.t=a.next;stepLooter(s,a,api,()=>roll);if(roll>=.9){assert.equal(a.rank,1.5);assert.equal(snapshot(s).looterRanks.a,1.5);assert.equal(a.pose,'upgrade');s.t=a.next;stepLooter(s,a,api,()=>roll);}if(roll<.7||roll>=.9){assert.equal(a.pose,'bottle');s.t=a.next;stepLooter(s,a,api,()=>roll);assert.deepEqual(s.enemies.map(e=>e.hp),[470,470,470,500]);}if(roll>=.7){assert.equal(a.pose,'charm');s.t=a.next;stepLooter(s,a,api,()=>roll);assert.equal(ally.luckyUntil,s.t+3.5);assert.equal(ally.luckyDamage,.2);assert.equal(ally.luckySpeed,.5);ally.next=s.t+4;applyLuckyCooldown(ally,s.t+.1,.1);assert(Math.abs(ally.next-(s.t+3.95))<1e-8);const e=s.enemies[3];strike(ally,e,10,s);assert.equal(e.hp,488);assert.equal(snapshot(s).allies[1].luckyUntil,ally.luckyUntil);}}
assert.equal(looterStats(2).damage,39);assert.equal(looterStats(2).buffDamage,.225);assert.equal(looterStats(2).buffSpeed,.55);
console.log('PASS: Looter registration, single board piece, link, upgrade serialization, 3 outcomes, 3-target anti-air damage, 3.5s buff, cooldown and damage, once-per-wave death lock, artwork.');

assert.equal(looterFrame('kneel',2).index,31);assert.equal(looterFrame('search',1.8).index,0);assert.equal(looterFrame('bottle',.85).index,47);assert.equal(looterFrame('stand-charm',.7).index,31);
console.log('PASS: kneel, continuous search, standing transition, all three outcomes, frame boundaries.');
