import {questView,finishTutorial,claimQuest,recordWave,dailyDateKey,DAILY_REWARD,DAILY_TIME_ZONE,STARTING_BELDE} from './quest-rules-v173.mjs';
import {waveReward} from './wave-reward-v152.mjs';
import {applyBatch,applySelection,openingCards,releaseAdminSerials,starterEligible171,applyStarter171,ensureFirstGrades182} from './open-pack-v152.mjs';
import {makePack,PACK_COST,packField,validKind,NAMES} from './grade-v152.mjs';
export function randomInt(n){const a=new Uint32Array(1),limit=2**32-(2**32%n);do{crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%n;}
export const VERSION='v153';
export class WalletError extends Error{constructor(code,message){super(message);this.code=code;}}
const fail=(code,message)=>{throw new WalletError(code,message);};
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{20,80}$/.test(id);
const valid=v=>v&&Number.isSafeInteger(v.belde)&&v.belde>=0&&Number.isSafeInteger(v.packs)&&v.packs>=0&&Number.isSafeInteger(v.doublePacks??0)&&(v.doublePacks??0)>=0;
const walletView=v=>({belde:v.belde,packs:v.packs,doublePacks:v.doublePacks??0,quest172:{...v.quest172,reached:questView(v).reached},dailyReward173:v.dailyReward173?{...v.dailyReward173}:null});
// Keep the server snapshot subscribed until the compare-and-swap finishes.
// Transactions may otherwise see a cold local null and abort before reading remote data.
async function warmTransaction(ref,update){let listener;try{
 await new Promise((resolve,reject)=>{listener=()=>resolve();ref.on('value',listener,reject);});
 return await ref.transaction(update,undefined,false);
 }finally{if(listener)ref.off('value',listener);}}
export function purchaseWallet(v,n,id,admin,kind='regular'){
 if(!valid(v)||!validKind(kind))return;
 const prior=v.purchaseReceipts148?.[id];if(prior)return prior.count===n&&(prior.kind||'regular')===kind?v:undefined;
 const field=packField(kind),balance=v[field]??0,cost=PACK_COST[kind]*n;
 if((!Number.isSafeInteger(n)||n<1||n>100)||!validId(id)||(!admin&&v.belde<cost)||!Number.isSafeInteger(balance+n))return;
 return {...v,belde:admin?v.belde:v.belde-cost,[field]:balance+n,purchaseReceipts148:{...v.purchaseReceipts148,[id]:{count:n,kind}}};
}
export async function walletRequest(db,uid,data,{draw=n=>randomInt(n),now=()=>Date.now(),stage=()=>{}}={}){
 if(!uid)fail('unauthenticated','Sign in first.');
 const action=data?.action,id=data?.id,n=data?.count??(action==='open'?1:undefined),kind=data?.kind??'regular';
 if(!['init','buy','open','repair','status','selectGrade','beginRun','waveReward','questStatus','finishTutorial','claimQuest','claimDailyReward'].includes(action))fail('invalid-argument','Unknown wallet operation.');
 if(['buy','open'].includes(action)&&!validId(id))fail('invalid-argument','Invalid request ID.');
 if(['buy','open'].includes(action)&&((!Number.isSafeInteger(n)||n<1||n>100)||!validKind(kind)))fail('invalid-argument','Choose 1–100 packs per request and a valid pack type.');
 if(action==='selectGrade'&&(!Object.hasOwn(NAMES,data.unit||'')||typeof data.cardId!=='string'||! /^[a-zA-Z0-9-]{20,90}$/.test(data.cardId)))fail('invalid-argument','Invalid grade selection.');
 stage('identity');const [profile,adminSnap]=await Promise.all([db.ref('profiles/'+uid).get(),db.ref('adminUid').get()]);
 if(!profile.exists())fail('failed-precondition','Game profile missing. Sign out and back in.');
 const admin=adminSnap.val()===uid;
 const wallet=db.ref('wallets133/'+uid);
 if(action==='init'&&starterEligible171(profile.val(),admin)){
  const mark=db.ref('cards144/'+uid+'/starter171');
  if((await mark.get()).val()!==true){stage('starter-grant171');const t=await warmTransaction(db.ref(),v=>v?applyStarter171(v,uid,now()):undefined);if(t.snapshot.child('cards144/'+uid+'/starter171').val()!==true)fail('aborted','Starter cards could not be granted. Retry wallet connection.');}
 }
 if(action==='init'){
  const mark=await db.ref('cards144/'+uid+'/autoGrades182').get();
  if(mark.val()!==true){const owned=await db.ref('cards144/'+uid+'/cards').get();if(owned.exists()){stage('first-grade-migration');await warmTransaction(db.ref(),v=>v?.cards144?.[uid]?ensureFirstGrades182(v,uid):undefined);}}
 }
 async function recover(){return openingCards((await db.ref('cards144/'+uid).get()).val(),id);}
 if(action==='repair'){
  if(!admin)fail('permission-denied','Administrator only.');
  stage('serial-inspection');const [registry,cards]=await Promise.all([db.ref('promise1Serials').get(),db.ref('cards144/'+uid+'/cards').get()]);
  const candidate={adminUid:uid,promise1Serials:registry.val(),cards144:{[uid]:{cards:cards.val()}}};
  if(releaseAdminSerials(candidate)){stage('serial-transaction');const root=db.ref();await warmTransaction(root,v=>v&&v.adminUid===uid&&releaseAdminSerials(v)?v:undefined);}
  return {version:VERSION,ok:true};
 }
 if(action==='selectGrade'){
  stage('grade-selection');const root=db.ref();const t=await warmTransaction(root,v=>v?applySelection(v,uid,data.unit,data.cardId):undefined);
  if(!t.committed)fail('permission-denied','You do not own that card.');
  return {version:VERSION,grades:t.snapshot.child('cardGrades144/'+uid).val()||{}};
 }
 if(action==='open'){
  stage('opening-recovery');const old=await recover();if(old)return {version:VERSION,cards:old};
  stage('opening-wallet');const v=(await wallet.get()).val();if(!valid(v)||(v[packField(kind)]??0)<n){const again=await recover();if(again)return {version:VERSION,cards:again};fail('failed-precondition','Not enough unopened '+kind+' packs.');}
  const rolls=Array.from({length:n},()=>makePack(draw,kind)),time=now(),root=db.ref();stage('opening-transaction');const result=await warmTransaction(root,v=>v?applyBatch(v,uid,id,kind,rolls,time):undefined);
  stage('opening-result');const cards=openingCards(result.snapshot.child('cards144/'+uid).val(),id)||await recover();
  if(!cards)fail('aborted','Opening was not committed. Retry the same opening.');
  return {version:VERSION,cards};
 }
 stage('wallet-read');let v=(await wallet.get()).val();
 if(v==null&&action!=='status'){stage('wallet-initialize');const t=await warmTransaction(wallet,current=>current==null?{belde:STARTING_BELDE,packs:0}:undefined);v=t.snapshot.val()??(await wallet.get()).val();}
 if(v==null&&action==='status')return {version:VERSION,admin,wallet:null};
 if(!valid(v))fail('failed-precondition','Wallet data is invalid. Existing balance was not changed.');
 if(action==='claimDailyReward'){
  const time=now(),today=dailyDateKey(time);let granted=false;
  stage('daily-reward-transaction');
  const t=await warmTransaction(wallet,current=>{
   granted=false;
   if(!valid(current))return;
   if(current.dailyReward173?.date===today)return current;
   if(!Number.isSafeInteger(current.belde+DAILY_REWARD))return;
   granted=true;
   return {...current,belde:current.belde+DAILY_REWARD,dailyReward173:{date:today,claimedAt:time,timeZone:DAILY_TIME_ZONE}};
  });
  const saved=t.snapshot.val();
  if(!t.committed||!valid(saved))fail('aborted','Daily reward could not be saved. Retry the claim.');
  return {version:VERSION,admin,wallet:walletView(saved),dailyReward:{date:today,amount:granted?DAILY_REWARD:0,alreadyClaimed:!granted,timeZone:DAILY_TIME_ZONE}};
 }
 if(action==='questStatus')return {version:VERSION,admin,wallet:walletView(v),quest:questView(v)};
 if(action==='finishTutorial'||action==='claimQuest'){
  stage('quest-transaction');const t=await warmTransaction(wallet,current=>{if(!valid(current))return;const next=action==='finishTutorial'?finishTutorial(current):claimQuest(current,data.quest);return next&&Number.isSafeInteger(next.belde)?next:undefined;});
  if(!t.committed)fail('failed-precondition','Quest is not ready to claim.');const w=t.snapshot.val();return {version:VERSION,admin,wallet:walletView(w),quest:questView(w)};
 }
 if(action==='beginRun'||action==='waveReward'){
  const run=data.run,mode=data.mode,wave=data.wave,kind=data.roomKind,time=now();
  if(!['solo','coop'].includes(mode)||typeof run!=='string'||!/^[-a-zA-Z0-9_]{8,80}$/.test(run)||action==='waveReward'&&!waveReward(wave))fail('invalid-argument','Invalid battle reward request.');
  stage('battle-reward-validation');
  const key=mode==='solo'?'solo-'+run:'coop-'+kind+'-'+run;
  // A committed receipt remains authoritative even when a co-op room has closed.
  const prior=v.rewardRuns152?.[key];
  if(action==='waveReward'&&(mode==='solo'?prior?.claimed>=wave:prior?.paid?.[wave])){
   return {version:VERSION,admin,wallet:walletView(v),earned:0,rewardReceipt180:{run,wave,credited:true,alreadyCredited:true}};
  }
  if(mode==='coop'){
   if(!['public','private'].includes(kind)||action!=='waveReward')fail('invalid-argument','Invalid co-op reward request.');
   const room=(await db.ref((kind==='public'?'publicRoomsV2':'privateRoomsV2')+'/'+run).get()).val();
   if(!room||room.state!=='active'||![room.host,room.guest].includes(uid))fail('permission-denied','Not a participant in this match.');
   const c=room.combat,finish=c?.waveFinishes?.[wave]||c?.waveFinish;
   if(!finish||finish.wave!==wave)fail('failed-precondition','Waiting for the shared wave clear.');
  }else if(!validId(run))fail('invalid-argument','Invalid solo run.');
  let reason='Battle reward could not be saved.',credited=0;stage('battle-reward-transaction');
  const t=await warmTransaction(wallet,current=>{
   credited=0;if(!valid(current))return;const runs={...current.rewardRuns152},old=runs[key];
   if(action==='beginRun'){
    if(old)return current;
    if(current.lastSoloStart152&&time-current.lastSoloStart152<4000){reason='Please retry battle registration.';return;}
    runs[key]={started:time,claimed:0};return {...current,rewardRuns152:runs,activeSolo152:key,lastSoloStart152:time};
   }
   const entry=old||{started:time,claimed:0,paid:{}};
   if(mode==='solo'){
    if(!old){reason='Solo run not registered.';return;}
    if(wave<=entry.claimed)return current;
    if(current.activeSolo152!==key||wave!==entry.claimed+1||time-(entry.lastClaimAt||entry.started)<1000){reason='Solo waves must be cleared in order.';return;}
   }else if(entry.paid?.[wave])return current;
   const amount=waveReward(wave);if(!Number.isSafeInteger(current.belde+amount))return;
   runs[key]=mode==='solo'?{...entry,claimed:wave,lastClaimAt:time}:{...entry,paid:{...entry.paid,[wave]:true}};
   credited=amount;return recordWave({...current,belde:current.belde+amount,rewardRuns152:runs},wave);
  });
  if(!t.committed)fail('failed-precondition',reason);
  return {version:VERSION,admin,wallet:walletView(t.snapshot.val()),earned:credited,...(action==='waveReward'?{rewardReceipt180:{run,wave,credited:true,alreadyCredited:credited===0}}:{})};
 }
 if(action==='buy'){
  stage('purchase-transaction');const t=await warmTransaction(wallet,current=>purchaseWallet(current,n,id,admin,kind));v=t.snapshot.val();
  if(v?.purchaseReceipts148?.[id]?.count!==n||(v?.purchaseReceipts148?.[id]?.kind||'regular')!==kind){if(v?.purchaseReceipts148?.[id])fail('already-exists','Purchase ID was already used for a different quantity.');if(valid(v)&&!admin&&v.belde<n*PACK_COST[kind])fail('failed-precondition','Insufficient Belde.');fail('aborted','Purchase was not committed. Retry the same request.');}
 }
 return {version:VERSION,admin,wallet:walletView(v)};
}
