import assert from 'node:assert/strict';
import {createRun,moveOrMerge,transferRecruit,deploymentPlan} from './summon-board-v86.js';
import {chooseBindTarget,bindTargetIndex,dragAction,hitSlot} from './board-gesture-v85.js';
import {createCombat,addDeployment,linkRecruitPairs,strike} from './combat-v86.js';
import {MONSTERS,WAVES} from './monsters-v78.js';
import {formations} from './battle-v86.js';
import {recruitStats} from './promise-v86.js';
const s=createRun();s.promisePath=1;s.cells[0]={id:'recruit-shadowdemon',rank:1,token:11,sourceIndex:0};s.cells[1]={id:'knight',rank:1};s.cells[2]={id:'knight',rank:1};s.cells[4]={id:'recruit-shadowdemon',rank:1,token:12,sourceIndex:0};
assert.equal(dragAction(s,0,1),'bind');assert.equal(dragAction(s,0,4),'merge');assert.equal(dragAction(s,0,3),'move');assert(chooseBindTarget(s,0,1).ok);assert.equal(bindTargetIndex(s,s.cells[0]),1);assert(moveOrMerge(s,1,2).ok);assert.equal(bindTargetIndex(s,s.cells[0]),2);assert(moveOrMerge(s,0,3).ok);assert.equal(bindTargetIndex(s,s.cells[3]),2);assert.equal(chooseBindTarget(s,4,2).ok,false);
const plan=deploymentPlan(s);const sim=createCombat(12,formations[12],WAVES[12],MONSTERS);addDeployment(sim,'owner',0,plan);sim.t=1;const a=sim.allies.find(a=>a.unitId==='recruit-shadowdemon'),b=sim.allies.find(a=>a.unitId==='knight');assert(a&&b);assert.equal(a.bindCell,2);const max=a.maxHp+b.maxHp;linkRecruitPairs(sim);assert.equal(a.linkId,b.id);assert.equal(a.maxHp,max);assert.equal(b.maxHp,max);assert.equal(a.hp,b.hp);const prev=a.hp;strike({id:'x',type:'goblin'},b,10,sim,{fixedDamage:true});assert.equal(a.hp,prev-7);assert.equal(b.hp,a.hp);linkRecruitPairs(sim);assert.equal(a.maxHp,max);
const other={...b,id:'other',owner:'other',linkId:null};const pending={...a,id:'pending',owner:'none',linkId:null,bindCell:2};const solo={allies:[other,pending],t:10};linkRecruitPairs(solo);assert.equal(pending.linkId,null);
const unbound={...a,id:'unbound',linkId:null,bindCell:-1};linkRecruitPairs({allies:[unbound,{...b,linkId:null}],t:10});assert.equal(unbound.linkId,null);
const rect=(left,right)=>({left,right,top:0,bottom:50,width:right-left});const entries=[{owner:'own',rect:rect(0,50),slot:'a'},{owner:'own',rect:rect(54,104),slot:'b'},{owner:'peer',rect:rect(108,158),slot:'c'}];assert.equal(hitSlot(entries,52,25).slot,'a');assert.equal(hitSlot(entries,56,25).slot,'b');assert.equal(hitSlot(entries,110,25),null);assert.equal(hitSlot(entries,400,25),null);
assert(recruitStats('goblin',1,1,0).damage>0);console.log('PASS: bind selection, movement/merge tracking, deployment, combined HP, damage reduction, no peer or auto binding, geometry, merge priority');
// Each captured board piece reinforces every cycle, including while old copies live.
const board=createRun();board.promisePath=1;board.cells[0]={id:'promise1',rank:10};board.cells[1]={id:'knight',rank:1};
const types=['goblin','warrior','greed','summoner','stormboss','shadowdemon','blooddemon','roarboss'];
for(const [j,type] of types.entries()) {const wave=Object.keys(WAVES).map(Number).find(w=>WAVES[w].some(e=>e[0]===type));board.cells[j+2]={id:'recruit-'+type,rank:1,token:wave,sourceIndex:WAVES[wave].findIndex(e=>e[0]===type)};}
board.inventory[0]={id:'recruit-goblin',rank:1,token:2,sourceIndex:0};
const p=deploymentPlan(board),battle=createCombat(19,formations[19],WAVES[19],MONSTERS);
addDeployment(battle,'owner','p0',p.filter(u=>u.unitId==='promise1'));
for(let cycle=0;cycle<3;cycle++){battle.t=cycle*15;addDeployment(battle,'owner',cycle,p);addDeployment(battle,'owner',cycle,p);for(const type of [...types,'dragon'])assert.equal(battle.allies.filter(u=>u.unitId==='recruit-'+type).length,cycle+1,type+' cycle '+cycle);assert.equal(battle.allies.filter(u=>u.unitId==='promise1').length,1);assert.equal(battle.allies.filter(u=>u.unitId==='knight').length,cycle+1);}
assert.equal(new Set(battle.allies.map(u=>u.id)).size,battle.allies.length);
assert.equal(battle.allies.filter(u=>u.unitId==='recruit-goblin'&&u.capturedWave===2).length,0);
for(const d of battle.allies.filter(u=>u.unitId==='recruit-dragon'))assert(battle.allies.some(k=>k.id===d.parent&&k.deploymentCycle===d.deploymentCycle));
const next=deploymentPlan(board);board.cells[2]=null;battle.t=45;addDeployment(battle,'owner',3,deploymentPlan(board));assert.equal(battle.allies.filter(u=>u.unitId==='recruit-goblin').length,3);
const coop=createCombat(19,formations[19],WAVES[19],MONSTERS);const pair=[{unitId:'recruit-goblin',rank:1,level:1,form:'1:27:0:-1:none',cell:0}];for(let c=0;c<2;c++){coop.t=c*15;addDeployment(coop,'host',c,pair,0,true);addDeployment(coop,'guest',c,pair,1,true);}for(const owner of ['host','guest'])assert.equal(coop.allies.filter(u=>u.owner===owner).length,2);
assert.equal(new Set(coop.allies.map(u=>u.id)).size,4);
// Same captured token cannot be duplicated within one deployment.
const dup=createCombat(19,formations[19],WAVES[19],MONSTERS);addDeployment(dup,'host',0,[...pair,{...pair[0],cell:1}],0,true);assert.equal(dup.allies.length,1);
// Same-wave captures cannot be deployed; prior-wave token validation remains.
addDeployment(dup,'host',1,[{...pair[0],unitId:'recruit-blooddemon',form:'19:27:3:-1:none'}],0,true);assert.equal(dup.allies.length,1);
console.log('PASS: all nine recruit types repeat at 0/15/30s, living copies retained, no duplicate cycle, no pocket spawn, no removed board spawn, dragon pairs, Promise 1 once per wave, separate co-op owners, token validation');
