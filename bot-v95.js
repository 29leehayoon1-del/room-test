import {intent,roomGoal,parseModel,unitTarget} from './bot-intent-v95.js';
import {createRun,rollUnit,moveOrMerge,upgrade,claimRimuru,rimuruCandidates,deploymentPlan,awardKill,UNIT_POOL,sellUnit,sellValue} from './summon-board-v95.js';
import {pickPromise,PROMISES} from './promise-v90.js';
import {chooseGuardTarget,guardTargetIndex} from './board-gesture-v90.js';
import {boardSnapshot} from './board-layout-v76.js';
export const BOT_POPULATION=10000, BOT_ROOMS=6000, PAGE_SIZE=24;
const names=['Mochi','Ash','Lunar','Kairo','Nori','Echo','Sora','Milo','Vex','Yuki','Rune','Taro','Nova','Pip','Fern','Rin','Juno','Kai','Mika','Wren','Ari','Zephyr','Clover','Skye'];
const titles={new:['noob please carry','first time co-op','help wave 5','learning the game','anyone wanna play','still figuring this out','new player here','teach me pls','trying co-op','need a little help','beginner run','not great yet'],casual:['chill run','just vibing','wave 15 attempt','sheep farm','any build welcome','quick game','flock build','cozy co-op','casual boss run','wool squad','random builds','sheep party'],expert:['push wave 19','balanced team','boss clear practice','air coverage pls','rimuru rush','late wave push','sniper squad','ascension run','hard wave practice','strategic duo','rimuru build','air coverage run']};
const starts=['','yo, ','hey, ','lf duo: ','looking for: ','anyone for ','up for ','down for ','lets do ','maybe ','today: ','tonight: ','one more ','trying ','going for ','ready for ','room for ','join my ','need a duo for ','who wants ','another ','time for ','doing ','open room: '];
const ends=['',' :)',' pls',' anyone?',' - join up',' - good luck',' - all welcome',' - no stress',' - lets go',' - duo',' - come through',' - one run',' - for fun',' - again',' - help appreciated',' - teamwork',' - no rush',' - open',' - we got this',' - fresh run',' - practice',' - good vibes',' - play with me',' - round two'];
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function createRoomCatalog(rng=Math.random,previous=[]){
 const excluded=new Set(previous.map(r=>typeof r==='string'?r:r.title));const used=new Set();
 const pools=Object.fromEntries(Object.entries(titles).map(([tier,cores])=>[tier,shuffle([...new Set(cores.flatMap(core=>starts.flatMap(start=>ends.map(end=>start+core+end))))].filter(t=>!excluded.has(t)),rng)]));
 const rooms=Array.from({length:BOT_ROOMS},(_,i)=>{const tier=['new','casual','expert'][(i*7+Math.floor(i/9))%3];let title;do{title=pools[tier].pop();if(title===undefined)throw Error('Room title pool exhausted');}while(used.has(title));used.add(title);return {id:'practice-'+i,name:names[i%names.length]+(100+Math.floor(i/names.length)),title,tier,full:i%3!==0,voice:i%4};});return shuffle(rooms,rng);
}
let defaultCatalog;
export function botRoom(i){defaultCatalog??=createRoomCatalog();return defaultCatalog[((i%BOT_ROOMS)+BOT_ROOMS)%BOT_ROOMS];}
export function botRooms(page=0,catalog=null){defaultCatalog??=catalog||createRoomCatalog();return (catalog||defaultCatalog).slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);}
const pick=(a,rng)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const count=(s,id)=>s.cells.filter(c=>c?.id===id).length;
const sumDamage=rows=>Object.values(rows||{}).reduce((n,r)=>n+(r.damage||0),0);
export function createBot(room,owner,rng=Math.random,model=null){
 const state=createRun(true);pickPromise(state,rng()<.5?2:3,false);const upgradePool=[...UNIT_POOL,PROMISES[state.promisePath-1]];
 let nextChatCheck=0,next=0,wave=0,cycle=-1,readyAt=0,seq=0,lastSig='',lastChat=0,hello=false,said=new Set(),replyQueue=[],lastRewards=-1,rewardSource=null;
 let task=null,commandSeq=0;let goal=roomGoal(room.title),desiredForm=null,waitingForm=false,forceReady=false,closed=false,inFlight=false,answer=null,history=[],events=[],currentFacts=null,lastFactsAt=-Infinity;
 const skill=room.tier==='expert'?0.95:room.tier==='casual'?.65:.30;
 const say=(text,now,emit)=>{text=String(text||'').trim().slice(0,220);if(!text)return;lastChat=now;history.push({role:'assistant',content:text});history=history.slice(-8);emit(text);};
 const summarize=cells=>cells.filter(Boolean).map(c=>c.id+'+'+c.rank).join(', ')||'empty';
 function facts(human,sim,n){return {wave:n,air:sim?.enemies?.some(e=>e.hp>0&&e.type==='dragon'),hp:Math.round(sim?.hp??500),myBoard:summarize(state.cells),yourBoard:summarize(human.cells),crystals:state.crystals,goal,form:state.rimuruActive?state.form:'not unlocked',enemies:(sim?.enemies||[]).filter(e=>e.hp>0).map(e=>e.type+' '+Math.ceil(e.hp)+'HP').slice(0,12).join(', '),myDamage:Math.round(sumDamage(sim?.runStats?.[owner])),yourDamage:Math.round(Object.entries(sim?.runStats||{}).filter(([k])=>k!==owner).reduce((a,[k,v])=>a+sumDamage(v),0)),mySheep:count(state,'sheepherder'),snipers:count(human,'sniper')+count(state,'sniper'),recruit:human.cells.some(c=>c?.id.startsWith('recruit-')),promise:count(human,'promise1')>0,water:count(human,'waterqueen')>0};}
 const display=id=>({promise2:'Promise 2',promise3:'Promise 3',promise1:'Promise 1',waterqueen:'Tideweaver',tempest:'Rimuru',sheepherder:'sheep',knight:'knight',sniper:'sniper'})[id]||id;
 function taskEvent(text){events.push({text:'Report this actual action result naturally: '+text,fallback:text});}
 function apply(cmd){if(cmd.action&&cmd.action!=='restricted'){task={action:cmd.action,unit:cmd.unit,rank:cmd.rank};next=0;}if(cmd.goal){goal=cmd.goal; if(goal!=='rimuru')waitingForm=false;else if(state.rimuruActive&&!desiredForm)waitingForm=true;}if(cmd.form){desiredForm=cmd.form;waitingForm=false;}if(cmd.ready)forceReady=true;}
 function fallback(text,cmd,f){const u=display(cmd.unit),own=cmd.unit?count(state,cmd.unit):0;
 if(cmd.action==='restricted')return `cant unlock ${u} on my account`;
 if(cmd.action&&['promise2','promise3'].includes(cmd.unit)&&cmd.unit!=='promise'+state.promisePath)return `i picked promise ${state.promisePath} this run, so i cant get ${u}`;
 if(cmd.action==='merge'){if(cmd.rank)return `yeah, going for +${cmd.rank} ${u}`;return own>=2?pick([`yeah ill merge ${u}`,`on it, checking the ranks`],rng):`yeah, need another matching ${u} first`;}
 if(cmd.action==='upgrade')return `ill check if i can level up ${u}`;
 if(cmd.action==='sell')return `ok, checking my ${u} slots`;
 if(cmd.action==='guard')return `ill try to get a sheep guarding ${u}`;
 if(cmd.action==='roll')return 'yeah, rolling when i have a slot and crystal';
 if(cmd.action==='collect')return `ill try for more ${u}`;
 if(/tide\s*weaver|spirit\s*summoner/i.test(text)){return room.tier==='new'?'i think its something with two +2 snipers? never unlocked it myself':'you need exactly two +2 snipers and sniper upgrade level 2. i dont have access to claim it though';}
 if(/promise\s*1/i.test(text)&&/how|unlock|get|access/i.test(text))return 'its a restricted promise path, i cant choose it on this account';
 if(/\b(how|what)\b.*\b(board|team|build|doing)\b/i.test(text))return `ive got ${f.myBoard}, ${f.crystals} crystals left`;
if(cmd.form)return state.rimuruActive?'ill use '+(cmd.form==='heal'?'slime':cmd.form)+' next prep':'got it, saving that form for when i unlock him';if(cmd.goal==='rimuru')return state.rimuruActive?'already got him, which form do you want?':'ill work on matching knights for ascension. its a random chance though';if(cmd.goal==='sheep')return 'ill keep more sheep on my side if i roll them';if(cmd.goal==='sniper')return 'ill prioritize the snipers i roll';if(cmd.goal==='knight')return 'ill build up the frontline';if(cmd.goal==='save')return 'holding my crystals for now';if(cmd.goal==='balanced')return 'ok switching back to a mixed build';if(cmd.ready)return 'readying up';if(/\b(secret|private)\b/i.test(text))return 'fair enough';if(/\b(hi|hey|yo|hello|sup)\b/i.test(text)&&text.length<25)return pick(['hey!','yo, good luck','sup!'],rng);if(/\b(thanks|thank you|nice|gg)\b/i.test(text))return pick(['np','nice one','we got this'],rng);if(/rimuru|ascen/i.test(text))return 'rimuru needs a successful +3 knight ascension roll';if(/merge/i.test(text))return 'two matching units at the same rank merge into the next rank';if(/dragon|sniper/i.test(text))return 'snipers and ranged rimuru can hit flying enemies';if(/damage|dmg/i.test(text))return `so far ive done ${f.myDamage}, youve done ${f.yourDamage}`;if(/\b(ai|bot|human)\b/i.test(text))return 'im an AI practice teammate';return pick(['what build are you thinking?','not sure tbh, what do you want me to change?','hmm, can you explain what you mean?'],rng);}
 function request(q,now,emit){const f=currentFacts;const cmd=q.cmd||{};if(q.user){history.push({role:'user',content:q.text});history=history.slice(-8);}
 const backup=q.user?(q.backup||fallback(q.text,cmd,f)):q.fallback;
 if(!model?.ready||q.user&&(Object.keys(cmd).length||/tide\s*weaver|spirit\s*summoner|promise\s*1/i.test(q.text))||!q.user&&q.text.startsWith('Report this actual action result')){say(backup,now,emit);return;}
 const tone=room.tier==='new'?'beginner, unsure but friendly':room.tier==='expert'?'experienced, concise, tactical':'relaxed casual player';
 const voice=['short lowercase chat','normal capitalization','casual slang, occasional lol','friendly concise'][room.voice||0];
 const factsLine=`Wave ${f.wave}; crystal HP ${f.hp}; my units: ${f.myBoard}; teammate: ${f.yourBoard}; my crystals ${f.crystals}; enemies: ${f.enemies||'none'}; my Rimuru form ${f.form}.`;
 const prompt=[{role:'system',content:`You are a computer teammate in the game Summoning Arena. ${tone}; ${voice}. Talk like a player in a game chat. One short sentence, 5–20 words. Never output code, JSON, stage directions or formal assistant language. Game facts: knights merge at equal rank, +3 knights may unlock Rimuru; snipers and ranged Rimuru hit air; Promise 2 at +3 gives death HP shield; sheep guard allies. Tideweaver needs two +2 snipers and sniper level 2; you cannot obtain Tideweaver, Promise 1 or recruits. Do not invent units or completed actions. Current state: ${factsLine}`},...history.slice(q.user?-7:-6).filter(x=>x.content).map(x=>({role:x.role,content:x.content})),...(!q.user?[{role:'user',content:'Game event: '+q.text+' React as the teammate in one short chat message.'}]:[])];

 inFlight=true;model.generate(prompt).then(raw=>{if(!closed)answer={q,cmd,backup,result:parseModel(raw)};}).catch(()=>{if(!closed)answer={q,cmd,backup,result:{}};});}
 function act(n,prep){
  if(task){const {action,unit,rank}=task;const label=display(unit),finish=text=>{task=null;taskEvent(text);return true;};
   if(['promise2','promise3'].includes(unit)&&unit!=='promise'+state.promisePath){task=null;return false;}
   if(action==='merge'){if(rank&&state.cells.some(c=>c?.id===unit&&c.rank>=rank))return finish(`got my ${label} to +${rank} now${unit==='promise2'&&rank>=3?', shield buff is ready':''}`);for(let i=0;i<state.cells.length;i++)for(let j=i+1;j<state.cells.length;j++){const a=state.cells[i],b=state.cells[j];if(a?.id===unit&&b?.id===unit&&a.rank===b.rank&&a.rank<10){const r=moveOrMerge(state,i,j,rng);if(r.ok){if(!rank||r.rank>=rank)return finish(`merged my ${label}, its +${r.rank} now${unit==='promise2'&&r.rank>=3?', shield buff is ready':''}`);taskEvent(`got ${label} to +${r.rank}, still aiming for +${rank}`);return true;}}}}
   if(action==='upgrade'){const r=upgrade(state,unit,upgradePool);if(r.ok)return finish(`${label} is level ${r.level} now`);if((state.levels[unit]||1)>=6)return finish(`${label} is already max level`);}
   if(action==='sell'){const i=state.cells.findIndex(c=>c?.id===unit&&sellValue(c)!==null);if(i>=0){const r=sellUnit(state,i,true);if(r.ok)return finish(`sold a ${label} for ${r.refund} crystals`);}return finish(`dont have a sellable ${label} right now`);}
   if(action==='guard'){for(let i=0;i<state.cells.length;i++)if(state.cells[i]?.id==='sheepherder')for(let j=0;j<state.cells.length;j++)if(state.cells[j]?.id===unit&&i!==j&&chooseGuardTarget(state,i,j).ok)return finish(`got a sheep guarding ${label} now`);}
   if(action==='collect'&&count(state,unit)>0)return finish(`got ${label} on my board`);
   if(['merge','guard','collect','roll'].includes(action)&&(state.freeEpic||state.crystals>0)&&state.cells.includes(null)){const r=rollUnit(state,UNIT_POOL,rng);if(r.ok){if(action==='roll')return finish(`rolled ${display(r.unit.id)}`);return true;}}
   if(!state.cells.includes(null)&&state.crystals>0&&['merge','collect','guard'].includes(action)){const i=state.cells.findIndex(c=>c&&c.id!==unit&&c.id!=='sheepherder'&&c.rank===1&&sellValue(c)!==null);if(i>=0&&sellUnit(state,i,true).ok)return true;}
   // Pending merge must not be overridden by unrelated automatic merges of the requested unit.
  }

  if(state.rimuruActive&&desiredForm&&prep&&state.form!==desiredForm){state.form=desiredForm;return true;}
  if(goal==='save'&&!state.freeEpic&&!task)return false;
  if(prep&&skill>.45){for(let i=0;i<9;i++){const c=state.cells[i];if(!c)continue;const rear=['sniper','promise2'].includes(c.id)||c.id==='tempest'&&state.form!=='assassin';const front=['knight','promise3'].includes(c.id);const preferred=rear?[6,7,8]:front?[0,1,2]:[];if(preferred.length&&!preferred.includes(i)){const empty=preferred.find(j=>!state.cells[j]);if(empty!==undefined){moveOrMerge(state,i,empty,rng);return true;}}}}
  if(skill>.45){for(let i=0;i<9;i++){if(state.cells[i]?.id!=='sheepherder'||guardTargetIndex(state,state.cells[i])>=0)continue;const targets=state.cells.flatMap((c,j)=>c&&['sniper','tempest','promise2','knight'].includes(c.id)?[j]:[]);for(const j of targets)if(chooseGuardTarget(state,i,j).ok)return true;}}
  const pairs=[];for(let i=0;i<9;i++)for(let j=i+1;j<9;j++){const a=state.cells[i],b=state.cells[j];if(a&&b&&a.id===b.id&&a.rank===b.rank&&a.rank<10)pairs.push([i,j]);}
  if(rimuruCandidates(state).length&&(goal==='rimuru'||rng()<skill)){const before=!!state.rimuruActive;if(claimRimuru(state)){state.form=desiredForm||(n===5?'ranged':'assassin');if(!before){waitingForm=!desiredForm;events.push({text:'You just unlocked Rimuru successfully. '+(waitingForm?'Ask which form the player wants.':'Confirm the requested form is selected.'),fallback:waitingForm?'finally unlocked rimuru! which form should i use?':'got rimuru, using your requested form'});}return true;}}
  if(!desiredForm&&prep&&state.rimuruActive&&n===5&&state.form!=='ranged'&&skill>.5){state.form='ranged';return true;}
  const preferred=pairs.filter(([i])=>goal==='rimuru'?state.cells[i].id==='knight':goal==='sheep'?state.cells[i].id!=='sheepherder':goal==='sniper'?state.cells[i].id!=='sniper':goal==='knight'?state.cells[i].id!=='knight':true);if(pairs.length&&(!state.cells.includes(null)||goal==='rimuru'&&preferred.length||rng()<skill*.65)){const candidates=preferred.length?preferred:!state.cells.includes(null)?pairs:[];if(candidates.length){const p=pick(candidates,rng);return moveOrMerge(state,p[0],p[1],rng).ok;}}
  if(state.freeEpic||state.cells.includes(null)&&state.crystals>0){if(goal==='balanced'&&!state.freeEpic&&rng()<skill*.25){const ids=Object.keys(Object.fromEntries(state.cells.filter(Boolean).map(c=>[c.id,true]))).filter(id=>id!=='tempest'&&(state.levels[id]||1)<6&&state.crystals>=(state.levels[id]||1));if(ids.length&&upgrade(state,pick(ids,rng),upgradePool).ok)return true;}return rollUnit(state,UNIT_POOL,rng).ok;}
  if(['sheep','sniper','knight','rimuru'].includes(goal)&&!state.cells.includes(null)&&state.crystals>0&&pairs.length===0){const wanted=goal==='sheep'?'sheepherder':goal==='sniper'?'sniper':'knight';const i=state.cells.findIndex(c=>c&&c.id!==wanted&&c.rank===1&&sellValue(c)!==null);if(i>=0&&sellUnit(state,i,true).ok)return true;}
  if(skill>.45&&goal==='balanced'){for(let i=0;i<9;i++)if(state.cells[i]?.id==='sheepherder'){const j=state.cells.findIndex(c=>c?.id==='sniper'||c?.id==='tempest');if(j>=0)chooseGuardTarget(state,i,j);}const ids=state.cells.filter(Boolean).map(c=>c.id);for(const id of ids)if(upgrade(state,id,upgradePool).ok)return true;}
  return false;
 }
 function tick({now,s,sim,human,emit,publish,deploy,vote}){
  if(wave!==s.number){wave=s.number;cycle=-1;forceReady=false;readyAt=now+(room.tier==='expert'?4500:room.tier==='casual'?7500:11500)+rng()*3000;next=now;}
  if(rewardSource!==sim||lastRewards!==(sim?.kills?.length||0)){rewardSource=sim;lastRewards=sim?.kills?.length||0;for(const r of sim?.kills||[])awardKill(state,r.wave||wave,r.id);}
  if(now>=next&&!sim?.done){next=now+(1.1+2.4*rng()+(room.tier==='new'?1:0))*1000;act(wave,s.prep);}
  const sig=JSON.stringify(boardSnapshot(state));if(sig!==lastSig){lastSig=sig;publish({key:'bot-'+(++seq),board:JSON.parse(sig)});}
  if(s.prep&&!s.votes[owner]&&!state.freeEpic&&(forceReady||now>=readyAt&&(state.crystals===0||!state.cells.includes(null)||s.remaining<=5||goal==='save')))vote();
  if(!s.prep&&!sim?.done){const c=Math.floor((sim?.t||0)/15);if(c>cycle){if(state.freeEpic)rollUnit(state,UNIT_POOL,rng);cycle=c;deploy(c,deploymentPlan(state));}}
  if(!currentFacts||now-lastFactsAt>=250){currentFacts=facts(human,sim,wave);lastFactsAt=now;}
  if(answer){const a=answer;answer=null;inFlight=false;if(a.q.user){const inferred=a.result;if(a.q.seq===commandSeq&&!Object.keys(a.cmd).length&&!/\b(dont|don't|do not|never|stop)\b/i.test(a.q.text))apply(inferred);}if(!a.q.user||a.q.seq===commandSeq){let reply=a.result.reply||a.backup;if(history.slice(-4).some(h=>h.role==='assistant'&&h.content.toLowerCase()===reply?.toLowerCase()))reply=a.backup;say(reply,now,emit);}return;}
  if(inFlight){if(replyQueue.length&&now>=replyQueue[0].at){const q=replyQueue.shift();history.push({role:'user',content:q.text});history=history.slice(-8);say(q.backup||fallback(q.text,q.cmd,currentFacts),now,emit);}return;}
  if(replyQueue.length&&now>=replyQueue[0].at){request({...replyQueue.shift(),user:true},now,emit);return;}
  if(!hello){hello=true;request({text:'Greet the player briefly and naturally.',fallback:room.tier==='new'?'hey, still learning this game':room.tier==='expert'?'gl, lets build a solid team':'hey, glhf'},now,emit);return;}
  if(events.length){request(events.shift(),now,emit);return;}
  if(now-lastChat<16000||now<nextChatCheck)return;nextChatCheck=now+2500;const f=currentFacts;let topic='',text='',backup='';
  if(f.hp<180&&!said.has('danger')){topic='danger';text='Crystal is low. Suggest a realistic adjustment.';backup='crystal is low, need to cover the frontline';}
  else if(f.recruit&&!said.has('recruit')){topic='recruit';text='You noticed a captured enemy on the player board for the first time. React briefly.';backup='wait thats a captured enemy on your side';}
  else if(f.water&&!said.has('water')){topic='water';text='You noticed the player has Tideweaver. React once.';backup='oh you have tideweaver';}
  else if(f.promise&&!said.has('promise')){topic='promise';text='You noticed the player has Promise 1. React once, do not ask again.';backup='promise 1 on your board, interesting';}
  else if((wave===5||f.air)&&f.snipers<2&&!said.has('air')){topic='air';text='The dragon is flying and we lack sniper slots.';backup='need some air damage for this dragon';}
  else if(wave>=3&&!f.mySheep&&!said.has('sheep')){topic='sheep';text='Consider using sheep to guard a ranged ally.';backup='a sheep guard would help our backline';}
  else if(f.yourDamage>100&&f.yourDamage>f.myDamage*1.5&&!said.has('damage')){topic='damage';text='The player is doing most of our damage. React.';backup='your side is putting in work';}
  else if(f.myDamage>100&&f.myDamage>f.yourDamage*1.5&&!said.has('damage')){topic='damage';text='Your board is doing most of our damage.';backup='my build is holding up so far';}
  if(topic){said.add(topic);request({text,fallback:backup},now,emit);}
 }
 return {state,tick,get goal(){return goal;},receive(text,now){const cmd=intent(text,{hasRimuru:!!state.rimuruActive,waitingForm,goal});const backup=Object.keys(cmd).length?fallback(text,cmd,currentFacts||{myBoard:summarize(state.cells),crystals:state.crystals}):null;apply(cmd);if(replyQueue.length>=6)replyQueue.shift();replyQueue.push({text,cmd,backup,seq:++commandSeq,at:now+500+rng()*600});},close(){closed=true;model?.close();}};
}
