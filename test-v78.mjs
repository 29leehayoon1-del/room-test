import assert from 'node:assert/strict';
import fs from 'node:fs';
import {formations,MONSTERS,WAVES,unitDamage} from './battle-v78.js';
import {createCombat,stepCombat,enemyLifesteal} from './combat-v78.js';
import {recruitStats,recruitIcon} from './promise-v78.js';
for(const [n,entries] of Object.entries(WAVES)){for(const k of ['spawn','target','y'])assert.equal(formations[n][k].length,entries.length);const s=createCombat(+n,formations[n],entries,MONSTERS);stepCombat(s,.01,MONSTERS,unitDamage);assert(s.enemies.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.hp)));}
assert.equal(MONSTERS.roarboss.damage,101.25);assert.equal(enemyLifesteal({type:'roarboss',hp:5000,maxHp:5500}),.35);assert.equal(MONSTERS.shadowdemon.damage,91.875);assert.equal(MONSTERS.blooddemon.damage,105);assert.equal(recruitStats('roarboss',1,15).damage,20.25);assert.equal(recruitStats('roarboss',1,15).hp,1100);
for(const type of Object.keys(MONSTERS))assert(fs.readFileSync(recruitIcon(type),'utf8').includes('data:image/webp;base64,'));
const s=createCombat(15,formations[15],WAVES[15],MONSTERS), e=s.enemies[0];s.allies=[{id:'a',unitId:'promise1',owner:'test',rank:1,level:1,hp:1000,maxHp:1000,x:e.x,y:e.y,ready:0,pose:'idle',next:1e6,attackUntil:0}];Object.assign(e,{roarLeft:1,roarNext:.01,roarX:e.x,roarY:e.y,roarEnd:1});stepCombat(s,.01,MONSTERS,unitDamage);assert.equal(s.allies[0].hp,970.75);
console.log('PASS: full module import, 19 wave formations and simulation steps, damage, lifesteal, recruitment, embedded icons, roar pulse');
