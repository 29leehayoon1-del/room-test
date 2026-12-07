import {applyPack,openingCards,releaseAdminSerials} from './open-pack.mjs';
import {makePack} from './grade-v144.mjs';
export function randomInt(n){const a=new Uint32Array(1),limit=2**32-(2**32%n);do{crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%n;}
export const VERSION='v148';
export class WalletError extends Error{constructor(code,message){super(message);this.code=code;}}
const fail=(code,message)=>{throw new WalletError(code,message);};
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{20,80}$/.test(id);
const valid=v=>v&&Number.isSafeInteger(v.belde)&&v.belde>=0&&Number.isSafeInteger(v.packs)&&v.packs>=0;
const walletView=v=>({belde:v.belde,packs:v.packs});
// Keep the server snapshot subscribed until the compare-and-swap finishes.
// Transactions may otherwise see a cold local null and abort before reading remote data.
async function warmTransaction(ref,update){let listener;try{
 await new Promise((resolve,reject)=>{listener=()=>resolve();ref.on('value',listener,reject);});
 return await ref.transaction(update,undefined,false);
 }finally{if(listener)ref.off('value',listener);}}
export function purchaseWallet(v,n,id,admin){
 if(!valid(v))return;
 const prior=v.purchaseReceipts148?.[id];if(prior)return prior.count===n?v:undefined;
 if(![1,10].includes(n)||!validId(id)||(!admin&&v.belde<n*10)||!Number.isSafeInteger(v.packs+n))return;
 return {...v,belde:admin?v.belde:v.belde-10*n,packs:v.packs+n,purchaseReceipts148:{...v.purchaseReceipts148,[id]:{count:n}}};
}
export async function walletRequest(db,uid,data,{draw=n=>randomInt(n),now=()=>Date.now(),stage=()=>{}}={}){
 if(!uid)fail('unauthenticated','Sign in first.');
 const action=data?.action,id=data?.id,n=data?.count;
 if(!['init','buy','open','repair','status'].includes(action))fail('invalid-argument','Unknown wallet operation.');
 if(['buy','open'].includes(action)&&!validId(id))fail('invalid-argument','Invalid request ID.');
 if(action==='buy'&&![1,10].includes(n))fail('invalid-argument','Choose one or ten packs.');
 stage('identity');const [profile,adminSnap]=await Promise.all([db.ref('profiles/'+uid).get(),db.ref('adminUid').get()]);
 if(!profile.exists())fail('failed-precondition','Game profile missing. Sign out and back in.');
 const admin=adminSnap.val()===uid;
 const wallet=db.ref('wallets133/'+uid);
 async function recover(){return openingCards((await db.ref('cards144/'+uid).get()).val(),id);}
 if(action==='repair'){
  if(!admin)fail('permission-denied','Administrator only.');
  stage('serial-inspection');const [registry,cards]=await Promise.all([db.ref('promise1Serials').get(),db.ref('cards144/'+uid+'/cards').get()]);
  const candidate={adminUid:uid,promise1Serials:registry.val(),cards144:{[uid]:{cards:cards.val()}}};
  if(releaseAdminSerials(candidate)){stage('serial-transaction');const root=db.ref();await warmTransaction(root,v=>v&&v.adminUid===uid&&releaseAdminSerials(v)?v:undefined);}
  return {version:VERSION,ok:true};
 }
 if(action==='open'){
  stage('opening-recovery');const old=await recover();if(old)return {version:VERSION,cards:old};
  stage('opening-wallet');const v=(await wallet.get()).val();if(!valid(v)||v.packs<1){const again=await recover();if(again)return {version:VERSION,cards:again};fail('failed-precondition','No unopened packs.');}
  // Stable random draw for every retry of this transaction; committed opening wins on subsequent calls.
  const roll=makePack(draw),time=now(),root=db.ref();stage('opening-transaction');const result=await warmTransaction(root,v=>v?applyPack(v,uid,id,roll,time):undefined);
  stage('opening-result');const cards=openingCards(result.snapshot.child('cards144/'+uid).val(),id)||await recover();
  if(!cards)fail('aborted','Opening was not committed. Retry the same opening.');
  return {version:VERSION,cards};
 }
 stage('wallet-read');let v=(await wallet.get()).val();
 if(v==null&&action!=='status'){stage('wallet-initialize');const t=await warmTransaction(wallet,current=>current==null?{belde:100,packs:0}:undefined);v=t.snapshot.val()??(await wallet.get()).val();}
 if(v==null&&action==='status')return {version:VERSION,admin,wallet:null};
 if(!valid(v))fail('failed-precondition','Wallet data is invalid. Existing balance was not changed.');
 if(action==='buy'){
  stage('purchase-transaction');const t=await warmTransaction(wallet,current=>purchaseWallet(current,n,id,admin));v=t.snapshot.val();
  if(v?.purchaseReceipts148?.[id]?.count!==n){if(v?.purchaseReceipts148?.[id])fail('already-exists','Purchase ID was already used for a different quantity.');if(valid(v)&&!admin&&v.belde<n*10)fail('failed-precondition','Insufficient Belde.');fail('aborted','Purchase was not committed. Retry the same request.');}
 }
 return {version:VERSION,admin,wallet:walletView(v)};
}
