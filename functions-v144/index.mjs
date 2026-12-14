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

import {getAuth} from 'firebase-admin/auth';
import {defineSecret} from 'firebase-functions/params';
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';

const teamVaultKey=defineSecret('TEAM_PASSWORD_VAULT_KEY');
function vaultKeyBytes(){
 const key=Buffer.from(teamVaultKey.value().trim(),'base64');
 if(key.length!==32)throw new HttpsError('failed-precondition','TEAM_PASSWORD_VAULT_KEY must be a base64-encoded 32-byte key.');
 return key;
}
function encryptTeamPassword(password){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',vaultKeyBytes(),iv);
 const ciphertext=Buffer.concat([cipher.update(password,'utf8'),cipher.final()]);
 return {v:1,iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64'),updatedAt:Date.now()};
}
function decryptTeamPassword(record){
 if(!record||record.v!==1||!record.iv||!record.tag||!record.ciphertext)throw new HttpsError('not-found','This player has not logged in since the team password vault was enabled.');
 try{
  const decipher=createDecipheriv('aes-256-gcm',vaultKeyBytes(),Buffer.from(record.iv,'base64'));
  decipher.setAuthTag(Buffer.from(record.tag,'base64'));
  return Buffer.concat([decipher.update(Buffer.from(record.ciphertext,'base64')),decipher.final()]).toString('utf8');
 }catch(e){
  if(e instanceof HttpsError)throw e;
  console.error('Team password vault decrypt failed',e?.message);
  throw new HttpsError('internal','Could not decrypt this game password. Check the vault key configuration.');
 }
}
export const saveTeamPassword=onCall({...options,secrets:[teamVaultKey]},async request=>{
 const uid=request.auth?.uid;
 if(!uid)throw new HttpsError('unauthenticated','Sign in first.');
 const password=request.data?.password;
 if(typeof password!=='string'||password.length<8||password.length>128)throw new HttpsError('invalid-argument','Invalid game password.');
 const user=await getAuth(app).getUser(uid);
 const email=user.email||'';
 const username=email.endsWith('@room-test.example')?email.slice(0,-'@room-test.example'.length):'';
 if(!/^[a-z0-9_]{3,24}$/.test(username))throw new HttpsError('permission-denied','This is not a Belde game account.');
 const profile=(await db.ref('profiles/'+uid).get()).val();
 if(profile?.username&&profile.username!==username)throw new HttpsError('permission-denied','Account profile does not match the signed-in user.');
 // Verify the submitted value against Firebase Authentication before saving it.
 const verify=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyC6xP26eUy1FIBZuzOqq8hPqi9UjymB0sg',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({email,password,returnSecureToken:false})
 });
 const verified=await verify.json().catch(()=>({}));
 if(!verify.ok||verified.localId!==uid)throw new HttpsError('permission-denied','The supplied password did not verify for this game account.');
 const encrypted=encryptTeamPassword(password);
 await db.ref('teamPasswordVault/'+uid).set({...encrypted,username});
 return {saved:true};
});
export const revealTeamPassword=onCall({...options,secrets:[teamVaultKey]},async request=>{
 const adminUid=request.auth?.uid;
 if(!adminUid)throw new HttpsError('unauthenticated','Sign in as Belde admin.');
 const owner=(await db.ref('adminUid').get()).val();
 if(owner!==adminUid)throw new HttpsError('permission-denied','Only the Belde admin can reveal team game passwords.');
 const authTime=Number(request.auth?.token?.auth_time||0),ageSeconds=Date.now()/1000-authTime;
 if(!authTime||ageSeconds<0||ageSeconds>300)throw new HttpsError('unauthenticated','Admin verification expired. Re-enter the Belde admin password and try again.');
 const targetUid=String(request.data?.targetUid||'');
 if(!/^[A-Za-z0-9_-]{8,128}$/.test(targetUid))throw new HttpsError('invalid-argument','Invalid player account.');
 const profile=(await db.ref('profiles/'+targetUid).get()).val();
 if(!profile?.username)throw new HttpsError('not-found','Player account not found.');
 const record=(await db.ref('teamPasswordVault/'+targetUid).get()).val();
 if(!record)throw new HttpsError('not-found','This player has not logged in since the team password vault was enabled. Ask them to log in again.');
 const password=decryptTeamPassword(record);
 await db.ref('adminAudit').push({actor:adminUid,target:targetUid,action:'reveal-team-game-password',at:Date.now()});
 return {username:profile.username,password};
});

