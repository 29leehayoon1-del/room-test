import {supabase} from './supabase-client.js?v=1';

const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const retryable=e=>['unavailable','aborted','deadline-exceeded'].includes(String(e?.code||''))||[408,425,429,500,502,503,504].includes(Number(e?.details?.httpStatus));

async function invokeWallet(data){
 const {data:result,error}=await supabase.functions.invoke('wallet',{body:data});
 if(error){
  let payload=null;
  try{payload=await error.context?.clone?.().json();}catch{}
  const info=payload?.error||{};
  throw Object.assign(new Error(info.message||error.message||'Supabase wallet request failed.'),{
   code:info.code||error.code||'unavailable',
   details:info.details||{}
  });
 }
 if(!result?.data)throw Object.assign(new Error('Supabase wallet returned an incomplete response.'),{code:'data-loss'});
 return result;
}

export function createFreeWallet(auth){
 return async data=>{
  if(!auth.currentUser)throw Object.assign(Error('Sign in first.'),{code:'unauthenticated'});
  // Purchase and opening request IDs are stable, so retrying cannot charge or grant twice.
  const retrySafe=['open','buy'].includes(data?.action)&&typeof data?.id==='string';
  const maxAttempts=retrySafe?4:1;
  for(let attempt=1;attempt<=maxAttempts;attempt++){
   try{return await invokeWallet(data);}
   catch(error){
    if(retrySafe&&attempt<maxAttempts&&retryable(error)){
     await pause(350*2**(attempt-1));
     continue;
    }
    if(retrySafe)error.details={...(error.details||{}),requestId:data.id,attempts:attempt};
    throw error;
   }
  }
  throw Object.assign(Error('Supabase wallet request failed after retries.'),{code:'unavailable'});
 };
}
