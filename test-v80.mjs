import assert from 'node:assert/strict';
import fs from 'node:fs';
import {abilityInfo,SKILLS} from './ability-v80.js';
import {MONSTERS,WAVES,formations} from './battle-v80.js';
import {recruitStats,recruitIcon} from './promise-v80.js';
import {enemyLifesteal} from './combat-v78.js';
const checkAsset=path=>assert(fs.existsSync(path),path);
for(const id of Object.keys(SKILLS)){const cards=abilityInfo(id);assert.equal(cards.length,2);for(const c of cards)checkAsset(c.icon);}
for(const id of Object.keys(MONSTERS)){checkAsset(recruitIcon(id));assert.equal(abilityInfo(id).length,2);assert.equal(abilityInfo('recruit-'+id).length,2);}
for(const form of ['assassin','ranged','heal'])for(const c of abilityInfo('tempest',form))checkAsset(c.icon);
assert.notEqual(abilityInfo('dragon')[0].icon,abilityInfo('dragon')[1].icon);
assert.equal(MONSTERS.roarboss.damage,101.25);assert.equal(enemyLifesteal({type:'roarboss'}),.35);assert.equal(recruitStats('roarboss',1,15).damage,20.25);
for(const [n,entries] of Object.entries(WAVES))for(const k of ['spawn','target','y'])assert.equal(formations[n][k].length,entries.length);
console.log('PASS: all skill and portrait assets, 19 wave formations, Ravager damage/lifesteal and recruit scaling.');
