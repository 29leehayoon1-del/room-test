import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {FPS,FRAME_COUNT,PROFILES,allyKey,enemyKey,createIntroLedger} from './summon-intro-v135.js';
assert.equal(FPS,10);assert.equal(FRAME_COUNT,10);assert.equal(Object.keys(PROFILES).length,25);
for(const [id,frames] of Object.entries(PROFILES)){assert.equal(frames.length,9,id);assert.ok(existsSync(new URL('assets/units/v135/summon/'+id+'-fx.webp',import.meta.url)),id);}
const l=createIntroLedger(),piece={owner:'p',unitId:'knight',linkKey:'piece-A',cell:0,id:'prep'};const k=allyKey(piece,1);
assert.equal(k,allyKey({...piece,cell:8,id:'recreated',rank:4},19));
for(let i=0;i<10;i++)assert.equal(l.frame(k,i*100),i);
assert.equal(l.frame(k,1000),null);assert.equal(l.frame(k,90000),null);
const e=enemyKey(1,0);assert.equal(l.frame(e,1000),0);assert.equal(l.frame(e,1100),1);assert.equal(l.frame(e,1200,{eligible:false,phase:'combat'}),null);assert.equal(l.frame(e,1300),null);assert.equal(l.frame(enemyKey(2,0),2000),0);
const off=enemyKey(3,0);assert.equal(l.frame(off,2000,{off:true}),null);assert.equal(l.frame(off,3000),null);
const hold=enemyKey(11,0);assert.equal(l.frame(hold,2000,{hold:true}),null);assert.equal(l.frame(hold,2400),0);
const prep=allyKey({...piece,linkKey:'piece-B'},1);assert.equal(l.frame(prep,3000),0);assert.equal(l.frame(prep,3100,{phase:'combat'}),null);assert.equal(l.frame(prep,3300),null);
assert.equal(allyKey({unitId:'recruit-goblin',owner:'p'},1),null);assert.equal(allyKey({unitId:'promise1',owner:'p',id:'p1'},1),allyKey({unitId:'promise1',owner:'p',id:'p2'},2));
assert.notEqual(allyKey({...piece,linkKey:'new'},1),k);l.reset();assert.equal(l.frame(k,20000),0);
const b=readFileSync(new URL('battle-v135.js',import.meta.url),'utf8');assert.ok(!b.includes('summonPose134'));assert.ok(b.includes('enemy:true,index:i'));assert.ok(b.includes('intros135.reset()'));
const board=readFileSync(new URL('summon-board-v135.js',import.meta.url),'utf8');assert.ok(board.includes('rank,linkKey:pieceLinkKey(b)'));
const c=readFileSync(new URL('combat-v135.js',import.meta.url),'utf8');assert.ok(c.includes("typeof linkKey==='string'?{linkKey}:{}"));
console.log('25 profiles; 10 FPS frame schedule, one-shot keys, phase cancellation, enemy wave reset, effects off and recruit exclusion: PASS');
