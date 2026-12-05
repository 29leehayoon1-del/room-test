import assert from 'node:assert/strict';
import {createRun,deploymentPlan,moveOrMerge} from './summon-board-v90.js';
import {chooseGuardTarget,dragAction,guardTargetIndex,eligibleBindTarget} from './board-gesture-v90.js';
import {createCombat,addDeployment,stepCombat,sheepGuardDistance,strike} from './combat-v91.js';
import {boardPosition} from './board-layout-v76.js';
import {MONSTERS,WAVES,unitDamage,formations} from './battle-v91.js';
const newSim=()=>createCombat(1,formations[1],WAVES[1],MONSTERS);
const step=(s,n)=>{for(let i=0;i<n&&!s.done;i++)stepCombat(s,1/60,MONSTERS,unitDamage);};
function board(coop=false){const b=createRun(coop);b.promisePath=1;b.cells[0]={id:'promise1',rank:10};b.levels.promise1=6;for(let i=1;i<=6;i++)b.cells[i]={id:'sheepherder',rank:1};assert.equal(dragAction(b,1,0),'guard');for(let i=1;i<=5;i++)assert(chooseGuardTarget(b,i,0).ok);assert(!chooseGuardTarget(b,6,0).ok);return b;}
assert.equal(eligibleBindTarget('promise1'),false,'Shadow Binder restrictions unchanged');
for(const coop of [false,true]){
 const b=board(coop),s=newSim(),seat=coop?1:0,owner='p';
 addDeployment(s,owner,'p0',deploymentPlan(b).filter(u=>u.unitId==='promise1'),seat,coop);
 const p=s.allies[0],dest=coop?8:9;assert(moveOrMerge(b,0,dest).ok);assert.equal(guardTargetIndex(b,b.cells[1]),dest);
 const plan=deploymentPlan(b);assert.equal(plan.find(u=>u.cell===1).form,`sheep:${dest}:promise1`);
 addDeployment(s,owner,0,plan,seat,coop);assert.equal(p.cell,dest);const {x,y}=boardPosition(dest,seat,coop);assert.equal(p.x,x);assert.equal(p.y,y);
 step(s,150);assert.equal(s.allies.filter(a=>a.unitId==='promise1').length,1);
 const flock=s.allies.filter(a=>a.unitId==='sheepherder'&&a.guardCell===dest);assert.equal(flock.length,5);for(const a of flock){assert.equal(a.guardProtected,p.id);assert(sheepGuardDistance(a,p)<=3+1e-8);}
 // Later board slot changes must not cause new reinforcements to lose the live singleton.
 assert(moveOrMerge(b,dest,0).ok);addDeployment(s,owner,1,deploymentPlan(b),seat,coop);step(s,150);
 const newFlock=s.allies.filter(a=>a.unitId==='sheepherder'&&a.deploymentCycle===1&&a.guardCell===0);assert.equal(newFlock.length,5);for(const a of newFlock){assert.equal(a.guardProtected,p.id);assert(sheepGuardDistance(a,p)<=3+1e-8);}
 assert.equal(p.cell,dest,'No mid-combat teleport');assert.equal(s.allies.filter(a=>a.unitId==='promise1').length,1);
 strike(s.enemies[0],p,1000,s,{fixedDamage:true});addDeployment(s,owner,2,deploymentPlan(b),seat,coop);assert(!s.allies.some(a=>a.unitId==='promise1'&&a.hp>0),'No revival');
}
// Enemy approaches from the north, already targeting Promise 1.
const s=newSim(),b=board();addDeployment(s,'p','p0',deploymentPlan(b).filter(u=>u.unitId==='promise1'));addDeployment(s,'p',0,deploymentPlan(b));step(s,120);const p=s.allies.find(a=>a.unitId==='promise1');const e=s.enemies[0];e.x=p.x;e.y=p.y-10;e.locked=p.id;const start=s.allies.filter(a=>a.unitId==='sheepherder').map(a=>a.hp);step(s,240);assert(p.hp>0,'Sheep intercept single approaching ground threat');assert(s.runStats.p.sheepherder.damage>0,'Sheep deal damage');
console.log('PASS: Promise 1 assignment, five-guard cap, preparation move, singleton identity, later reinforcements, solo/co-op seat, leash, no respawn, single ground threat interception');
