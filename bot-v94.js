import {intent,roomGoal,parseModel} from './bot-intent-v94.js';
import {createRun,rollUnit,moveOrMerge,upgrade,claimRimuru,rimuruCandidates,deploymentPlan,awardKill,UNIT_POOL} from './summon-board-v92.js';
import {pickPromise,PROMISES} from './promise-v90.js';
import {chooseGuardTarget,guardTargetIndex} from './board-gesture-v90.js';
import {boardSnapshot} from './board-layout-v76.js';
export const BOT_POPULATION=10000, BOT_ROOMS=6000, PAGE_SIZE=24;
const names=['Mochi','Ash','Lunar','Kairo','Nori','Echo','Sora','Milo','Vex','Yuki','Rune','Taro','Nova','Pip','Fern','Rin','Juno','Kai','Mika','Wren','Ari','Zephyr','Clover','Skye'];
const titles={new:['noob please carry','first time co-op','help wave 5','learning the game','anyone wanna play','still figuring this out'],casual:['chill run','just vibing','wave 15 attempt','sheep farm','any build welcome','quick game'],expert:['push wave 19','balanced team','boss clear practice','air coverage pls','rimuru rush','late wave push']};
export function botRoom(i){i=((i%BOT_ROOMS)+BOT_ROOMS)%BOT_ROOMS;const tier=['new','casual','expert'][(i*7+Math.floor(i/9))%3];return {id:'practice-'+i,name:names[i%names.length]+(100+Math.floor(i/names.length)),title:titles[tier][Math.floor(i/3)%6],tier,full:i%3!==0,voice:i%4};}
export function botRooms(page=0){return Array.from({length:PAGE_SIZE},(_,j)=>botRoom(page*PAGE_SIZE+j));}
const pick=(a,rng)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const count=(s,id)=>s.cells.filter(c=>c?.id===id).length;
const sumDamage=rows=>Object.values(rows||{}).reduce((n,r)=>n+(r.damage||0),0);
export function createBot(room,owner,rng=Math.random,model=null){
 const state=createRun(true);pickPromise(state,rng()<.5?2:3,false);const upgradePool=[...UNIT_POOL,PROMISES[state.promisePath-1]];
 let nextChatCheck=0,next=0,wave=0,cycle=-1,readyAt=0,seq=0,lastSig='',lastChat=0,hello=false,said=new Set(),replyQueue=[],lastRewards=-1,rewardSource=null;
 let commandSeq=0;let goal=roomGoal(room.title),desiredForm=null,waitingForm=false,forceReady=false,closed=false,inFlight=false,answer=null,history=[],events=[],currentFacts=null,lastFactsAt=-Infinity;
 const skill=room.tier==='expert'?0.95:room.tier==='casual'?.65:.30;
 const say=(text,now,emit)=>{text=String(text||'').trim().slice(0,220);if(!text)return;lastChat=now;history.push({role:'assistant',content:text});history=history.slice(-8);emit(text);};
 const summarize=cells=>cells.filter(Boolean).map(c=>c.id+'+'+c.rank).join(', ')||'empty';
 function facts(human,sim,n){return {wave:n,air:sim?.enemies?.some(e=>e.hp>0&&e.type==='dragon'),hp:Math.round(sim?.hp??500),myBoard:summarize(state.cells),yourBoard:summarize(human.cells),crystals:state.crystals,goal,form:state.rimuruActive?state.form:'not unlocked',enemies:(sim?.enemies||[]).filter(e=>e.hp>0).map(e=>e.type+' '+Math.ceil(e.hp)+'HP').slice(0,12).join(', '),myDamage:Math.round(sumDamage(sim?.runStats?.[owner])),yourDamage:Math.round(Object.entries(sim?.runStats||{}).filter(([k])=>k!==owner).reduce((a,[k,v])=>a+sumDamage(v),0)),mySheep:count(state,'sheepherder'),snipers:count(human,'sniper')+count(state,'sniper'),recruit:human.cells.some(c=>c?.id.startsWith('recruit-')),promise:count(human,'promise1')>0,water:count(human,'waterqueen')>0};}
 function apply(cmd){if(cmd.goal){goal=cmd.goal; if(goal!=='rimuru')waitingForm=false;else if(state.rimuruActive&&!desiredForm)waitingForm=true;}if(cmd.form){desiredForm=cmd.form;waitingForm=false;}if(cmd.ready)forceReady=true;}
 function fallback(text,cmd,f){if(cmd.form)return state.rimuruActive?'ill use '+(cmd.form==='heal'?'slime':cmd.form)+' next prep':'got it, saving that form for when i unlock him';if(cmd.goal==='rimuru')return state.rimuruActive?'already got him, which form do you want?':'ill work on matching knights for ascension. its a random chance though';if(cmd.goal==='sheep')return 'ill keep more sheep on my side if i roll them';if(cmd.goal==='sniper')return 'ill prioritize the snipers i roll';if(cmd.goal==='knight')return 'ill build up the frontline';if(cmd.goal==='save')return 'holding my crystals for now';if(cmd.goal==='balanced')return 'ok switching back to a mixed build';if(cmd.ready)return 'readying up';if(/\b(secret|private)\b/i.test(text))return 'fair enough';if(/\b(hi|hey|yo|hello|sup)\b/i.test(text)&&text.length<25)return pick(['hey!','yo, good luck','sup!'],rng);if(/\b(thanks|thank you|nice|gg)\b/i.test(text))return pick(['np','nice one','we got this'],rng);if(/rimuru|ascen/i.test(text))return 'rimuru needs a successful +3 knight ascension roll';if(/merge/i.test(text))return 'two matching units at the same rank merge into the next rank';if(/dragon|sniper/i.test(text))return 'snipers and ranged rimuru can hit flying enemies';if(/damage|dmg/i.test(text))return `so far ive done ${f.myDamage}, youve done ${f.yourDamage}`;if(/\b(ai|bot|human)\b/i.test(text))return 'im an AI practice teammate';return 'local chat is limited right now, but i can follow build and form requests';}
 function request(q,now,emit){const f=currentFacts;const cmd=q.cmd||{};if(q.user){history.push({role:'user',content:q.text});history=history.slice(-8);}
 const backup=q.user?fallback(q.text,cmd,f):q.fallback;
 if(!model?.ready){say(backup,now,emit);return;}
 const tone=room.tier==='new'?'beginner, unsure but friendly':room.tier==='expert'?'experienced, concise, tactical':'relaxed casual player';
 const voice=['short lowercase chat','normal capitalization','casual slang, occasional lol','friendly concise'][room.voice||0];
 const prompt=[{role:'system',content:'You are a clearly labeled AI teammate in Summoning Arena. Write natural short game chat, one or two sentences, no roleplay narration. '+tone+'; '+voice+'. Never claim to have rolled a unit not on your board. Summons are random. Rimuru requires random +3 knight ascension (17.5%); forms assassin, ranged (hits air), heal (slime). Sheep guard allies; snipers hit air. You cannot obtain Promise 1, Tideweaver or recruits. Respond to requests, remember the topic, avoid repeating questions. Return JSON only: {"reply":"chat", "goal":null, "form":null, "ready":false}. Allowed goal: rimuru,sheep,sniper,knight,balanced,save; form: assassin,ranged,heal. Set commands only for explicit player requests. Never invent game state.'}, {role:'user',content:JSON.stringify({room:room.title,board:f,acceptedCommand:cmd,recent:history.slice(-6),event:q.user?'player message: '+q.text:q.text})}];
 inFlight=true;model.generate(prompt).then(raw=>{if(!closed)answer={q,cmd,backup,result:parseModel(raw)};}).catch(()=>{if(!closed)answer={q,cmd,backup,result:{}};});}
 function act(n,prep){
  if(state.rimuruActive&&desiredForm&&prep&&state.form!==desiredForm){state.form=desiredForm;return true;}
  if(goal==='save'&&!state.freeEpic)return false;
  if(prep&&skill>.45){for(let i=0;i<9;i++){const c=state.cells[i];if(!c)continue;const rear=['sniper','promise2'].includes(c.id)||c.id==='tempest'&&state.form!=='assassin';const front=['knight','promise3'].includes(c.id);const preferred=rear?[6,7,8]:front?[0,1,2]:[];if(preferred.length&&!preferred.includes(i)){const empty=preferred.find(j=>!state.cells[j]);if(empty!==undefined){moveOrMerge(state,i,empty,rng);return true;}}}}
  if(skill>.45){for(let i=0;i<9;i++){if(state.cells[i]?.id!=='sheepherder'||guardTargetIndex(state,state.cells[i])>=0)continue;const targets=state.cells.flatMap((c,j)=>c&&['sniper','tempest','promise2','knight'].includes(c.id)?[j]:[]);for(const j of targets)if(chooseGuardTarget(state,i,j).ok)return true;}}
  const pairs=[];for(let i=0;i<9;i++)for(let j=i+1;j<9;j++){const a=state.cells[i],b=state.cells[j];if(a&&b&&a.id===b.id&&a.rank===b.rank&&a.rank<10)pairs.push([i,j]);}
  if(rimuruCandidates(state).length&&(goal==='rimuru'||rng()<skill)){const before=!!state.rimuruActive;if(claimRimuru(state)){state.form=desiredForm||(n===5?'ranged':'assassin');if(!before){waitingForm=!desiredForm;events.push({text:'You just unlocked Rimuru successfully. '+(waitingForm?'Ask which form the player wants.':'Confirm the requested form is selected.'),fallback:waitingForm?'finally unlocked rimuru! which form should i use?':'got rimuru, using your requested form'});}return true;}}
  if(!desiredForm&&prep&&state.rimuruActive&&n===5&&state.form!=='ranged'&&skill>.5){state.form='ranged';return true;}
  const preferred=pairs.filter(([i])=>goal==='rimuru'?state.cells[i].id==='knight':goal==='sheep'?state.cells[i].id!=='sheepherder':goal==='sniper'?state.cells[i].id!=='sniper':goal==='knight'?state.cells[i].id!=='knight':true);if(pairs.length&&(!state.cells.includes(null)||goal==='rimuru'&&preferred.length||rng()<skill*.65)){const candidates=preferred.length?preferred:!state.cells.includes(null)?pairs:[];if(candidates.length){const p=pick(candidates,rng);return moveOrMerge(state,p[0],p[1],rng).ok;}}
  if(state.freeEpic||state.cells.includes(null)&&state.crystals>0){if(goal==='balanced'&&!state.freeEpic&&rng()<skill*.25){const ids=Object.keys(Object.fromEntries(state.cells.filter(Boolean).map(c=>[c.id,true]))).filter(id=>id!=='tempest'&&(state.levels[id]||1)<6&&state.crystals>=(state.levels[id]||1));if(ids.length&&upgrade(state,pick(ids,rng),upgradePool).ok)return true;}return rollUnit(state,UNIT_POOL,rng).ok;}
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
  if(answer){const a=answer;answer=null;inFlight=false;if(a.q.user){const inferred=a.result;if(a.q.seq===commandSeq&&!Object.keys(a.cmd).length&&!/\b(dont|don't|do not|never|stop)\b/i.test(a.q.text))apply(inferred);}say(a.result.reply||a.backup,now,emit);return;}
  if(inFlight)return;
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
 return {state,tick,get goal(){return goal;},receive(text,now){const cmd=intent(text,{hasRimuru:!!state.rimuruActive,waitingForm,goal});apply(cmd);if(replyQueue.length>=6)replyQueue.shift();replyQueue.push({text,cmd,seq:++commandSeq,at:now+500+rng()*600});},close(){closed=true;model?.close();}};
}
