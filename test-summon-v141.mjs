import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createIntroLedger,allyKey,enemyKey,PROFILES} from './summon-intro-v141.js';
assert.equal(Object.keys(PROFILES).length,25);
const l=createIntroLedger();
const base={unitId:'knight',owner:'a',linkKey:'k',cell:0,ready:0};
const k=allyKey(base,1);
for(let i=0;i<10;i++)assert.equal(l.state(k,i*100,{phase:'prep'}).age,i*100);
assert.equal(l.state(k,1000),null);
assert.equal(allyKey({...base,cell:4,ready:15},1),k);
assert.equal(l.state(k,15000,{phase:'combat'}),null);
assert.equal(l.state(allyKey({...base,linkKey:'new'},1),15000,{phase:'combat'}).age,0);
assert.equal(l.state(k,30000,{phase:'prep'}),null);
assert.equal(l.state(enemyKey(1,0),0).age,0);
assert.equal(l.state(enemyKey(1,0),500,{eligible:false}),null);
assert.equal(l.state(enemyKey(1,0),2000),null);
assert.equal(l.state(enemyKey(2,0),3000).age,0);
assert.equal(l.state('loading',0,{ready:false}),null);
assert.equal(l.state('loading',2000,{ready:true}).age,0);
assert.equal(l.state('off',0,{off:true}),null);
assert.equal(l.state('off',2000),null);
assert.equal(allyKey({unitId:'recruit-goblin',owner:'a',cell:0},1),null);
const s=readFileSync(new URL('summon-intro-v141.js',import.meta.url),'utf8');
assert.ok(!s.includes('skipInitialFriendly'));assert.ok(!s.includes('readyAt>=15'));
const b=readFileSync(new URL('battle-v141.js',import.meta.url),'utf8');assert.ok(!b.includes('isAbsorber'));assert.ok(b.includes("if(a.unitId==='promise3'){n.img.style.scale='1.1'"));assert.ok(b.includes('intros138.paint(n,a,now,{wave:number,prep:s.prep,off:effectsOff,elapsed:time})'));
console.log('25 profiles, first summon, later new pieces, no reinforcement replay, wave enemy timing, loading, effects-off and freeze regression PASS');
// Exercise actual renderer entry point with deterministic image/canvas stubs.
// This checks runtime integration, not artwork or browser visual quality.
const {createSummonRenderer}=await import('./summon-intro-v141.js');
let draws=0;
function element(tag){const classes=new Set();return {tagName:tag.toUpperCase(),style:{},hidden:false,children:[],classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},setAttribute(){},append(c){this.children.push(c);c.parent=this;},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},getContext(){return {drawImage(){draws++;},clearRect(){},save(){},restore(){},beginPath(){},rect(){},clip(){},getImageData(){return {data:new Uint8ClampedArray(256*256*4).fill(255)};}};}};}
globalThis.Image=class{constructor(){Object.assign(this,element('img'),{complete:true,naturalWidth:2560,naturalHeight:2560});}};
globalThis.document={hidden:false,createElement:element};
const renderer=createSummonRenderer();
const actorNode=()=>({el:element('div'),img:new Image()});
let idx=0;for(const profile of Object.keys(PROFILES)){
 const isEnemy=['goblin','guard','warrior','summoner','greed','dragon','stormboss','roarboss','shadowdemon','blooddemon'].includes(profile);
 const actor=isEnemy?{type:profile}:{unitId:profile.startsWith('tempest-')?'tempest':profile,form:profile.split('-')[1],owner:'test'+idx,cell:0,linkKey:'key'+idx,ready:0,id:'id'+idx};
 const n=actorNode(),opt={wave:1,prep:true,enemy:isEnemy,index:idx};
 renderer.paint(n,actor,0,opt);assert.ok(n.intro138,profile+' initial intro missing');assert.equal(n.img.style.visibility,'hidden');
 const before=draws;for(let i=1;i<10;i++)renderer.paint(n,actor,i*100,opt);assert.ok(draws>before,profile+' did not draw');
 renderer.paint(n,actor,1000,opt);assert.ok(!n.intro138,profile+' did not finish');assert.notEqual(n.img.style.visibility,'hidden');
 renderer.paint(n,actor,15000,{...opt,prep:false});assert.ok(!n.intro138,profile+' replayed');idx++;
}
console.log('Renderer runtime smoke test PASS for all 25 profiles (stubbed canvas/images)');
