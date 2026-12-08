import {WALLET_URL} from './free-wallet-config-v149.js?v=181';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const retryableStatus=status=>[408,425,429,500,502,503,504].includes(status);
async function diagnosticRequest(url,init={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
 try{
  const response=await fetch(url,{...init,cache:'no-store',signal:controller.signal});
  let body=null;try{body=await response.json();}catch{}
  return {status:response.status,body};
 }catch(error){
  return {error:error?.name||'Error',message:String(error?.message||error)};
 }finally{clearTimeout(timer);}
}
async function diagnoseWorker(token){
 const origin=typeof location!=='undefined'?location.origin:'unknown';
 const online=typeof navigator!=='undefined'?navigator.onLine:null;
 const health=await diagnosticRequest(WALLET_URL+'/health?diag='+Date.now());
 const post=await diagnosticRequest(WALLET_URL+'/wallet',{
  method:'POST',
  headers:{'Content-Type':'application/json',Authorization:'Bearer diagnostic-invalid-token'},
  body:'{}'
 });
 const auth=await diagnosticRequest(WALLET_URL+'/debug-auth',{
  method:'POST',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:'{}'
 });
 return {
  origin,online,
  health:health.error?health:{status:health.status,version:health.body?.version??null,configured:health.body?.configured??null},
  post:post.error?post:{status:post.status,code:post.body?.error?.code??null,message:post.body?.error?.message??null},
  auth:auth.error?auth:{status:auth.status,ok:auth.body?.ok??false,code:auth.body?.error?.code??null,stage:auth.body?.error?.details?.stage??null,message:auth.body?.error?.message??null}
 };
}
export function createFreeWallet(auth){return async data=>{
 if(!WALLET_URL)throw Object.assign(Error('Free wallet not configured. Run bash deploy-free-v149.sh first.'),{code:'failed-precondition'});
 const user=auth.currentUser;if(!user)throw Object.assign(Error('Sign in first.'),{code:'unauthenticated'});
 // Open and buy are idempotent: retries reuse the same request ID and cannot double-charge.
 const requestId=typeof data?.id==='string'?data.id:null;
 const retrySafe=['open','buy'].includes(data?.action)&&!!requestId;
 const maxAttempts=retrySafe?4:1;
 const token=await user.getIdToken();
 for(let attempt=1;attempt<=maxAttempts;attempt++){
  let response;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
   response=await fetch(WALLET_URL+'/wallet',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify(data),
    signal:controller.signal
   });
  }catch(error){
   if(attempt<maxAttempts){await pause(350*2**(attempt-1));continue;}
   const diagnostic=await diagnoseWorker(token);
   throw Object.assign(Error('Network connection to the free Worker failed after '+attempt+' attempts ('+(error?.name||'NetworkError')+': '+String(error?.message||'no browser message')+').'),{
    code:'unavailable',
    details:{
     requestId,attempts:attempt,networkError:error?.name||'NetworkError',
     networkMessage:String(error?.message||''),requestUrl:WALLET_URL+'/wallet',diagnostic
    }
   });
  }finally{clearTimeout(timeout);}
  let result;
  try{result=await response.json();}
  catch(error){
   if(retrySafe&&attempt<maxAttempts&&retryableStatus(response.status)){await pause(350*2**(attempt-1));continue;}
   throw Object.assign(Error('Worker returned a non-JSON response (HTTP '+response.status+').'),{
    code:'unavailable',details:{requestId,attempts:attempt,httpStatus:response.status}
   });
  }
  if(!response.ok||result.error){
   const e=result.error||{};
   const shouldRetry=retrySafe&&attempt<maxAttempts&&(retryableStatus(response.status)||['unavailable','aborted'].includes(e.code));
   if(shouldRetry){await pause(350*2**(attempt-1));continue;}
   throw Object.assign(Error(e.message||'Free wallet request failed (HTTP '+response.status+').'),{
    code:e.code||'unavailable',
    details:{...(e.details||{}),...(retrySafe?{requestId,attempts:attempt}:{}),httpStatus:response.status}
   });
  }
  return result;
 }
 throw Object.assign(Error('Free wallet request failed after retries.'),{code:'unavailable',details:{requestId,attempts:maxAttempts}});
};}
