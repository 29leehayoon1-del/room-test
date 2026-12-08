import {addDeployment as deploy,stepCombat as step} from './combat-v157.js?v=158';
import {deploymentPosition,keepClear} from './crystal-zone-v160.mjs';
export {createCombat,snapshot,frenzyMultiplier} from './combat-v157.js?v=158';
export function addDeployment(sim,owner,cycle,plan,seat=0,coop=false){
 const previous=new Set(sim.allies),initial=cycle===0||cycle==='p0';
 const already=!!sim.deployed?.[owner+':'+cycle];
 deploy(sim,owner,cycle,plan,seat,coop);
 if(!already&&!sim.done){
  for(const a of sim.allies){
   if(a.owner!==owner)continue;
   const seated=cycle===0&&a.unitId==='promise1'&&a.hp>0&&plan?.some(p=>p.unitId==='promise1'&&p.cell===a.cell);
   if((!previous.has(a)||seated)&&Number.isInteger(a.cell)&&a.unitId!=='recruit-dragon'){
    const {x,y}=deploymentPosition(a.cell,seat,coop,initial);
    a.x=x;a.y=y;if(a.postX!=null)a.postX=x;if(a.postY!=null)a.postY=y;
   }
  }
 }
 for(const a of sim.allies)keepClear(a);
}
export function stepCombat(sim,dt,defs,unitDamage){
 if(sim.done)return;
 for(const a of sim.allies)keepClear(a);
 step(sim,dt,defs,unitDamage);
 for(const a of sim.allies)keepClear(a);
}
