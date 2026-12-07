import assert from 'node:assert/strict';
import worker,{restDatabase} from './worker.mjs';
import {walletRequest,randomInt} from './wallet-service-v151.mjs';
let root={adminUid:'admin',profiles:{admin:{username:'belde'},u:{username:'user'}},wallets133:{admin:{belde:0,packs:0},u:{belde:100,packs:0}},promise1Serials:{1:'admin',2:'other'}};
let etag=1,conflict=true,conflicts=0;
const clone=v=>v===undefined?null:structuredClone(v);
function at(p){return p.reduce((v,k)=>v?.[k],root)??null;}
const fetcher=async(url,opts)=>{
 assert.equal(opts.headers.Authorization,'Bearer mock');
 const p=new URL(url).pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent);
 if(opts.method==='PUT'){
  if(conflict){conflict=false;etag++;conflicts++;return new Response('{}',{status:412});}
  if(opts.headers['If-Match']!==String(etag))return new Response('{}',{status:412});
  const v=JSON.parse(opts.body);if(!p.length)root=v;else{let d=root;for(const k of p.slice(0,-1))d=d[k]??={};d[p.at(-1)]=v;}etag++;
  return new Response(JSON.stringify(v));
 }
 return new Response(JSON.stringify(clone(at(p))),{headers:{etag:String(etag)}});
};
const db=restDatabase('mock',{fetcher,base:'https://mock.test'}),req=(uid,data)=>walletRequest(db,uid,data,{draw:()=>0,now:()=>123});const id=n=>'request-abcdefghijklmnop-'+n;

import {rollGrades,makePack,ownedGradeOptions,activeGrades,factor} from './grade-v151.mjs';
const buy=(uid,n,kind,i)=>req(uid,{action:'buy',id:id(i),count:n,kind});const open=(uid,n,kind,i)=>req(uid,{action:'open',id:id(i),count:n,kind});
assert.deepEqual((await buy('admin',10,'double',1)).wallet,{belde:0,packs:0,doublePacks:10});assert.equal(conflicts,1);
assert.deepEqual((await buy('admin',10,'double',1)).wallet,{belde:0,packs:0,doublePacks:10});
await assert.rejects(buy('admin',10,'regular',1),e=>e.code==='already-exists');
assert.deepEqual((await buy('u',1,'double',2)).wallet,{belde:70,packs:0,doublePacks:1});
await assert.rejects(buy('u',10,'double',99),e=>e.code==='failed-precondition');
assert.deepEqual((await buy('u',1,'regular',3)).wallet,{belde:60,packs:1,doublePacks:1});
const a=await open('admin',10,'double',4);assert.equal(a.cards.length,10);assert(a.cards.every(c=>c.admin&&!c.serial));assert.equal(root.wallets133.admin.doublePacks,0);assert(!root.promise1Serials[1]);assert.equal(root.promise1Serials[2],'other');assert.deepEqual(await open('admin',10,'double',4),a);
const u=await open('u',1,'regular',5);assert.equal(u.cards.length,1);assert(u.cards.some(c=>c.serial===1));assert.equal(root.wallets133.u.packs,0);assert.deepEqual(await open('u',1,'regular',5),u);
const d=await open('u',1,'double',6);assert.equal(d.cards.length,1);assert.equal(root.wallets133.u.doublePacks,0);assert.equal(d.cards[0].unit,'knight');
await assert.rejects(open('u',1,'double',7),e=>e.code==='failed-precondition');
const ac=root.cards144.u;ac.cards[id(8)]={id:id(8),unit:'knight',grades:['Z']};ac.cards[id(9)]={id:id(9),unit:'knight',grades:['Z']};
const options=ownedGradeOptions(ac.cards,'knight');assert.equal(options[0].grades[0],'Z');assert.equal(options[0].count,2);assert(options[0].factor>options[1].factor);
const selected=await req('u',{action:'selectGrade',unit:'knight',cardId:d.cards[0].id});assert.deepEqual(selected.grades.knight,d.cards[0].grades);
await assert.rejects(req('u',{action:'selectGrade',unit:'promise1',cardId:a.cards[0].id}),e=>e.code==='permission-denied');
await buy('u',1,'regular',10);await open('u',1,'regular',11);assert.deepEqual(root.cardGrades144.u.knight,d.cards[0].grades);
for(const [kind,n] of [['regular',1],['double',5]]){let doubles=0;for(let i=0;i<100;i++){let k=0;const grades=rollGrades(()=>++k===3?i:0,kind);if(grades.length===2)doubles++;}assert.equal(doubles,n);assert.equal(makePack(()=>0,kind).cards.length,1);}
// Old committed multi-card result remains recoverable without charging or changing cards.
ac.openings[id(12)]={ids:[d.cards[0].id,id(8),id(9)]}; // refresh reference after REST transaction cloning
root.cards144.u.openings[id(12)]={ids:[d.cards[0].id,id(8),id(9)]};assert.equal((await open('u',1,'regular',12)).cards.length,3);
await assert.rejects(req('u',{action:'repair'}),e=>e.code==='permission-denied');
assert.equal((await worker.fetch(new Request('https://test/wallet',{method:'POST',body:'{}'}),{})).status,401);
assert.equal((await worker.fetch(new Request('https://test/wallet',{method:'POST',headers:{Origin:'https://malicious.test'},body:'{}'}),{})).status,403);
assert.deepEqual(await (await worker.fetch(new Request('https://test/health'),{})).json(),{version:'v151',backend:'workers-free',configured:false});
console.log('PASS: one/ten card counts, 1%/5% rolls, purchase pricing, distinct inventories, idempotency, old opening recovery, selected grades, ownership rejection, quantities, serials, free worker authentication and CORS.');
