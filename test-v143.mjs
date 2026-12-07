import assert from 'node:assert/strict';
import {createRun,rollUnit,deploymentPlan} from './summon-board-v143.js';
import {createCombat,addDeployment} from './combat-v143.js';
import {preparationActors} from './preview-v143.js';
import {initialPosition,canDeployPiece} from './deployment-v143.js';
import {MONSTERS} from './monsters-v116.js';
import {bossPose,entranceFrame} from './boss-intro-v143.js';
const sheep={id:'sheepherder',name:'Sheep Herder',rarity:'epic'};
for(const coop of [false,true]){
 const s=createRun(coop);s.crystals=100;s.freeEpic=false;
 for(let i=0;i<4;i++)assert(rollUnit(s,[sheep],()=>0).ok);
 const plan=deploymentPlan(s,[sheep]);assert.equal(plan.length,4);
 const sim=createCombat(1,{spawn:[50],target:[50],y:[85]},[['goblin',24]],MONSTERS,500,{}, {},{},coop);
 addDeployment(sim,'a',0,plan,0,coop);assert.equal(sim.allies.length,4);
 const preview=preparationActors({kind:coop?'coop':'solo',players:coop?['a','b']:['a'],self:'a'},s,null);
 for(const a of sim.allies){const v=preview.find(v=>v.cell===a.cell);assert.equal(a.x,v.x);assert.equal(a.y,v.y);assert.equal(a.ready,0);}
 for(let i=1;i<=3;i++){sim.t=i*15;addDeployment(sim,'a',i,plan,0,coop);}
 assert.equal(sim.allies.length,12);assert(sim.allies.filter(a=>a.deploymentCycle===1).every(a=>a.y>=83));
 const dead=sim.allies.find(a=>a.cell===0);dead.hp=0;sim.t=60;addDeployment(sim,'a',4,plan,0,coop);assert.equal(sim.allies.filter(a=>a.hp>0).length,12);assert.equal(sim.allies.filter(a=>a.cell===0&&a.hp>0).length,3);
 const moved={...plan[1],cell:5};assert.equal(canDeployPiece(sim.allies,'a',moved),false);
}
for(const [wave,type] of [[10,'stormboss'],[15,'roarboss']]){assert.equal(bossPose(wave,type,24).opacity,1);assert.equal(bossPose(wave,type,24).frame,0);}
assert.equal(entranceFrame(2499),24);assert.equal(entranceFrame(2500),-1);
console.log('v143 tests passed: unrestricted board, stable per-piece living cap, initial preview coordinates, later rear spawning, idle boss transition.');
