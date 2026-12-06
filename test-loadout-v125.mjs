import assert from 'node:assert/strict';
import {normalize,readLoadout,writeLoadout,DEFAULT_IDS} from './loadout-v125.js';
import {createRun,configuredPool,upgradeEntries,rollUnit,upgrade,deploymentPlan} from './summon-board-v125.js';
import {pickPromise} from './promise-v116.js';
import {abilityInfo} from './ability-v125.js';
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
globalThis.document={documentElement:{dataset:{loadoutUid:'Belde',promiseAccess:'true',allUnitAccess:'true'}}};
const ids=['knight','promise1','sheepherder','sniper','looter'];
storage.set('sa-loadout-v123:Belde',JSON.stringify(ids));assert.deepEqual(readLoadout(),ids);
const pool=configuredPool();assert.deepEqual(pool.map(u=>u.id),ids);
for(const coop of [false,true]){const s=createRun(coop);pickPromise(s,1,true);assert.deepEqual(upgradeEntries(s,pool).map(e=>e.unit.id),ids);assert.equal(upgradeEntries(s,pool)[1].level,6);assert.equal(upgradeEntries(s,pool)[4].mode,'loot');s.cells[1]={id:'looter',rank:2.5};assert.equal(upgradeEntries(s,pool)[4].level,2.5);assert.equal(upgrade(s,'looter',pool).ok,false);assert.equal(upgrade(s,'promise1',pool).ok,false);assert(deploymentPlan(s,pool).some(x=>x.unitId==='looter'));}
const reordered=['looter','spear','promise3','promise2','sniper'];assert.deepEqual(writeLoadout(reordered),reordered);assert.deepEqual(configuredPool().map(u=>u.id),reordered);assert.deepEqual(upgradeEntries(createRun(),configuredPool()).map(e=>e.unit.id),reordered);
document.documentElement.dataset={loadoutUid:'ordinary',promiseAccess:'false',allUnitAccess:'false'};assert.deepEqual(writeLoadout(ids).sort(),[...DEFAULT_IDS].sort());assert.deepEqual(normalize(['looter','sheepherder'],false,false),DEFAULT_IDS);
for(const coop of [false,true])for(let i=0;i<100;i++){const s=createRun(coop);s.freeEpic=false;const r=rollUnit(s,configuredPool());assert(r.ok);assert(DEFAULT_IDS.includes(r.unit.id));}
assert(abilityInfo('looter').every(c=>c.icon.startsWith('assets/units/v125/looter/')));
console.log('Loadout, account isolation, upgrade order, half ranks, locked selections, rolls, and icon references passed');
