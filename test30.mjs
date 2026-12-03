import assert from 'node:assert/strict';
import {createCombat,addDeployment,stepCombat,tankCover,snapshot} from './combat-v30.js';
import {MONSTERS,unitDamage,WAVES,formations} from './battle-v30.js';
function setup({x=50,y=65,ex=50,ey=58,tank=null,lock='mage',other=null}={}){
 const s=createCombat(1,{spawn:[ex],spawnY:[ey],target:[50],y:[85]},[['goblin',10000]],MONSTERS);
 addDeployment(s,'p1',0,[{unitId:'tempest',cell:0,rank:1,level:1,form:'ranged'},...(tank?[{unitId:'knight',cell:1,rank:3,level:1}]:[]),...(other?[{unitId:'knight',cell:2,rank:1,level:1}]:[])],0,false);
 const a=s.allies[0],e=s.enemies[0]; Object.assign(a,{id:'mage',x,y,ready:0,next:0});
 if(tank)Object.assign(s.allies[1],{id:'tank',...tank,ready:0,next:999});
 if(other)Object.assign(s.allies.at(-1),{id:'other',...other,ready:0,next:999});
 e.locked=lock;e.next=999;
 return {s,a,e};
}
const tick=s=>stepCombat(s,.05,MONSTERS,unitDamage);
{
 const {s,a}=setup({tank:{x:50,y:60},lock:'tank'});tick(s);assert(a.pending?.ranged,'safe mage fires at close range');assert.equal(a.y,65);
}
{
 const {s,a}=setup({tank:{x:55,y:70}}); const c=tankCover(a,s.enemies[0],s.allies);assert.equal(c.tankId,'tank');const d=Math.hypot(a.x-c.x,a.y-c.y);tick(s);assert.equal(a.pose,'walk');assert(!a.pending);assert(Math.hypot(a.x-c.x,a.y-c.y)<d,'moves to back of tank');
}
{
 const {s,a}=setup({x:75,y:65,ex:70,ey:65});tick(s);assert(a.pending?.ranged,'wall fires even under pursuit');assert(a.wallFight);
}
{
 const {s,a}=setup({x:74.99,y:65,ex:70,ey:65,tank:{x:65,y:75}});tick(s);assert(a.pending?.ranged,'wall beats retreat to tank');
}
{
 const {s,a,e}=setup({x:74.9,y:65,ex:70,ey:65});tick(s);assert(a.pending?.ranged,'reaching wall fires same tick');assert(a.wallFight);assert.equal(a.x,75);
}
{
 const {s,a,e}=setup({x:50,y:75,ex:50,ey:70});tick(s);assert(a.y>75&&!a.pending,'no tank: fallback retreat');e.locked='other';e.x=50;e.y=52;tick(s);assert(a.pending?.ranged,'attack resumes when threat gone');
}
{
 const {s,a}=setup({x:50,y:70,ex:50,ey:61,tank:{x:50,y:66}});tick(s);assert(a.pending?.ranged,'already behind tank, attack');
}
{
 const {s,a}=setup({x:50,y:70,ex:50,ey:63});s.allies.push({id:'fake',unitId:'tempest',form:'ranged',owner:'p2',x:54,y:76,hp:80,maxHp:80,ready:0,next:999,rank:1,level:1,attackUntil:0,damage:27,attacks:0});assert.equal(tankCover(a,s.enemies[0],s.allies),null,'ranged ally never selected as tank');
}
{
 const {s,a,e}=setup({x:50,y:70,ex:50,ey:61,tank:{x:50,y:65}});s.allies[1].owner='p2';tick(s);assert(a.pending?.ranged,'partner Knight provides cover');const hp=e.hp;for(let i=0;i<25;i++)tick(s);assert.equal(hp-e.hp,27,'ranged projectile retains base damage');
}
{
 const {s,a,e}=setup({x:75,y:65,ex:70,ey:65});tick(s);assert(a.wallFight);a.x=74;a.pending=null;a.attackUntil=0;a.next=0;tick(s);assert(a.pending?.ranged,'wall fight persists when nudged away from wall');
}
for(let wave=1;wave<=10;wave++){
 const s=createCombat(wave,formations[wave],WAVES[wave],MONSTERS);addDeployment(s,'p1',0,[{unitId:'knight',cell:0,rank:4,level:3},{unitId:'tempest',form:'ranged',cell:1,rank:4,level:1}],0,false);
 for(let i=0;i<1200&&!s.done;i++)tick(s);
 assert(s.enemies.every(a=>Number.isFinite(a.hp)&&Number.isFinite(a.x)&&Number.isFinite(a.y)));assert(s.allies.every(a=>Number.isFinite(a.hp)&&Number.isFinite(a.x)&&Number.isFinite(a.y)));JSON.stringify(snapshot(s));
}
console.log('Ranged behavior tests and 10 wave simulations passed.');
