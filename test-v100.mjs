import assert from 'node:assert/strict';
import {createRun,deploymentPlan,moveOrMerge} from './summon-board-v100.js';
import {chooseGuardTarget,dragAction,guardTargetIndex,eligibleBindTarget} from './board-gesture-v90.js';
import {createCombat,addDeployment,stepCombat,sheepGuardDistance,strike} from './combat-v100.js';
import {boardPosition} from './board-layout-v76.js';
import {MONSTERS,WAVES,unitDamage,formations} from './battle-v100.js';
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

// Check co-op scaling for all waves and all enemy types, including linked HP pools.
const {waveEntries,enemyPower,ENEMY_SKILL}=await import('./monsters-v99.js');
const {knightStats}=await import('./knight-v99.js');
const {sniperStats}=await import('./sniper-v99.js');
const {recruitStats,promiseStats}=await import('./promise-v100.js');
const {flattenReports}=await import('./contact-v99.js');
const {readFileSync}=await import('node:fs');
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(let n=1;n<=19;n++){
 const solo=waveEntries(n,false),coop=waveEntries(n,true);
 solo.forEach(([type,hp],i)=>{assert.equal(coop[i][0],type);close(coop[i][1],hp*1.5);});
 const a=createCombat(n,formations[n],solo,MONSTERS),b=createCombat(n,formations[n],coop,MONSTERS,500,{},{},{},true);
 a.enemies.forEach((e,i)=>{close(b.enemies[i].maxHp,e.maxHp*1.5);close(b.enemies[i].damage,e.damage*1.5);close(b.enemies[i].baseDamage,e.baseDamage*1.5);});
 for(const value of Object.values(ENEMY_SKILL))close(value*enemyPower(n,true),value*enemyPower(n,false)*1.5);
 addDeployment(a,'test',0,[{unitId:'knight',rank:1,level:1,form:'assassin',cell:0}]);addDeployment(b,'test',0,[{unitId:'knight',rank:1,level:1,form:'assassin',cell:0}],0,true);assert.equal(a.allies[0].maxHp,b.allies[0].maxHp);assert.equal(a.allies[0].damage,b.allies[0].damage);
}
for(let n=11;n<=19;n++){const sum=n=>WAVES[n].reduce((s,e)=>s+e[1],0);assert(sum(n)/sum(n-1)>1.35);}
assert.equal(knightStats(1,1).maxHp,34);assert.equal(sniperStats(1,1).damage,35);assert.equal(promiseStats('promise1',10,6).hp,1);assert(recruitStats('goblin',1,19).hp<100);
const rows={alice:{r:{details:{username:'alice',createdAt:1},status:'Open'}},bob:{r:{details:{username:'bob',createdAt:2},status:'Resolved'}}};assert.equal(flattenReports(rows,true,'admin').length,2);assert.equal(flattenReports(rows.alice,false,'alice')[0].owner,'alice');
const rules=JSON.parse(readFileSync(new URL('./contact-rules-v99.json',import.meta.url),'utf8')).arenaReports;assert(rules['.read'].includes('adminUid'));assert(rules.$uid['.read'].includes('auth.uid === $uid'));assert(rules.$uid.$report.status['.write'].includes('adminUid'));assert(rules.$uid.$report.messages.$message.author['.validate'].includes('auth.uid'));
console.log('PASS: all 19 co-op HP/basic/base damage ratios; skill coefficients; unchanged friendly stats; exponential HP curve; recruit scaling; report list and rule structure');

// Free coordinates, deployment round trip, and old slot compatibility.
const {dragonCellAt,dragonPlacement,legacyDragonCell}=await import('./promise-v100.js');
const {transferRecruit}=await import('./summon-board-v100.js');
const {separate}=await import('./combat-v100.js');
for(const [x,y] of [[25,58],[75,89],[25,89],[75,58],[42.37,68.86],[50,88.9]]){
 const code=dragonCellAt(x,y),pos=dragonPlacement(code);assert(Number.isInteger(code));assert(Math.abs(pos.x-x)<=.050001&&Math.abs(pos.y-y)<=.050001);assert(legacyDragonCell(code)>=0&&legacyDragonCell(code)<40);
 for(const coop of [false,true]){
  const wave=Number(Object.keys(WAVES).find(i=>Number(i)>0&&WAVES[i]?.some(e=>e[0]==='summoner')));
  assert(wave>0);const b=createRun(coop);b.promisePath=1;b.cells[0]={id:'recruit-summoner',rank:1,token:wave,dragonCell:code};
  const plan=deploymentPlan(b);assert.equal(Number(plan[0].form.split(':')[1]),code);
  const s=createCombat(wave+1,formations[wave+1],waveEntries(wave+1,coop),MONSTERS,500,{},{},{},coop);addDeployment(s,'p',0,plan,coop?1:0,coop);
  const dragon=s.allies.find(a=>a.unitId==='recruit-dragon');assert(dragon);close(dragon.x,pos.x);close(dragon.y,pos.y);
 }
}
for(const [x,y] of [[24.9,70],[75.1,70],[50,57.9],[50,89.1],[NaN,70]])assert.equal(dragonCellAt(x,y),null);
assert.deepEqual(dragonPlacement(27),{cell:27,x:46,y:75});
const dr={id:'d',unitId:'recruit-dragon',x:50,y:70,pose:'idle'},kn={id:'k',unitId:'knight',x:50,y:70,pose:'walk'};separate([dr,kn],1);assert.equal(kn.x,50);assert.equal(kn.y,70);separate([kn,dr],1);assert.equal(kn.x,50);assert.equal(kn.y,70);
for(const coop of [false,true]){
 const b=createRun(coop),k={id:'knight',rank:1},s={id:'sniper',rank:1,copies:[17]},g={id:'sheepherder',rank:1};b.cells[0]=k;b.cells[1]=s;b.cells[2]=g;assert(chooseGuardTarget(b,2,0).ok);assert(moveOrMerge(b,0,1).swapped);assert.equal(b.cells[0],s);assert.equal(b.cells[1],k);assert.equal(guardTargetIndex(b,g),1);assert.deepEqual(b.cells[0].copies,[17]);assert(moveOrMerge(b,2,1).swapped);assert.equal(guardTargetIndex(b,g),2);
 b.cells[3]={id:'knight',rank:2};assert(moveOrMerge(b,2,3).swapped);assert.equal(b.cells[3],k);b.cells[4]={id:'knight',rank:1};assert(moveOrMerge(b,3,4).merged);assert.equal(b.cells[4].rank,2);assert.equal(guardTargetIndex(b,g),4);
 b.cells[5]={id:'promise1',rank:10};assert(moveOrMerge(b,5,4).swapped);assert.equal(b.cells[4].id,'promise1');
}
const pocket=createRun();pocket.promisePath=1;const r1={id:'recruit-goblin',rank:1,token:1},r2={id:'recruit-warrior',rank:1,token:3};pocket.inventory[0]=r1;pocket.cells[0]=r2;assert(transferRecruit(pocket,'pocket',0,'board',0).swapped);assert.equal(pocket.cells[0],r1);assert.equal(pocket.inventory[0],r2);pocket.cells[1]={id:'knight',rank:1};assert(!transferRecruit(pocket,'pocket',0,'board',1).ok);assert.equal(pocket.inventory[0],r2);
console.log('PASS: free dragon positioning, solo/co-op spawn, old coordinates, non-blocking separation, swaps, merge and guard retention, pocket safety');
