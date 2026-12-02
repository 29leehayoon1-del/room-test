export const MONSTERS=Object.freeze({goblin:Object.freeze({id:'goblin',hp:10,damage:1,attackEvery:1500,walkMs:16000,footprint:1,frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,9,10,0]}})});
const WAVE={number:1,count:3,prepMs:30000,baseMax:500};
const SPAWN=[35,50,65], TARGET=[40.5,50,59.5], TARGET_Y=[85,79.5,85];
export function waveState(now, startAt, votes, players){
 const valid=players.map(uid=>votes?.[uid]).filter(v=>typeof v==='number'&&v>=startAt&&v<=startAt+WAVE.prepMs);
 const go=valid.length===players.length?Math.min(startAt+WAVE.prepMs,Math.max(...valid)):startAt+WAVE.prepMs;
 const elapsed=now-go, walk=MONSTERS.goblin.walkMs, strike=MONSTERS.goblin.attackEvery, offsets=[375,675,975];
 const hits=offsets.map(offset=>Math.max(0,Math.floor((elapsed-walk-offset)/strike)+1));
 const hp=Math.max(0,WAVE.baseMax-MONSTERS.goblin.damage*hits.reduce((a,b)=>a+b,0));
 return {go,elapsed,prep:elapsed<0,remaining:Math.max(0,Math.ceil(-elapsed/1000)),hp,hits,validVotes:valid.length,travel:Math.min(1,Math.max(0,elapsed/walk))};
}
const $=id=>document.getElementById(id), path=i=>`assets/monsters/goblin-${String(i).padStart(2,'0')}.webp`;
export function createBattleController(api){
 const {db,ref,get,set,push,onValue,runTransaction,serverTimestamp,identity,query,orderByChild,equalTo}=api;
 const workspace=document.querySelector('.workspace'), arena=document.querySelector('.arena-shell'), field=$('field'), layer=$('battleLayer');
 let offset=0, clockReady=false, status='lobby', generation=0, pendingId=null, pendingUid=null, pendingName=null, stopRoom=null, match=null, poll=null, polling=false, frame=0, nodes=[], oldHP=500, voted=false, voting=false;
 const serverNow=()=>Date.now()+offset;
 onValue(ref(db,'.info/serverTimeOffset'),s=>{if(typeof s.val()==='number'){offset=s.val();clockReady=true;}});
 const matchRef=id=>ref(db,'matchesV1/'+id);
 const clearTimers=()=>{clearInterval(poll);poll=null;stopRoom?.();stopRoom=null;cancelAnimationFrame(frame);frame=0;};
 const cleanUI=()=>{workspace.classList.remove('playing');arena.hidden=true;$('queuePanel').hidden=true;$('soloMode').disabled=false;$('coopMode').disabled=false;$('accounts').disabled=false;$('returnSelf').disabled=false;$('modeStatus').textContent='Choose your mode';layer.replaceChildren();$('playerLeft').hidden=true;$('playerRight').hidden=true;$('prepPanel').hidden=true;$('waveBanner').hidden=true;$('resultPanel').hidden=true;match=null;nodes=[];voted=false;voting=false;oldHP=500;};
 function reset(){const id=pendingId,uid=pendingUid;generation++;clearTimers();pendingId=null;pendingUid=null;pendingName=null;status='lobby';cleanUI();if(id&&uid)cancelWaiting(id,uid).catch(()=>{});}
 async function cancelWaiting(id,uid){await get(matchRef(id));return runTransaction(matchRef(id),r=>r&&r.host===uid&&!r.guest?null:undefined,{applyLocally:false});}
 async function leave(){const id=pendingId,uid=pendingUid;generation++;clearTimers();pendingId=null;pendingUid=null;pendingName=null;status='lobby';cleanUI();if(id&&uid)await cancelWaiting(id,uid).catch(()=>{});}
 const label=n=>n==='belde'?'Belde':n;
 function queueText(s){$('queueStatus').textContent=s;}
 function lockLobby(){ $('soloMode').disabled=true;$('coopMode').disabled=true;$('accounts').disabled=true;$('returnSelf').disabled=true;$('drawer').hidden=true; }
 function start(data){
  clearTimers();status='playing';match=data;pendingId=null;pendingUid=null;pendingName=null;workspace.classList.add('playing');arena.hidden=false;$('queuePanel').hidden=true;lockLobby();$('matchKind').textContent=data.kind==='solo'?'SOLO':'CO-OP';
  $('playerRight').textContent=label(data.selfName);$('playerRight').hidden=false;$('playerLeft').textContent=label(data.otherName||'');$('playerLeft').hidden=data.kind==='solo';
  layer.replaceChildren();nodes=[];oldHP=500;voted=Boolean(data.votes?.[data.self]);voting=false;
  const crystal=document.createElement('div');crystal.className='crystal';crystal.id='crystal';const ci=new Image();ci.src='assets/monsters/crystal.webp';ci.alt='';ci.draggable=false;crystal.append(ci);layer.append(crystal);
  for(let i=0;i<WAVE.count;i++){const el=document.createElement('div');el.className='monster phantom idle';const img=new Image();img.src=path(0);img.alt='';img.draggable=false;const hp=document.createElement('div');hp.className='monster-hp';hp.title='Goblin · 10 / 10 HP';hp.innerHTML='<i></i><b>10</b>';el.append(img,hp);layer.append(el);nodes.push({el,img,last:-1});}
  $('baseHP').textContent='500 / 500';$('baseFill').style.width='100%';$('prepPanel').hidden=false;$('resultPanel').hidden=true;$('waveBanner').hidden=true;
  if(data.id)stopRoom=onValue(matchRef(data.id),s=>{if(status!=='playing'||match?.id!==data.id)return;const r=s.val();if(!r)return;if(typeof r.startAt==='number')match.startAt=r.startAt;match.votes=r.votes||{};voted=Boolean(match.votes[data.self]);},e=>{console.warn('Match sync:',e.message);});
  frame=requestAnimationFrame(render);
 }
 function fromRoom(id,r,uid){const selfHost=r.host===uid;start({kind:'coop',id,self:uid,selfName:selfHost?r.hostName:r.guestName,otherName:selfHost?r.guestName:r.hostName,players:[r.host,r.guest],startAt:r.startAt,votes:r.votes||{}});}
 function observe(id,uid,g){stopRoom?.();stopRoom=onValue(matchRef(id),s=>{if(g!==generation||status!=='queue'||pendingId!==id)return;const r=s.val();if(r?.guest&&[r.host,r.guest].includes(uid))fromRoom(id,r,uid);},e=>{if(g===generation&&status==='queue')queueText('Match connection issue: '+e.message);});}
 async function createWaiting(uid,name,g){const r=push(ref(db,'matchesV1'));await set(r,{host:uid,hostName:name,createdAt:serverTimestamp(),state:'waiting'});if(g!==generation||status!=='queue'){await cancelWaiting(r.key,uid).catch(()=>{});return;}pendingId=r.key;observe(r.key,uid,g);}
 async function tickQueue(g){
  if(polling||g!==generation||status!=='queue')return;polling=true;
  try{
   const user=identity();if(!user?.connected||!clockReady){queueText('Connecting to matchmaking…');return;}
   const uid=user.uid,name=user.name;
   if(!pendingId){await createWaiting(uid,name,g);if(g!==generation||status!=='queue'||!pendingId)return;}
   const own=pendingId;let snapshot=await get(matchRef(own));if(g!==generation||status!=='queue')return;const ownData=snapshot.val();
   if(ownData?.guest){fromRoom(own,ownData,uid);return;}
   if(!ownData||serverNow()-ownData.createdAt>90000){stopRoom?.();stopRoom=null;pendingId=null;await cancelWaiting(own,uid).catch(()=>{});return;}
   const all=(await get(query?query(ref(db,'matchesV1'),orderByChild('state'),equalTo('waiting')):ref(db,'matchesV1'))).val()||{};if(g!==generation||status!=='queue')return;
   const candidates=Object.entries(all).filter(([id,r])=>id!==own&&r.state==='waiting'&&!r.guest&&r.host!==uid&&serverNow()-r.createdAt<90000&&(r.createdAt<ownData.createdAt||(r.createdAt===ownData.createdAt&&id<own))).sort((a,b)=>a[1].createdAt-b[1].createdAt||a[0].localeCompare(b[0]));
   if(!candidates.length){queueText('Finding a teammate…');return;}
   // Cancel our own waiting slot atomically before claiming an older slot.
   const cancelled=await cancelWaiting(own,uid);if(g!==generation||status!=='queue')return;
   if(!cancelled.committed){const r=cancelled.snapshot.val();if(r?.guest)fromRoom(own,r,uid);return;}
   stopRoom?.();stopRoom=null;pendingId=null;
   for(const [id] of candidates){if(g!==generation||status!=='queue')return;await get(matchRef(id));if(g!==generation||status!=='queue')return;const result=await runTransaction(matchRef(id),r=>r&&r.state==='waiting'&&!r.guest&&r.host!==uid&&serverNow()-r.createdAt<90000?{...r,guest:uid,guestName:name,startAt:serverTimestamp(),state:'active'}:undefined,{applyLocally:false});if(result.committed){if(g===generation&&status==='queue')fromRoom(id,result.snapshot.val(),uid);return;}}
  }catch(e){if(g===generation&&status==='queue')queueText('Matchmaking: '+(e.message||String(e)));}finally{polling=false;}
 }
 $('soloMode').onclick=()=>{const u=identity();if(!u||status!=='lobby')return;const name=u.activeUid===u.uid?u.name:($('swapName').textContent||u.name);start({kind:'solo',self:u.uid,selfName:name,players:[u.uid],startAt:serverNow(),votes:{}});};
 $('coopMode').onclick=()=>{const u=identity();if(!u||status!=='lobby')return;if(u.activeUid!==u.uid){$('modeStatus').textContent='Return to your own profile for online co-op.';return;}if(!u.connected){$('modeStatus').textContent='Connect to the internet to find a teammate.';return;}status='queue';const g=++generation;pendingUid=u.uid;pendingName=u.name;lockLobby();$('queuePanel').hidden=false;queueText('Finding a teammate…');poll=setInterval(()=>tickQueue(g),1800);tickQueue(g);};
 $('cancelQueue').onclick=()=>leave();$('leaveMatch').onclick=()=>leave();$('backLobby').onclick=()=>leave();
 $('skipPrep').onclick=async()=>{if(!match||voted||voting)return;const active=match;if(!waveState(serverNow(),active.startAt,active.votes,active.players).prep)return;voting=true;$('skipPrep').disabled=true;try{if(active.kind==='solo'){active.votes[active.self]=Math.max(active.startAt,serverNow());voted=true;}else{await set(ref(db,'matchesV1/'+active.id+'/votes/'+active.self),serverTimestamp());if(match===active)voted=true;}}catch(e){if(match===active)$('voteNote').textContent='Vote failed. Try again.';}finally{if(match===active)voting=false;}};
 function render(){if(status!=='playing'||!match)return;const m=match,now=serverNow(),s=waveState(now,m.startAt,m.votes,m.players),elapsed=Math.min(s.elapsed,MONSTERS.goblin.walkMs+Math.ceil(500/3)*1500+1000);$('prepPanel').hidden=!s.prep;$('prepTime').textContent=String(s.remaining);$('skipPrep').disabled=voting||voted||!s.prep;$('skipPrep').textContent=voted?'Voted to skip':'Skip prep';$('voteNote').textContent=m.kind==='coop'?`${s.validVotes} / 2 players voted`:'Start when ready';$('waveBanner').hidden=!(s.elapsed>=0&&s.elapsed<2100);$('baseHP').textContent=`${s.hp} / ${WAVE.baseMax}`;$('baseFill').style.width=(100*s.hp/WAVE.baseMax)+'%';if(s.hp<oldHP){const crystal=$('crystal');crystal.classList.remove('hit');void crystal.offsetWidth;crystal.classList.add('hit');oldHP=s.hp;}
  const t=s.travel, walk=MONSTERS.goblin.walkMs;
  nodes.forEach((n,i)=>{let pose,frameNo,x,y;const phase=i*.23;if(s.prep){pose='idle';const f=MONSTERS.goblin.frames.idle;frameNo=f[Math.floor((now/1000+phase)*2)%f.length];x=SPAWN[i];y=31;}else if(elapsed<walk){pose='walk';const f=MONSTERS.goblin.frames.walk;frameNo=f[Math.floor((elapsed/1000+phase)*7)%f.length];x=SPAWN[i]+(TARGET[i]-SPAWN[i])*t;y=31+(TARGET_Y[i]-31)*t;}else{pose='attack';const p=((elapsed-walk-i*300+1500)%1500)/1500;frameNo=p<.25?8:p<.42?9:p<.59?10:0;x=TARGET[i];y=TARGET_Y[i];}
   n.el.className='monster '+pose+(s.prep?' phantom':'');n.el.style.left=x+'%';n.el.style.top=y+'%';n.el.style.zIndex=String(Math.floor(y*10)+i);if(frameNo!==n.last){n.last=frameNo;n.img.src=path(frameNo);}
  });
  if(s.hp<=0){$('resultPanel').hidden=false;return;}frame=requestAnimationFrame(render);
 }
 for(let i=0;i<11;i++){const img=new Image();img.src=path(i);}const preload=new Image();preload.src='assets/monsters/crystal.webp';
 return {reset,leave};
}
