import {QUESTS,questView,dailyDateKey,DAILY_REWARD,DAILY_TIME_ZONE,QUEST_REWARD} from './quest-rules-v173.mjs?v=178';
export function createQuestBoard({db,ref,onValue,callWallet}){
 const $=id=>document.getElementById(id),
 bar=$('questBar172'),title=$('questTitle172'),progress=$('questProgress172'),claim=$('questClaim172'),note=$('questNote172'),
 dailyTitle=$('dailyRewardStatus173'),dailyReset=$('dailyRewardReset173'),dailyClaim=$('dailyRewardClaim173'),dailyNote=$('dailyRewardNote173');
 let uid=null,off=null,epoch=0,wallet=null,own=false,busy=false,dailyBusy=false,clock=null;
 const zoneLabel=DAILY_TIME_ZONE==='America/Los_Angeles'?'Pacific Time':DAILY_TIME_ZONE;
 function paintDaily(){
  const claimed=wallet?.dailyReward173?.date===dailyDateKey();
  dailyTitle.textContent=claimed?'Daily reward claimed':DAILY_REWARD+' Belde available';
  dailyReset.textContent='Resets at 12:00 AM '+zoneLabel;
  dailyClaim.textContent=claimed?'Claimed':'Claim +'+DAILY_REWARD;
  dailyClaim.disabled=!own||dailyBusy||!wallet||claimed;
  dailyClaim.dataset.claimed=String(claimed);
  if(!wallet)dailyNote.textContent='Loading daily reward…';
 }
 function paint(){
  if(!wallet){
   title.textContent='Loading quests…';progress.textContent='';claim.disabled=true;bar.dataset.ready='false';
   $('questCount172').textContent='0 / '+QUESTS.length;
   paintDaily();return;
  }
  const q=questView(wallet),c=q.current;
  title.textContent=c?.label||'All '+QUESTS.length+' rewards earned';
  progress.textContent=c?(c.id==='tutorial'?'Complete the guide':'Highest wave '+q.reached+' / '+c.wave):'All quest rewards earned';
  claim.textContent=c?'Claim +'+QUEST_REWARD:'Complete';
  claim.disabled=!own||busy||!q.ready;
  bar.dataset.ready=String(own&&q.ready);bar.dataset.done=String(!c);
  $('questCount172').textContent=QUESTS.filter(x=>q.claimed[x.id]).length+' / '+QUESTS.length;
  paintDaily();
 }
 claim.onclick=async()=>{
  if(busy||!own||!wallet)return;
  const q=questView(wallet);if(!q.ready)return;
  const e=epoch;busy=true;paint();
  try{
   const r=await callWallet({action:'claimQuest',quest:q.current.id});
   if(e!==epoch)return;
   wallet={...wallet,...r.data.wallet};note.textContent='+'+QUEST_REWARD+' Belde';
  }catch(err){if(e===epoch)note.textContent=err.message||'Could not claim. Try again.';}
  finally{if(e===epoch){busy=false;paint();}}
 };
 dailyClaim.onclick=async()=>{
  if(dailyBusy||!own||!wallet||wallet.dailyReward173?.date===dailyDateKey())return;
  const e=epoch;dailyBusy=true;paintDaily();dailyNote.textContent='Claiming daily reward…';
  try{
   const r=await callWallet({action:'claimDailyReward'});
   if(e!==epoch)return;
   wallet={...wallet,...r.data.wallet};
   dailyNote.textContent=r.data.dailyReward?.alreadyClaimed?'Already claimed today.':'+'+DAILY_REWARD+' Belde added!';
  }catch(err){if(e===epoch)dailyNote.textContent=err.message||'Could not claim. Try again.';}
  finally{if(e===epoch){dailyBusy=false;paintDaily();}}
 };
 function clear(){
  epoch++;off?.();off=null;if(clock){clearInterval(clock);clock=null;}
  uid=null;wallet=null;own=false;busy=false;dailyBusy=false;note.textContent='';dailyNote.textContent='';paint();
 }
 function open(id,canClaim){
  clear();uid=id;own=canClaim;const e=epoch;
  off=onValue(ref(db,'wallets133/'+id),s=>{if(e===epoch){wallet=s.val();paint();}},()=>{if(e===epoch){note.textContent='Quest connection unavailable.';dailyNote.textContent='Daily reward connection unavailable.';}});
  clock=setInterval(()=>{if(e===epoch)paintDaily();},30000);
 }
 return {open,clear};
}
