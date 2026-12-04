import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {iconAudit,ICON_IDENTITIES} from './ability-v84.js';
import {MONSTERS} from './monsters-v78.js';
const entries=iconAudit();assert.equal(ICON_IDENTITIES.length,31);assert.equal(entries.length,93);assert.equal(new Set(entries.map(x=>x.src)).size,93);assert.equal(new Set(entries.map(x=>createHash('sha256').update(readFileSync(new URL(x.src,import.meta.url))).digest('hex'))).size,93);for(const type of Object.keys(MONSTERS)){assert(entries.some(x=>x.id===type));if(type!=='guard')assert(entries.some(x=>x.id==='recruit-'+type));}console.log('PASS: 93 unique asset files for 31 identities/forms, all monster and recruit types covered.');
