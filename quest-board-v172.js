import {QUESTS,questView} from './quest-rules-v172.mjs';
export function createQuestBoard({db,ref,onValue,callWallet}){
 const $=id=>document.getElementById(id),bar=$('questBar172'),title=$('questTitle172'),progress=$('questProgress172'),claim=$('questClaim172'),note=$('questNote172');
 let uid=null,off=null,epoch=0,wallet=null,own=false,busy=false;
 function paint(){if(!wallet){title.textContent='Loading quests…';progress.textContent='';claim.disabled=true;bar.dataset.ready='false';return;}const q=questView(wallet),c=q.current;title.textContent=c?.label||'All quests complete';progress.textContent=c?(c.id==='tutorial'?'Complete the guide':`Highest wave ${q.reached} / ${c.wave}`):'All 11 rewards earned';claim.textContent=c?'Claim +100':'Complete';claim.disabled=!own||busy||!q.ready;bar.dataset.ready=String(own&&q.ready);bar.dataset.done=String(!c);$('questCount172').textContent=`${QUESTS.filter(x=>q.claimed[x.id]).length} / ${QUESTS.length}`;}
 claim.onclick=async()=>{if(busy||!own||!wallet)return;const q=questView(wallet);if(!q.ready)return;const e=epoch;busy=true;paint();try{const r=await callWallet({action:'claimQuest',quest:q.current.id});if(e!==epoch)return;wallet=r.data.wallet;note.textContent='+100 Belde';}catch(err){if(e===epoch)note.textContent=err.message||'Could not claim. Try again.';}finally{if(e===epoch){busy=false;paint();}}};
 function clear(){epoch++;off?.();off=null;uid=null;wallet=null;own=false;busy=false;note.textContent='';paint();}
 function open(id,canClaim){clear();uid=id;own=canClaim;const e=epoch;off=onValue(ref(db,'wallets133/'+id),s=>{if(e===epoch){wallet=s.val();paint();}},()=>{if(e===epoch)note.textContent='Quest connection unavailable.';});}
 return {open,clear};
}
