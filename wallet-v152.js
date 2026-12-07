import {PACK_COST,packField} from './grade-v152.mjs';
const valid=v=>v&&Number.isSafeInteger(v.belde)&&v.belde>=0&&Number.isSafeInteger(v.packs)&&v.packs>=0&&Number.isSafeInteger(v.doublePacks??0)&&(v.doublePacks??0)>=0;
export function walletError148(e){const code=String(e?.code||'unknown').replace(/^functions\//,'');const stage=e?.details?.stage;return stage?`${e.message} [${code}; ${stage}]`:[ 'internal','not-found','unavailable','deadline-exceeded'].includes(code)?`Server did not return a usable response (${code}). Check the free Worker deployment; retry preserves the request ID.`:`${e?.message||'Wallet request failed'} [${code}]`;}
export function createWallet({db,ref,get,onValue,callWallet,refreshAuth=async()=>{},cardShop}){
 const $=id=>document.getElementById(id);let uid=null,stop=null,token=0,amount=null,busy=false,owned=false,unlimited=false,localAdmin=false;
 const notice=$('walletNotice133'),retry=$('retryWallet146');
 const key=()=>`arena-buy148-pending:${uid}`;let memoryPending=null;
 function pending(){try{return JSON.parse(localStorage.getItem(key())||'null')||memoryPending;}catch{return memoryPending;}}
 function persist(v){memoryPending=v;try{if(v)localStorage.setItem(key(),JSON.stringify(v));else localStorage.removeItem(key());}catch{}}
 function paint(){ $('beldeBalance133').textContent=unlimited?'∞':amount?.belde??'—';$('packCount133').textContent=amount?.packs??'—';$('doubleCount151').textContent=amount?(amount.doublePacks??0):'—';cardShop.setPacks({regular:amount?.packs??0,double:amount?.doublePacks??0});const p=owned&&uid?pending():null;for(const kind of ['regular','double'])for(const n of [1,10])$(kind==='regular'?'buyPack'+n+'133':'buyDouble'+n+'151').disabled=!owned||busy||!amount||!!p||(!unlimited&&amount.belde<PACK_COST[kind]*n); }
 function status(msg='',canRetry=false){notice.textContent=msg;retry.hidden=!canRetry;retry.textContent=owned&&uid&&pending()?'Retry pending purchase':'Retry wallet connection';}
 function clear(){token++;stop?.();stop=null;cardShop.clear();uid=null;amount=null;busy=false;owned=false;unlimited=false;localAdmin=false;memoryPending=null;paint();status();}
 function accept(r){if(r?.data?.version!=='v151'||!valid(r.data.wallet))throw Error('Unexpected wallet server response. Check the free Worker configuration.');amount=r.data.wallet;unlimited=r.data.admin===true;}
 async function open(id,canBuy,isAdmin=false){clear();uid=id;owned=canBuy;localAdmin=canBuy&&isAdmin===true;unlimited=localAdmin;const t=token,r=ref(db,'wallets133/'+id);cardShop.connect(id,canBuy,localAdmin);busy=true;paint();status('Connecting wallet…');
  try{if(canBuy){await refreshAuth();if(t!==token)return;const res=await callWallet({action:'init'});if(t!==token)return;accept(res);}else{const snap=await get(r);if(t!==token)return;amount=valid(snap.val())?snap.val():null;}
   busy=false;paint();status(pending()&&owned?'Unfinished purchase. Retry to recover it.':amount?'':'No wallet yet.',!!(pending()&&owned));
   stop=onValue(r,snap=>{if(t!==token)return;if(valid(snap.val())){amount=snap.val();paint();}},e=>{if(t===token)status('Live wallet sync unavailable. Retry to refresh balance: '+walletError148(e),true);});
  }catch(e){if(t===token){busy=false;paint();status(walletError148(e),true);}}
 }
 async function purchase(n,kind='regular'){if(!uid||!owned||busy)return;let p=pending();if(!p){if(!amount||(!unlimited&&amount.belde<PACK_COST[kind]*n))return;p={id:crypto.randomUUID(),count:n,kind};persist(p);}const t=token;busy=true;paint();status('Purchasing pack…');try{const r=await callWallet({action:'buy',id:p.id,count:p.count,kind:p.kind||'regular'});if(t!==token)return;accept(r);persist(null);paint();status('Purchased '+p.count+' pack'+(p.count===1?'':'s')+'.');cardShop.afterPurchase(p.kind||'regular',p.count);}catch(e){if(t!==token)return;const code=String(e?.code||'');if(/failed-precondition|invalid-argument|already-exists/.test(code)&&e?.details?.version==='v151')persist(null);status(walletError148(e),true);}finally{if(t===token){busy=false;paint();}}}
 retry.onclick=()=>{if(!uid||busy)return;if(owned&&pending())return purchase(pending().count,pending().kind||'regular');else return open(uid,owned,localAdmin);};for(const n of [1,10]){ $('buyPack'+n+'133').onclick=()=>purchase(n,'regular');$('buyDouble'+n+'151').onclick=()=>purchase(n,'double');}paint();return {open,clear};
}
