import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRun,deploymentPlan,moveOrMerge,boardUnitStats,UNIT_POOL} from './summon-board-v90.js';
import {chooseGuardTarget,guardTargetIndex,dragAction} from './board-gesture-v90.js';
import {portraitFor,abilityInfo} from './ability-v90.js';
import {sheepFrame,sheepHerderStats} from './sheep-v90.js';
import {createCombat,addDeployment,stepCombat,strike,snapshot,sheepGuardDistance} from './combat-v90.js';
import {MONSTERS,WAVES,unitDamage} from './monsters-v78.js';
import {formations} from './battle-v90.js';
const s=createRun();s.cells[0]={id:'knight',rank:1};for(let i=1;i<=6;i++)s.cells[i]={id:'sheepherder',rank:1};
assert(UNIT_POOL.some(u=>u.id==='sheepherder'));assert.equal(dragAction(s,1,0),'guard');for(let i=1;i<=5;i++)assert(chooseGuardTarget(s,i,0).ok);assert(!chooseGuardTarget(s,6,0).ok);assert(moveOrMerge(s,0,7).ok);assert.equal(guardTargetIndex(s,s.cells[1]),7);assert.equal(deploymentPlan(s).find(u=>u.cell===1).form,'sheep:7:knight');assert.equal(boardUnitStats(s,1).hp,48);
const art=[portraitFor('sheepherder'),...abilityInfo('sheepherder').map(x=>x.icon)];assert.equal(new Set(art).size,3);for(const f of art)assert(existsSync(f));for(const [pose,count] of [['transform',36],['walk',24],['attack',16]])for(let i=0;i<count;i++)assert(existsSync(sheepFrame(pose,i/30,0)));
const sim=createCombat(1,formations[1],WAVES[1],MONSTERS);addDeployment(sim,'test',0,deploymentPlan(s));const sheep=sim.allies.filter(a=>a.unitId==='sheepherder');assert.equal(sheep.length,6);assert(sheep.every(a=>a.pose==='transform'));assert(snapshot(sim).allies.some(a=>a.transformUntil>0));for(let i=0;i<1500&&!sim.done;i++)stepCombat(sim,1/60,MONSTERS,unitDamage);assert(sim.runStats.test.sheepherder.damage>0,'Sheep must apply attacks');
const heal=createCombat(1,formations[1],WAVES[1],MONSTERS);addDeployment(heal,'test',0,deploymentPlan(s));const [a,b]=heal.allies.filter(a=>a.unitId==='sheepherder');b.hp=10;strike(heal.enemies[0],a,1000,heal,{fixedDamage:true});assert.equal(b.hp,22);assert.equal(heal.runStats.test.sheepherder.healing,12);console.log('PASS: guard cap, moving target, deployment encoding, stats, 76 animation assets, attack damage, death healing, module imports');

// Stationary guarded unit: distant enemies must not lure sheep away.
const leash=createCombat(1,formations[1],WAVES[1],MONSTERS);
addDeployment(leash,'test',0,[{unitId:'sniper',cell:7,rank:1,level:1,form:'assassin',copies:[123]},{unitId:'sheepherder',cell:6,rank:1,level:1,form:'sheep:7:sniper'},{unitId:'sheepherder',cell:8,rank:1,level:1,form:'sheep:7:sniper'}]);
const guarded=leash.allies.find(a=>a.unitId==='sniper');const flock=leash.allies.filter(a=>a.unitId==='sheepherder');assert.equal(flock.length,2);assert(Math.abs(flock[0].transformUntil-flock[0].transformAt-1.2)<1e-8);assert.equal(sheepFrame('transform',0,0),'assets/units/v90/sheep-transform-00.webp');
for(let i=0;i<1800&&!leash.done;i++){if(i===300){guarded.x=70;guarded.y=65;}stepCombat(leash,1/60,MONSTERS,unitDamage);if(guarded.hp>0)for(const a of leash.allies.filter(a=>a.unitId==='sheepherder'&&leash.t>=a.transformUntil))assert(sheepGuardDistance(a,guarded)<=3+1e-8,'guard leash exceeded');}
console.log('PASS: three-tile leash including displaced guard target, 1.2 second transformation');
