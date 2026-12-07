import assert from 'node:assert/strict';
import worker,{restDatabase} from './worker.mjs';
import {walletRequest,randomInt} from './wallet-service-v148.mjs';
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
assert.deepEqual((await req('admin',{action:'buy',id:id(1),count:10})).wallet,{belde:0,packs:10});assert.equal(conflicts,1);
assert.deepEqual((await req('admin',{action:'buy',id:id(1),count:10})).wallet,{belde:0,packs:10});
assert.deepEqual((await req('u',{action:'buy',id:id(2),count:1})).wallet,{belde:90,packs:1});
const a=await req('admin',{action:'open',id:id(3)});assert(a.cards.some(c=>c.admin&&!c.serial));assert.equal(root.wallets133.admin.packs,9);assert(!root.promise1Serials[1]);assert.equal(root.promise1Serials[2],'other');assert.deepEqual(await req('admin',{action:'open',id:id(3)}),a);
const u=await req('u',{action:'open',id:id(4)});assert(u.cards.some(c=>c.serial===1));assert.equal(root.wallets133.u.packs,0);assert.deepEqual(await req('u',{action:'open',id:id(4)}),u);assert.equal(root.wallets133.u.packs,0);
await assert.rejects(req('u',{action:'repair'}),e=>e.code==='permission-denied');
for(let i=0;i<1000;i++){const x=randomInt(100000);assert(x>=0&&x<100000&&Number.isInteger(x));}
assert.equal((await worker.fetch(new Request('https://test/wallet',{method:'POST',body:'{}'}),{})).status,401);
assert.equal((await worker.fetch(new Request('https://test/wallet',{method:'POST',headers:{Origin:'https://malicious.test'},body:'{}'}),{})).status,403);
assert.equal((await worker.fetch(new Request('https://test/wallet',{method:'OPTIONS',headers:{Origin:'https://29leehayoon1-del.github.io'}}),{})).status,204);
assert.deepEqual(await (await worker.fetch(new Request('https://test/health'),{})).json(),{version:'v149',backend:'workers-free',configured:false});
console.log('PASS: REST compare-and-swap conflict recovery, purchase/open idempotency, admin currency and serial exclusion, ordinary serial assignment, random range, authentication rejection, and CORS.');
