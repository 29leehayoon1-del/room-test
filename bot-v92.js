import {createRun,rollUnit,moveOrMerge,upgrade,claimRimuru,rimuruCandidates,deploymentPlan,awardKill,UNIT_POOL} from './summon-board-v92.js';
import {pickPromise,PROMISES} from './promise-v90.js';
import {chooseGuardTarget,guardTargetIndex} from './board-gesture-v90.js';
import {boardSnapshot} from './board-layout-v76.js';
export const BOT_POPULATION=10000, BOT_ROOMS=6000, PAGE_SIZE=24;
const names=['Mochi','Ash','Lunar','Kairo','Nori','Echo','Sora','Milo','Vex','Yuki','Rune','Taro','Nova','Pip','Fern','Rin','Juno','Kai','Mika','Wren','Ari','Zephyr','Clover','Skye'];
const titles={new:['noob please carry','first time co-op','help wave 5','learning the game','anyone wanna play','still figuring this out'],casual:['chill run','just vibing','wave 15 attempt','sheep squad','any build welcome','quick game'],expert:['push wave 19','balanced team','boss clear practice','air coverage pls','merge strategy','late wave push']};
export function botRoom(i){i=((i%BOT_ROOMS)+BOT_ROOMS)%BOT_ROOMS;const tier=['new','casual','expert'][(i*7+Math.floor(i/9))%3];return {id:'practice-'+i,name:names[i%names.length]+(100+Math.floor(i/names.length)),title:titles[tier][Math.floor(i/3)%6],tier,full:i%3!==0,voice:i%4};}
export function botRooms(page=0){return Array.from({length:PAGE_SIZE},(_,j)=>botRoom(page*PAGE_SIZE+j));}
const pick=(a,rng)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const count=(s,id)=>s.cells.filter(c=>c?.id===id).length;
const sumDamage=rows=>Object.values(rows||{}).reduce((n,r)=>n+(r.damage||0),0);
export function createBot(room,owner,rng=Math.random){
 const state=createRun(true);pickPromise(state,rng()<.5?2:3,false);const upgradePool=[...UNIT_POOL,PROMISES[state.promisePath-1]];
 let nextChatCheck=0,next=0,wave=0,cycle=-1,readyAt=0,seq=0,lastSig='',lastChat=0,hello=false,seen=new Set(),said=new Set(),replyQueue=[],lastRewards=-1,rewardSource=null;
 const skill=room.tier==='expert'?0.95:room.tier==='casual'?.65:.30;
 const say=(text,now,emit)=>{if(!text)return;lastChat=now;emit(text);};
 const voice=(text)=>room.voice===1?text.replace(/^./,c=>c.toUpperCase()):room.voice===2?text.replace(/\.$/,'')+' lol':text;
 function facts(human,sim,n){return {n,air:sim?.enemies?.some(e=>e.hp>0&&e.type==='dragon'),hp:sim?.hp??500,recruit:human.cells.some(c=>c?.id.startsWith('recruit-')),promise:count(human,'promise1')>0,water:count(human,'waterqueen')>0,sheep:count(human,'sheepherder')+count(state,'sheepherder'),snipers:count(human,'sniper')+count(state,'sniper'),enemyCount:sim?.enemies?.filter(e=>e.hp>0).length??0,ourDmg:sumDamage(sim?.runStats?.[owner]),theirDmg:sumDamage(Object.fromEntries(Object.entries(sim?.runStats||{}).filter(([k])=>k!==owner).flatMap(([k,v])=>Object.entries(v).map(([u,row])=>[k+u,row]))))};}
 function reply(text,f){const t=text.toLowerCase();if(/\b(are you (a )?(bot|ai|human)|real person)\b/.test(t))return "I'm a computer-controlled teammate in this practice room.";if(/\b(hi|hey|hello|yo|sup)\b/.test(t)&&t.length<24)return pick(['hey! ready when you are','yo! lets go','hey, good luck'],rng);if(/skip|ready/.test(t))return 'yeah, I’ll ready up when my board is set';if(/sheep|guard/.test(t))return f.sheep?'we have '+f.sheep+' sheep on the boards. try assigning one to a backline unit':'if we roll sheep herder we can protect the backline';if(/dragon|sniper|flying|air/.test(t))return room.tier==='new'?'i think snipers can hit the dragon? not sure what else works':'keep air-capable units for the dragon; we have '+f.snipers+' sniper slots right now';if(/promise|recruit|tide|water/.test(t))return f.recruit?'those captured units are on your side, not mine. I can’t roll Promise 1 or Tideweaver':"I don't have access to Promise 1 or Tideweaver";if(/damage|dmg|stats/.test(t))return `damage so far: me ${Math.round(f.ourDmg)}, you ${Math.round(f.theirDmg)}`;if(/merge|upgrade|strategy|build|help|what.*do/.test(t))return room.tier==='new'?'idk lol im pretty new. maybe merge the matching ones?':f.air||f.n===5?'keep a sniper alive and leave room for a frontline':'merge matching ranks when space is tight, then spend spare crystals on upgrades';if(/thank|nice|gg|good/.test(t))return pick(['np!','nice work','gg we got this'],rng);if(/lose|hard|win/.test(t))return f.hp<180?'crystal is low, this could be rough':'still have '+Math.ceil(f.hp)+' crystal hp, lets keep going';return room.tier==='new'?pick(['not sure tbh','ill try my best','yeah lets see how this goes'],rng):pick(['im checking the board','lets see how the next wave goes','gotcha, watching our frontline'],rng);}
 function act(n,prep){
  if(prep&&skill>.45){for(let i=0;i<9;i++){const c=state.cells[i];if(!c)continue;const rear=['sniper','promise2'].includes(c.id)||c.id==='tempest'&&state.form!=='assassin';const front=['knight','promise3'].includes(c.id);const preferred=rear?[6,7,8]:front?[0,1,2]:[];if(preferred.length&&!preferred.includes(i)){const empty=preferred.find(j=>!state.cells[j]);if(empty!==undefined){moveOrMerge(state,i,empty,rng);return true;}}}}
  if(skill>.45){for(let i=0;i<9;i++){if(state.cells[i]?.id!=='sheepherder'||guardTargetIndex(state,state.cells[i])>=0)continue;const targets=state.cells.flatMap((c,j)=>c&&['sniper','tempest','promise2','knight'].includes(c.id)?[j]:[]);for(const j of targets)if(chooseGuardTarget(state,i,j).ok)return true;}}
  const pairs=[];for(let i=0;i<9;i++)for(let j=i+1;j<9;j++){const a=state.cells[i],b=state.cells[j];if(a&&b&&a.id===b.id&&a.rank===b.rank&&a.rank<10)pairs.push([i,j]);}
  if(rimuruCandidates(state).length&&rng()<skill){claimRimuru(state);state.form=n===5?'ranged':'assassin';return true;}
  if(prep&&state.rimuruActive&&n===5&&state.form!=='ranged'&&skill>.5){state.form='ranged';return true;}
  if(pairs.length&&(!state.cells.includes(null)||rng()<skill*.65)){const p=pick(pairs,rng);return moveOrMerge(state,p[0],p[1],rng).ok;}
  if(state.freeEpic||state.cells.includes(null)&&state.crystals>0){if(!state.freeEpic&&rng()<skill*.25){const ids=Object.keys(Object.fromEntries(state.cells.filter(Boolean).map(c=>[c.id,true]))).filter(id=>id!=='tempest'&&(state.levels[id]||1)<6&&state.crystals>=(state.levels[id]||1));if(ids.length&&upgrade(state,pick(ids,rng),upgradePool).ok)return true;}return rollUnit(state,UNIT_POOL,rng).ok;}
  if(skill>.45){for(let i=0;i<9;i++)if(state.cells[i]?.id==='sheepherder'){const j=state.cells.findIndex(c=>c?.id==='sniper'||c?.id==='tempest');if(j>=0)chooseGuardTarget(state,i,j);}const ids=state.cells.filter(Boolean).map(c=>c.id);for(const id of ids)if(upgrade(state,id,upgradePool).ok)return true;}
  return false;
 }
 function tick({now,s,sim,human,emit,publish,deploy,vote}){
  if(wave!==s.number){wave=s.number;cycle=-1;readyAt=now+(room.tier==='expert'?4500:room.tier==='casual'?7500:11500)+rng()*3000;next=now;}
  if(rewardSource!==sim||lastRewards!==(sim?.kills?.length||0)){rewardSource=sim;lastRewards=sim?.kills?.length||0;for(const r of sim?.kills||[])awardKill(state,r.wave||wave,r.id);}
  if(now>=next&&!sim?.done){next=now+(1.1+2.4*rng()+(room.tier==='new'?1:0))*1000;act(wave,s.prep);}
  const sig=JSON.stringify(boardSnapshot(state));if(sig!==lastSig){lastSig=sig;publish({key:'bot-'+(++seq),board:JSON.parse(sig)});}
  if(s.prep&&now>=readyAt&&!s.votes[owner]&&(!state.freeEpic&&(state.crystals===0||!state.cells.includes(null)||s.remaining<=5)))vote();
  if(!s.prep&&!sim?.done){const c=Math.floor((sim?.t||0)/15);if(c>cycle){if(state.freeEpic)rollUnit(state,UNIT_POOL,rng);cycle=c;deploy(c,deploymentPlan(state));}}
  if(replyQueue.length&&now>=replyQueue[0].at){const q=replyQueue.shift();say(voice(reply(q.text,facts(human,sim,wave))),now,emit);return;}
  if(!hello){hello=true;say(voice(room.tier==='new'?'yo im kinda new, hope thats ok':room.tier==='expert'?'hey, lets aim for a clean run':'hey! gl have fun'),now,emit);return;}
  if(now-lastChat<11000||now<nextChatCheck)return;nextChatCheck=now+1500;const f=facts(human,sim,wave);let topic='',text='';
  if(f.hp<180){topic='danger';text=room.tier==='new'?'uh oh we might lose next wave':'crystal is getting low, we need more frontline';}
  else if(f.recruit){topic='recruit';text='yo how did you get the enemy on our team?';}
  else if(f.water||f.promise){topic='rare';text=f.water?'wait how did you unlock Tideweaver?':'how did you get Promise 1?';}
  else if((wave===5||f.air)&&f.snipers<2){topic='air';text='dragon wave, we might need more snipers';}
  else if(wave>=3&&f.sheep===0){topic='sheep';text='if you get sheep herder can you put one on a ranged unit?';}
  else if(f.theirDmg>100&&f.theirDmg>f.ourDmg*1.5){topic='damage';text='yo your units are doing most of the damage';}
  else if(f.ourDmg>100&&f.ourDmg>f.theirDmg*1.5){topic='damage';text='my side is doing pretty well so far';}
  else if(wave>1&&s.prep){topic='prep';text=pick(['nice, next wave','need a sec to merge','lets keep some space for summons'],rng);}
  if(topic&&!said.has(wave+':'+topic)){said.add(wave+':'+topic);say(voice(text),now,emit);}
 }
 return {state,tick,receive(text,now){if(replyQueue.length<4)replyQueue.push({text,at:now+900+rng()*1600});}};
}
