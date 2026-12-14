export const QUEST_WAVES=Object.freeze([3,5,7,10,11,12,13,14,15,16,17,18,19,20]);
export const QUESTS=Object.freeze([{id:'tutorial',label:'Finish the tutorial'},...QUEST_WAVES.map(w=>({id:'wave'+w,label:'Reach wave '+w,wave:w}))]);
export const DAILY_REWARD=900;
export const QUEST_REWARD=300;
export const STARTING_BELDE=300;
export const DAILY_TIME_ZONE='America/Los_Angeles';
export function dailyDateKey(timestamp=Date.now()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:DAILY_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(timestamp));
 const values=Object.fromEntries(parts.filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
 return values.year+'-'+values.month+'-'+values.day;
}
export function questView(wallet={}){
 const q=wallet.quest172||{};let reached=Number(q.reached)||0;
 for(const run of Object.values(wallet.rewardRuns152||{})){const cleared=Math.max(Number(run?.claimed)||0,...Object.keys(run?.paid||{}).filter(k=>run.paid[k]).map(Number).filter(Number.isFinite),0);if(cleared)reached=Math.max(reached,Math.min(20,cleared+1));}
 const claims=q.claimed||{};const current=QUESTS.find(x=>claims[x.id]!==true)||null;
 return {reached:Math.min(20,reached),tutorialDone:q.tutorialDone===true,claimed:{...claims},current,ready:!!current&&(current.id==='tutorial'?q.tutorialDone===true:reached>=current.wave)};
}
export function finishTutorial(wallet){const q=questView(wallet);if(q.tutorialDone&&q.claimed.tutorial===true)return wallet;return {...wallet,belde:wallet.belde+(q.claimed.tutorial===true?0:QUEST_REWARD),quest172:{...wallet.quest172,tutorialDone:true,claimed:{...q.claimed,tutorial:true}}};}
export function claimQuest(wallet,id){const q=questView(wallet);if(q.claimed[id]===true)return wallet;if(!q.ready||q.current.id!==id)return;return {...wallet,belde:wallet.belde+QUEST_REWARD,quest172:{...wallet.quest172,reached:q.reached,claimed:{...q.claimed,[id]:true}}};}
export function recordWave(wallet,cleared){return {...wallet,quest172:{...wallet.quest172,reached:Math.max(questView(wallet).reached,Math.min(20,cleared+1))}};}
