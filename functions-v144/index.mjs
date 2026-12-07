import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {initializeApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {randomInt} from 'node:crypto';
import {makePack} from './grade-v144.mjs';
import {applyPack,openingCards,releaseAdminSerials} from './open-pack.mjs';
const app=initializeApp({databaseURL:'https://room-test-98837-default-rtdb.firebaseio.com'});
const db=getDatabase(app);
const options={region:'us-central1',maxInstances:5,timeoutSeconds:60};
const logFailure=(step,error)=>console.error('cards147',step,{code:error?.code,message:error?.message,stack:error?.stack});
async function recover(uid,id){const snap=await db.ref('cards144/'+uid).get();return openingCards(snap.val(),id);}
export const openArenaPack144=onCall(options,async request=>{
 const uid=request.auth?.uid,id=request.data?.id;
 if(!uid)throw new HttpsError('unauthenticated','Sign in first.');
 if(typeof id!=='string'||!/^[a-zA-Z0-9-]{20,80}$/.test(id))throw new HttpsError('invalid-argument','Invalid opening ID.');
 let step='recover';
 try{
  const existing=await recover(uid,id);if(existing)return {cards:existing};
  step='profile';const profile=await db.ref('profiles/'+uid).get();if(!profile.exists())throw new HttpsError('failed-precondition','Game profile is missing. Sign in again.');
  step='wallet';const wallet=(await db.ref('wallets133/'+uid).get()).val();if(!Number.isSafeInteger(wallet?.packs)||wallet.packs<1){const found=await recover(uid,id);if(found)return {cards:found};throw new HttpsError('failed-precondition','No unopened packs.');}
  // The transaction atomically consumes one pack, allocates a serial and saves the cards.
  // Reuse the same random draw on transaction retries; existing opening IDs always win.
  const roll=makePack(n=>randomInt(n)),time=Date.now();step='root-read';const rootRef=db.ref();await rootRef.get();
  step='transaction';const result=await rootRef.transaction(root=>root==null?root:applyPack(root,uid,id,roll,time),undefined,false);
  step='result';const cards=openingCards(result.snapshot.child('cards144/'+uid).val(),id)||await recover(uid,id);
  if(cards)return {cards};
  if(!result.committed)throw new HttpsError('failed-precondition','Opening was not committed. Check your unopened pack balance and retry the same opening.');
  throw new Error('Committed transaction missing opening record');
 }catch(error){
  if(error instanceof HttpsError)throw error;
  logFailure(step,error);
  try{const cards=await recover(uid,id);if(cards)return {cards};}catch(e){logFailure('recovery',e);}
  throw new HttpsError('unavailable',`Pack server could not complete ${step}. Retry the same opening. If it repeats, check the Firebase function logs.`,{stage:step});
 }
});
// Admin identity comes exclusively from the database, never the browser.
export const repairArenaAdmin147=onCall(options,async request=>{
 const uid=request.auth?.uid;if(!uid)throw new HttpsError('unauthenticated','Sign in first.');
 try{
  const admin=(await db.ref('adminUid').get()).val();if(admin!==uid)throw new HttpsError('permission-denied','Administrator only.');
  const root=db.ref();await root.get();
  await root.transaction(v=>{if(v==null)return v;if(v.adminUid!==uid)return;return releaseAdminSerials(v)?v:undefined;},undefined,false);
  return {ok:true};
 }catch(error){if(error instanceof HttpsError)throw error;logFailure('admin-repair',error);throw new HttpsError('unavailable','Admin serial cleanup could not finish. Retry after reconnecting.');}
});
