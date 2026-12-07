import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {initializeApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {walletRequest,WalletError,VERSION} from './wallet-service-v148.mjs';
const app=initializeApp({databaseURL:'https://room-test-98837-default-rtdb.firebaseio.com'});
const db=getDatabase(app);
const options={region:'us-central1',maxInstances:5,timeoutSeconds:60};
async function handle(request,data){let step='start';try{return await walletRequest(db,request.auth?.uid,data,{stage:s=>{step=s;}});}catch(e){
 if(e instanceof WalletError)throw new HttpsError(e.code,e.message,{version:VERSION,stage:step});
 console.error('arenaWallet148 failed',{stage:step,code:e?.code,message:e?.message,stack:e?.stack});
 throw new HttpsError('unavailable',`Wallet server ${VERSION} could not complete ${step}. Retry the same request.`,{version:VERSION,stage:step});
}}
export const arenaWallet148=onCall(options,r=>handle(r,r.data));
// Retain existing function names for older clients recovering already purchased packs.
export const openArenaPack144=onCall(options,r=>handle(r,{...r.data,action:'open'}));
export const repairArenaAdmin147=onCall(options,r=>handle(r,{action:'repair'}));
