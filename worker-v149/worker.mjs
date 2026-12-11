import {walletRequest,WalletError,VERSION} from './wallet-service-v153.mjs';
import {DAILY_REWARD,QUEST_REWARD,STARTING_BELDE} from './quest-rules-v173.mjs';
import {waveReward} from './wave-reward-v152.mjs';
const PROJECT='room-test-98837',DB='https://room-test-98837-default-rtdb.firebaseio.com',API_KEY='AIzaSyC6xP26eUy1FIBZuzOqq8hPqi9UjymB0sg';
const ALLOWED_ORIGINS = new Set([
  'https://29leehayoon1-del.github.io',
  'https://belde.vercel.app'
]);
const utf8=new TextEncoder();
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const encode=v=>b64url(utf8.encode(JSON.stringify(v)));
const decode=v=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
let oauthCache=null;
async function googleToken(env){
 if(oauthCache&&oauthCache.until>Date.now()+60000)return oauthCache.token;
 return (async()=>{
  const sa=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT||'null');if(!sa||sa.project_id!==PROJECT||!sa.client_email||!sa.private_key)throw Error('Missing or wrong-project service account');
  const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const iat=Math.floor(Date.now()/1000),aud='https://oauth2.googleapis.com/token';
  const body=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:sa.client_email,scope:'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',aud,iat,exp:iat+3600});
  const assertion=body+'.'+b64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,utf8.encode(body))));
  const res=await fetch(aud,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
  if(!res.ok)throw Error('Google service account authentication failed: '+res.status);
  const j=await res.json();if(!j.access_token)throw Error('Google returned no access token');oauthCache={token:j.access_token,until:Date.now()+Number(j.expires_in||3600)*1000};return oauthCache.token;
 })();
}
export async function verifyUser(request){
 const token=request.headers.get('Authorization')?.match(/^Bearer ([\w.-]+)$/)?.[1];if(!token||token.length>8192)throw new WalletError('unauthenticated','Sign in first.');
 let claims;try{claims=decode(token.split('.')[1]);}catch{throw new WalletError('unauthenticated','Invalid sign-in token.');}
 if(claims.aud!==PROJECT||claims.iss!==`https://securetoken.google.com/${PROJECT}`||!claims.sub||typeof claims.sub!=='string'||claims.sub.length>128||claims.exp<=Date.now()/1000)throw new WalletError('unauthenticated','Sign in again.');
 // The Firebase Auth service verifies the actual ID token, not the untrusted decoded claims above.
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+API_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})});
 if(!r.ok)throw new WalletError(r.status===400||r.status===401?'unauthenticated':'unavailable','Firebase sign-in verification failed. Sign in again or retry.');
 const u=(await r.json()).users?.[0];if(!u||u.disabled||u.localId!==claims.sub||Number(u.validSince||0)>Number(claims.auth_time||0))throw new WalletError('unauthenticated','Account session expired. Sign in again.');return u.localId;
}
const getAt=(v,p)=>p.split('/').filter(Boolean).reduce((a,k)=>a?.[k],v)??null;
const snap=v=>({val:()=>v,exists:()=>v!=null,child:p=>snap(getAt(v,p))});
export function restDatabase(token,{fetcher=fetch,base=DB,maxAttempts=5}={}){
 return {ref(path=''){
  const url=base+'/'+path.split('/').filter(Boolean).map(encodeURIComponent).join('/')+'.json';
  const headers={Authorization:'Bearer '+token};
  async function read(etag=false){const r=await fetcher(url,{headers:{...headers,...(etag?{'X-Firebase-ETag':'true'}:{})}});if(!r.ok)throw Error('Database read failed: '+r.status);const tag=r.headers.get('etag');if(etag&&!tag)throw Error('Database did not return transaction ETag');return {value:await r.json(),tag};}
  return {get:async()=>snap((await read()).value),on(_event,cb){cb();},off(){},async transaction(fn){
   for(let i=0;i<maxAttempts;i++){
    const {value,tag}=await read(true);const next=fn(value);if(next===undefined)return {committed:false,snapshot:snap((await read()).value)};
    const res=await fetcher(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json','If-Match':tag},body:JSON.stringify(next)});
    if(res.status===412){await res.body?.cancel();continue;}
    if(!res.ok)throw Error('Database transaction failed: '+res.status);
    await res.body?.cancel();return {committed:true,snapshot:snap(next)};
   }
   throw new WalletError('aborted','Database is busy. Retry the same request.');
  }};
 }};
}
const baseCors={'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store','Vary':'Origin'};
export default {async fetch(request,env){
 const origin=request.headers.get('Origin');
 const cors={...baseCors};
 if(ALLOWED_ORIGINS.has(origin))
   cors['Access-Control-Allow-Origin']=origin;
 const reply=(obj,status=200)=>new Response(
   JSON.stringify(obj),
   {status,headers:{...cors,'Content-Type':'application/json'}}
 );
 if(origin&&!ALLOWED_ORIGINS.has(origin))
   return reply({error:{code:'permission-denied',message:'Origin not allowed.'}},403);
 const path=new URL(request.url).pathname;if(path==='/health'&&request.method==='GET')return reply({version:'v153',backend:'workers-free',wave20:true,starter171:true,quest172:true,quest173:true,dailyReward173:DAILY_REWARD,rewardReceipt180:true,autoGrades182:true,questReward178:QUEST_REWARD,startingBelde178:STARTING_BELDE,waveReward178:[waveReward(1),waveReward(15)],dailyResetTimeZone:'America/Los_Angeles',packBatch172:true,configured:!!env.FIREBASE_SERVICE_ACCOUNT});
 const authDiagnostic=path==='/debug-auth';
 if(path!=='/wallet'&&!authDiagnostic)return reply({error:{code:'not-found',message:'Unknown route.'}},404);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});if(request.method!=='POST')return reply({error:{code:'invalid-argument',message:'POST required.'}},405);
 let stage='authentication';try{
  const uid=await verifyUser(request);if(authDiagnostic)return reply({ok:true,version:VERSION,auth:'verified'});stage='request';const raw=await request.text();if(raw.length>4096)throw new WalletError('invalid-argument','Request too large.');let data;try{data=JSON.parse(raw);}catch{throw new WalletError('invalid-argument','Invalid JSON.');}
  stage='service-account';const db=restDatabase(await googleToken(env));const result=await walletRequest(db,uid,data,{stage:s=>{stage=s;}});return reply({data:result});
 }catch(e){const expected=e instanceof WalletError;const code=expected?e.code:'unavailable';if(!expected)console.error('Wallet error',stage,String(e.message).slice(0,200));return reply({error:{code,message:expected?e.message:`Free wallet could not complete ${stage}. Retry the same request.`,details:{version:VERSION,stage}}},code==='unauthenticated'?401:code==='permission-denied'?403:expected?400:503);}
}};
