import assert from 'node:assert/strict';
import {GRADES,FAMILIES,gradeRoll,rollGrades,factor,makePack,bestGrades} from './grade-v144.mjs';
import {applyPack} from './functions-v144/open-pack.mjs';
import {normalize} from './loadout-v144.js';
import {createCombat,addDeployment} from './combat-v144.js';
import {createRun,rollUnit,deploymentPlan,boardUnitStats} from './summon-board-v144.js';
import {preparationActors} from './preview-v144.js';
import {MONSTERS} from './monsters-v116.js';
const counts={};for(let i=0;i<100000;i++){const g=gradeRoll(n=>n===100000?i:50);counts[g]=(counts[g]||0)+1;}assert.deepEqual(counts,Object.fromEntries(FAMILIES));
for(const [family] of FAMILIES.filter(([k])=>k!=='Z')){const first=FAMILIES.slice(0,FAMILIES.findIndex(([k])=>k===family)).reduce((s,[,v])=>s+v,0);const r={};for(let i=0;i<100;i++){const g=gradeRoll(n=>n===100000?first:i);r[g]=(r[g]||0)+1;}assert.deepEqual(r,{[family+'-']:50,[family]:35,[family+'+']:15});}
assert.equal(factor(['C-']),1);assert.equal(factor(['F-']),.7);assert.equal(factor(['Z']),2);assert(Math.abs(factor(['S+','S'])-(1.8+1.7/1.1))<1e-10);assert.equal(rollGrades(n=>0).length,2);assert.equal(rollGrades(n=>n-1).length,1);
let chase=0;for(let i=0;i<10000;i++)if(makePack(n=>n===10000?i:0).chase)chase++;assert.equal(chase,1);
const root={profiles:{a:{},b:{}},wallets133:{a:{belde:90,packs:2},b:{belde:90,packs:1}}};const roll={cards:[{unit:'knight',grades:['F-']},{unit:'looter',grades:['S']},{unit:'spear',grades:['D']}],chase:true,chaseSlot:2};
assert(applyPack(root,'a','id1',roll,1));assert.equal(root.wallets133.a.packs,1);assert.equal(root.cards144.a.cards['id1-2'].serial,1);assert.equal(root.specialAccess.a.promise,true);assert.equal(root.cardGrades144.a.knight[0],'F-');assert(applyPack(root,'a','id1',roll,2));assert.equal(root.wallets133.a.packs,1);assert(applyPack(root,'a','id2',roll,2));assert.equal(root.cards144.a.cards['id2-2'].unit,'spear');assert.equal(root.wallets133.a.packs,0);assert.equal(applyPack(root,'a','id3',roll,2),undefined);assert(applyPack(root,'b','id1',roll,3));assert.equal(root.cards144.b.cards['id1-2'].serial,2);
assert(normalize(['looter'],false,false,{looter:['S']}).includes('looter'));assert(!normalize(['looter'],false,false,{}).includes('looter'));
for(const coop of [false,true]){const s=createRun(coop);s.crystals=100;s.freeEpic=false;const u={id:'knight',name:'Knight',rarity:'epic'};assert(rollUnit(s,[u],()=>0).ok);const plan=deploymentPlan(s,[u]);const args=[1,{spawn:[50],target:[50],y:[85]},[['goblin',24]],MONSTERS];const base=createCombat(...args),graded=createCombat(...args);graded.gradeMaps={a:{knight:['Z']}};addDeployment(base,'a',0,plan,0,coop);addDeployment(graded,'a',0,plan,0,coop);assert.equal(graded.allies[0].hp,base.allies[0].hp*2);assert.equal(graded.allies[0].damage,base.allies[0].damage*2);const preview=preparationActors({kind:coop?'coop':'solo',players:coop?['a','b']:['a'],self:'a',grades:graded.gradeMaps},s,null);assert.equal(preview[0].hp,graded.allies[0].hp);assert.equal(preview[0].x,graded.allies[0].x);assert.equal(preview[0].y,graded.allies[0].y);}
console.log('v1.44: exhaustive grade boundaries, suffix distributions, chase odds, duplicate opening protection, serial uniqueness, ownership and graded combat/preview passed');
