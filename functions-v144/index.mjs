import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {initializeApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {randomInt} from 'node:crypto';
import {makePack} from './grade-v144.mjs';
import {applyPack} from './open-pack.mjs';
initializeApp();
export const openArenaPack144=onCall({region:'us-central1',maxInstances:5},async request=>{
 const uid=request.auth?.uid,id=request.data?.id;
 if(!uid)throw new HttpsError('unauthenticated','Sign in first.');
 if(typeof id!=='string'||!/^[a-zA-Z0-9-]{20,80}$/.test(id))throw new HttpsError('invalid-argument','Invalid opening ID.');
 // Generate exactly once outside the retrying transaction. Clients never supply rewards.
 const roll=makePack(n=>randomInt(n));let reason='No unopened packs.';const time=Date.now();
 const rootRef=getDatabase().ref();await rootRef.get();
 const result=await rootRef.transaction(root=>applyPack(root,uid,id,roll,time),undefined,false);
 if(!result.committed)throw new HttpsError('failed-precondition',reason);
 const account=result.snapshot.child('cards144/'+uid).val();const opening=account.openings[id];return {cards:opening.ids.map(k=>account.cards[k])};
});
