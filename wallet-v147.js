export const STARTER_BELDE=100;
export function buyPack(wallet,n,unlimited=false){if(!wallet||![1,10].includes(n)||!Number.isSafeInteger(wallet.belde)||!Number.isSafeInteger(wallet.packs)||wallet.packs<0||(!unlimited&&wallet.belde<n*10))return;return {belde:unlimited?wallet.belde:wallet.belde-n*10,packs:wallet.packs+n};}
const denied=e=>/permission.denied/i.test(String(e?.code)+' '+String(e?.message));
const valid=v=>v&&Number.isSafeInteger(v.belde)&&v.belde>=0&&Number.isSafeInteger(v.packs)&&v.packs>=0;
export function createWallet({db,ref,get,onValue,runTransaction,refreshAuth=async()=>{},cardShop}){
 const $=id=>document.getElementById(id);let uid=null,stop=null,token=0,amount=null,busy=false,owned=false,unlimited=false;
 const notice=$('walletNotice133'),retry=$('retryWallet146');
 function paint(){ $('beldeBalance133').textContent=unlimited?'∞':amount?.belde??'—';$('packCount133').textContent=amount?.packs??'—';cardShop.setPacks(amount?.packs??0);for(const n of [1,10])$('buyPack'+n+'133').disabled=!owned||busy||!amount||(!unlimited&&amount.belde<10*n); }
 function status(msg='',canRetry=false){notice.textContent=msg;retry.hidden=!canRetry;}
 function failure(e,step){amount=null;busy=false;status(denied(e)?`Wallet ${step} denied by Firebase (room-test-98837). Deploy the database rules to that project, then retry.`:`Wallet ${step} failed: ${e?.message||e}`,true);paint();}
 function clear(){token++;stop?.();stop=null;cardShop.clear();uid=null;amount=null;busy=false;owned=false;unlimited=false;paint();status();}
 async function open(id,canBuy,isAdmin=false){clear();uid=id;owned=canBuy;unlimited=canBuy&&isAdmin===true;const t=token,r=ref(db,'wallets133/'+id);cardShop.connect(id,canBuy,unlimited);busy=true;paint();status('Connecting wallet…');let step='read';
  try{let s;try{s=await get(r);}catch(e){if(!denied(e))throw e;await refreshAuth();if(t!==token)return;s=await get(r);}if(t!==token)return;
   if(!s.exists()&&canBuy){step='initialization';const result=await runTransaction(r,v=>v==null?{belde:STARTER_BELDE,packs:0}:undefined,{applyLocally:false});if(t!==token)return;s=result.snapshot;if(!s.exists())s=await get(r);if(t!==token)return;}
   amount=valid(s.val())?s.val():null;busy=false;paint();status(amount?'':canBuy?'Wallet data unavailable. Retry connection.':'This player has no wallet yet.',canBuy&&!amount);
   stop=onValue(r,snap=>{if(t!==token)return;const value=snap.val();amount=valid(value)?value:null;paint();if(!busy)status(amount?'':owned?'Wallet data unavailable. Retry connection.':'This player has no wallet yet.',owned&&!amount);},e=>{if(t===token)failure(e,'subscription');});
  }catch(e){if(t===token)failure(e,step);}
 }
 async function purchase(n){if(!uid||!owned||busy||!amount||(!unlimited&&amount.belde<10*n))return;const t=token;busy=true;paint();try{const r=await runTransaction(ref(db,'wallets133/'+uid),v=>buyPack(v,n,unlimited),{applyLocally:false});if(t===token){if(r.committed){amount=r.snapshot.val();paint();cardShop.afterPurchase();}status(r.committed?'Purchased '+n+' pack'+(n===1?'':'s')+'.':'Insufficient Belde.');}}catch(e){if(t===token){if(denied(e))failure(e,'purchase');else status('Purchase failed: '+e.message,true);}}finally{if(t===token){busy=false;paint();}}}
 retry.onclick=()=>{if(uid&&!busy)open(uid,owned,unlimited);};for(const n of [1,10])$('buyPack'+n+'133').onclick=()=>purchase(n);paint();return {open,clear};
}
