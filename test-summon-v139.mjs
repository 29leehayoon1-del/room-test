import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {FPS,FRAME_COUNT,PROFILES,allyKey,enemyKey,createIntroLedger} from './summon-intro-v139.js';
assert.equal(FPS,10);assert.equal(FRAME_COUNT,10);assert.equal(Object.keys(PROFILES).length,25);
for(const [id,seq] of Object.entries(PROFILES)){assert.equal(seq.length,9,id);assert.ok(existsSync(new URL('assets/units/v138/summon/'+id+'-fx.webp',import.meta.url)));for(const d of seq)assert.ok(d.url.startsWith('assets/'));}
const ledger=createIntroLedger(),a={owner:'p',unitId:'knight',linkKey:'piece-1',cell:0};const k=allyKey(a,1);assert.equal(k,allyKey({...a,cell:8,rank:4},19));for(let i=0;i<10;i++)assert.equal(ledger.frame(k,i*100),i);assert.equal(ledger.frame(k,1000),null);assert.equal(ledger.frame(k,20000),null);
assert.equal(ledger.frame(enemyKey(1,0),20000),0);assert.equal(ledger.frame(enemyKey(1,0),20100),1);assert.equal(ledger.frame(enemyKey(1,0),20200,{eligible:false}),null);assert.equal(ledger.frame(enemyKey(2,0),30000),0);
assert.equal(ledger.frame('hold',30000,{hold:true}),null);assert.equal(ledger.frame('hold',32400),0);assert.equal(ledger.frame('off',30000,{off:true}),null);assert.equal(ledger.frame('off',31000),null);assert.equal(ledger.frame('late',30000,{ready:false}),null);assert.equal(ledger.frame('late',31501,{ready:false}),null);assert.equal(ledger.frame('late',32000),null);assert.equal(allyKey({unitId:'recruit-goblin'},1),null);
assert.equal(ledger.frame('phase',32000),0);assert.equal(ledger.frame('phase',32100,{phase:'combat'}),null);assert.equal(ledger.frame('phase',33000,{phase:'combat'}),null);ledger.reset();assert.equal(ledger.frame(k,40000),0);
const b=readFileSync(new URL('battle-v139.js',import.meta.url),'utf8');assert.ok(b.includes('intros138.paint(n,{type:n.type},now'));assert.ok(b.includes('enemy:true,index:i'));assert.ok(b.includes('intros138.reset()'));assert.ok(!b.includes('summon-intro-v137.js'));
console.log('25 profiles; 10 FPS; stable piece identity; enemy preparation; one-shot, late-load and effects-off tests PASS');
