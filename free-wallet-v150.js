const WALLET_URL = 'https://summoning-arena-wallet.summoning-arena-belde.workers.dev';
export function createFreeWallet(auth){return async data=>{
 if(!WALLET_URL)throw Object.assign(Error('Free wallet not configured. Run bash deploy-free-v149.sh first.'),{code:'failed-precondition'});
 const user=auth.currentUser;if(!user)throw Object.assign(Error('Sign in first.'),{code:'unauthenticated'});
 let r;try{r=await fetch(WALLET_URL+'/wallet',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify(data)});}catch{throw Object.assign(Error('Free wallet is unreachable. Retry the same request.'),{code:'unavailable'});}
 let j;try{j=await r.json();}catch{throw Object.assign(Error('Free wallet returned an invalid response. Retry the same request.'),{code:'unavailable'});}
 if(!r.ok||j.error){const e=j.error||{};throw Object.assign(Error(e.message||'Free wallet request failed.'),{code:e.code||'unavailable',details:e.details});}return j;
};}
