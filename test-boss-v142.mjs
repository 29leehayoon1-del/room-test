import assert from 'node:assert/strict';
import {bossType,bossPose,entranceFrame,createBossEntrances,RAVAGER_ROAR} from './boss-intro-v142.js';
assert.equal(entranceFrame(0),0);assert.equal(entranceFrame(999),9);assert.equal(entranceFrame(1000),10);assert.equal(entranceFrame(2499),24);assert.equal(entranceFrame(2500),-1);
assert.equal(RAVAGER_ROAR.length,15);assert.equal(new Set(RAVAGER_ROAR).size,15);
for(let i=0;i<25;i++){assert.equal(bossPose(15,'roarboss',i).fx,i<10?'beam':'roar');assert.equal(bossPose(5,'dragon',i).opacity===0,i<10);assert.ok(bossPose(10,'stormboss',i));}
assert.equal(bossPose(15,'roarboss',24).frame,0);assert.equal(bossPose(10,'stormboss',24).frame,0);assert.equal(bossPose(5,'dragon',24).frame,0);assert.equal(bossPose(5,'summoner',24).keeper,null);assert.equal(bossType(5,'guard'),false);assert.equal(bossType(11,'shadowdemon'),false);
let draws=0,shakes=0,cancels=0;const ctx={clearRect(){},drawImage(){draws++},save(){},restore(){},beginPath(){},moveTo(){},quadraticCurveTo(){},stroke(){}};
const canvas={setAttribute(){},getContext(){return ctx}};globalThis.Image=class {complete=true;naturalWidth=960;};globalThis.document={hidden:false,createElement(){return canvas}};const field={append(){}};const screen={animate(){shakes++;return {cancel(){cancels++}}}};const b=createBossEntrances(field,screen);
const form={spawn:[50,35,50,65,50],spawnY:[29,35,33,35,51]}, node={type:'roarboss',el:{style:{}}};const tick=(now,extra={})=>b.update({wave:15,prep:true,now,startAt:1,off:false,form,...extra});
tick(0);assert.equal(b.pose(node,15).opacity,0);tick(400);assert.equal(shakes,1);tick(500);assert.equal(shakes,1);tick(1000);assert.equal(b.pose(node,15).frame,61);tick(2499);assert.equal(b.pose(node,15).frame,0);tick(2500);assert.equal(canvas.hidden,true);assert.equal(b.pose(node,15),null);assert.equal(node.el.style.opacity,'');assert.ok(draws>0);assert.ok(cancels>0);
b.reset();tick(0);tick(400,{off:true});assert.equal(canvas.hidden,true);tick(500);assert.equal(b.pose(node,15),null);b.reset();tick(0);tick(100,{prep:false});assert.equal(canvas.hidden,true);assert.equal(b.pose(node,15),null);
console.log('Boss frame counts, pose selection, dragon reveal, shake once, skip-prep and effects-off tests passed.');
