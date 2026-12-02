import {KNIGHT,knightPath,resolve} from './knight.js?v=18';
import {createCombat,addDeployment,stepCombat,snapshot,dragonImpactBounds} from './combat.js?v=18';
import {createSummonBoard} from './summon-board.js?v=18';
export const MONSTERS=Object.freeze({
 dragon:Object.freeze({id:'dragon',name:'Dreadwing Dragon',hp:300,damage:12,fireDamage:45,baseDamage:3,fireBaseDamage:10,attackEvery:2000,walkMs:13500,footprint:3,flying:true,ability:{name:'Inferno',description:'Flying: only flying units can target it. Claw hits a 2 × 2 area (4 tiles) for 12 damage per unit. After three claws, charges for 3 seconds and breathes fire over 4 × 2 tiles for 45 damage per unit. Claw deals 3 damage to the crystal; fire deals 10.'},frames:{idle:[0,1,2,3,2,1],walk:[0,1,2,3,2,1],attack:[4,5,6,7,8],charge:[8,9,10,11],fire:[12,13,14,15]}}),
 summoner:Object.freeze({id:'goblin-summoner',name:'Goblin Dragonkeeper',hp:30,damage:0,baseDamage:0,attackEvery:1000,walkMs:0,footprint:1,stationary:true,ability:{name:'Dragon Bond',description:'Remains in the rear. While alive, restores 10 HP to the dragon every 1.5 seconds, up to its maximum HP.'},frames:{idle:[0,0,1,0,3],walk:[0],attack:[2,3]}}),
 guard:Object.freeze({id:'goblin',name:'Goblin Guard',hp:70,damage:2,baseDamage:0,attackEvery:1500,walkMs:0,footprint:1,stationary:true,ability:{name:'Bodyguard',description:'Defends its spawn tile. Pursues a ground enemy within 3 tiles of that spawn point, returning to its post when no eligible enemy remains in range.'},frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,9,10,0]}}),
 goblin:Object.freeze({id:'goblin',name:'Goblin',hp:10,damage:1,baseDamage:1,attackEvery:1500,walkMs:16000,footprint:1,frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,9,10,0]}}),
 warrior:Object.freeze({id:'goblin-warrior',name:'Goblin Warrior',hp:50,damage:2,baseDamage:1,attackEvery:1500,walkMs:16000*52/(0.85*Math.hypot(54,5*1166/1349)),footprint:2,ability:{name:'Bloodlust',description:'Every second alive, damage to units is multiplied by 1.01. Compounds indefinitely; base damage stays at 1.'},frames:{idle:[0,1,2,3,1,0],walk:[4,5,6,7],attack:[8,9,10,11,0]}})
});
const WAVE={prepMs:30000,baseMax:500};
export const WAVES=Object.freeze({1:[['goblin',10],['goblin',10],['goblin',10]],2:Array.from({length:5},()=>['goblin',15]),3:[['goblin',30],['warrior',50],['goblin',30]],4:[['goblin',45],['goblin',45],['warrior',80],['goblin',45],['goblin',45]],5:[['summoner',30],['guard',70],['guard',70],['guard',70],['dragon',300]]});
const formations={1:{spawn:[35,50,65],target:[40.5,50,59.5],y:[85,79.5,85]},2:{spawn:[30,40,50,60,70],target:[34,42,50,58,66],y:[85,80,78,80,85]},3:{spawn:[32,50,68],target:[37,50,63],y:[85,83,85]},4:{spawn:[28,39,50,61,72],target:[34,42,50,58,66],y:[85,80,78,80,85]},5:{spawn:[50,36,50,64,50],spawnY:[29,35,39,35,51],target:[50,36,50,64,50],y:[29,35,39,35,77]}};
export function unitDamage(type,aliveMs,number=1){const def=MONSTERS[type];const base=type==='goblin'?([1,1,1.25,1.5,1.75,2][number]??1):type==='warrior'?(number>=4?2.25:2):def.damage;return base*(type==='warrior'?Math.pow(1.01,Math.max(0,Math.floor(aliveMs/1000))):1);}
// Shared deterministic boss timing: three claw strikes, then a three-second windup.
// Tiles use board coordinates, not screen pixels.
export const BOSS_TIMING=Object.freeze({clawEvery:2000,chargeMs:3000,cycleMs:10000,clawImpactMs:700,fireImpactMs:9000});
export function dragonAttackState(elapsed){
 const t=elapsed-MONSTERS.dragon.walkMs;
 if(t<0)return {phase:'fly',hits:0,claws:0,fires:0,baseDamage:0,remaining:0,local:0,fire:false};
 const cycles=Math.floor(t/BOSS_TIMING.cycleMs),p=t%BOSS_TIMING.cycleMs;
 const claws=cycles*3+[700,2700,4700].filter(x=>p>=x).length;
 const fires=cycles+(p>=9000?1:0);
 const phase=p>=9000?'fire':p>=6000?'charge':p%2000<1250?'claw':'hover';
 return {phase,hits:claws+fires,claws,fires,baseDamage:claws*MONSTERS.dragon.baseDamage+fires*MONSTERS.dragon.fireBaseDamage,remaining:phase==='charge'?(9000-p)/1000:0,local:p,fire:phase==='fire'};
}
export function canTarget(attacker,target){return attacker.flying===true||target.flying!==true;}
export function guardTarget(post,units){return units.filter(u=>u.hp>0&&canTarget({flying:false},u)&&Math.hypot(u.x-post.x,u.y-post.y)<=3).sort((a,b)=>Math.hypot(a.x-post.x,a.y-post.y)-Math.hypot(b.x-post.x,b.y-post.y)||String(a.id).localeCompare(String(b.id)))[0]||null;}
export function dragonAreaTargets(units,x,y,fire=false){const width=fire?4:2,height=2;return units.filter(u=>u.hp>0&&u.x>=x&&u.x<x+width&&u.y>=y&&u.y<y+height);}
export function applyDragonAreaAttack(units,x,y,fire=false){const targets=new Set(dragonAreaTargets(units,x,y,fire));return units.map(u=>targets.has(u)?{...u,hp:Math.max(0,u.hp-(fire?MONSTERS.dragon.fireDamage:MONSTERS.dragon.damage))}:u);}
export function healDragon(dragonHp,summonerHp,seconds=1){return dragonHp<=0||summonerHp<=0?dragonHp:Math.min(MONSTERS.dragon.hp,dragonHp+10*Math.max(0,Math.floor(seconds/1.5)));}
export function guardStep(guard,post,units,tilesPerSecond,dt){const target=guardTarget(post,units)||post;const dx=target.x-guard.x,dy=target.y-guard.y,d=Math.hypot(dx,dy),step=Math.min(d,Math.max(0,dt)*tilesPerSecond);return d?{...guard,x:guard.x+dx/d*step,y:guard.y+dy/d*step}:guard;}
export function waveState(now,startAt,votes,players,number=1,baseMax=500){
 const valid=players.map(uid=>votes?.[uid]).filter(v=>typeof v==='number'&&v>=startAt&&v<=startAt+WAVE.prepMs);
 const go=valid.length===players.length?Math.min(startAt+WAVE.prepMs,Math.max(...valid)):startAt+WAVE.prepMs;
 const elapsed=now-go;
 const hits=WAVES[number].map(([type],i)=>{const d=MONSTERS[type],strikeOffset=375+i*150;if(d.stationary)return 0;if(type==='dragon')return dragonAttackState(elapsed).hits;return Math.max(0,Math.floor((elapsed-d.walkMs-strikeOffset)/d.attackEvery)+1);});
 const damage=WAVES[number].map(([type],i)=>type==='dragon'?dragonAttackState(elapsed).baseDamage:hits[i]*MONSTERS[type].baseDamage);
 const hp=Math.max(0,baseMax-damage.reduce((a,b)=>a+b,0));
 return {go,elapsed,prep:elapsed<0,remaining:Math.max(0,Math.ceil(-elapsed/1000)),hp,hits,validVotes:valid.length,travel:Math.min(1,Math.max(0,elapsed/MONSTERS.goblin.walkMs))};
}
export function matchState(now,m){let base=500,number=1,startAt=m.startAt,votes=m.votes||{};
 for(let n=2;n<=5;n++){const next=m.testWaves?.[n];if(!next||typeof next.startAt!=='number'||next.startAt<startAt||next.startAt>now)break;const previous=waveState(next.startAt,startAt,votes,m.players,number,base);base=previous.hp;number=n;startAt=next.startAt;votes=next.votes||{};}
 return {...waveState(now,startAt,votes,m.players,number,base),number,startAt,votes};
}
const $=id=>document.getElementById(id), path=(type,i)=>`assets/monsters/${MONSTERS[type].id}-${String(i).padStart(2,'0')}.webp${type==='dragon'?'?v=13':type==='warrior'&&(i===6||i===7)?'?v=11':''}`;
// Sprite atlases contain eight frames per action. Each compass direction has its own atlas.
const transparentPixel='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export function directionalSprite(type,dir){const key=type==='guard'?'goblin':type;return `assets/animation/${key}-${((dir%8)+8)%8}.webp?v=18`;}
export function animationFrame(type,actor,pose,time,now){
 const dir=Number.isInteger(actor.dir)?((actor.dir%8)+8)%8:(type==='knight'?0:4);
 let row=0,col=0,progress=0;
 if(pose==='walk'||pose==='hover'){row=1;const duration=type==='dragon'?680:type==='warrior'?1050:type==='knight'?1050:850;col=Math.floor(now/duration*8)%8;}
 else if(pose==='attack'||pose==='heal'||pose==='fire'||pose==='charge'){
  row=pose==='charge'?3:pose==='fire'?4:2;
  const length=pose==='charge'?3:pose==='fire'?.85:pose==='heal'?.28:type==='knight'?.42:type==='dragon'?.65:.45;
  const end=pose==='charge'?actor.chargeUntil:pose==='fire'?actor.fireUntil:actor.attackUntil;
  progress=Math.max(0,Math.min(.999,1-((end||0)-time)/length));col=Math.min(7,Math.floor(progress*8));
 }else{col=Math.floor(now/(type==='dragon'?95:250))%8;}
 return {dir,row,col,progress,url:directionalSprite(type,dir)};
}
function directArt(n,type,actor,pose,frame,time,now){
 const f=animationFrame(type,actor,pose,time,now);
 if(n.last!==f.url){n.last=f.url;n.img.src=transparentPixel;n.img.style.backgroundImage=`url("${f.url}")`;}
 n.img.style.backgroundPosition=`${f.col/7*100}% ${f.row/4*100}%`;
 n.el.dataset.facing=String(f.dir);n.el.classList.add('atlas18');n.el.classList.remove('directional');
}
export function createBattleController(api){
 const {db,ref,get,set,push,onValue,runTransaction,serverTimestamp,identity,query,orderByChild,equalTo}=api;
 const workspace=document.querySelector('.workspace'), arena=document.querySelector('.arena-shell'), field=$('field'), layer=$('battleLayer');
 let offset=0, clockReady=false, status='lobby', generation=0, pendingId=null, pendingUid=null, pendingName=null, stopRoom=null, match=null, poll=null, polling=false, frame=0, nodes=[], oldHP=500, voted=false, voting=false;
 let currentWave=0,selected=null,advancing=false;
 let sim=null,remoteCombat=null,remotePlans={},friendlyNodes=new Map(),lastTick=0,lastPublish=0,finishedAt=0,writing=false,selectedAlly=null;
 const isHost=()=>match?.kind==='solo'||match?.self===match?.players[0];
 const board=createSummonBoard($('summonBoard'),{onDeploy:detail=>{if(!match||!sim&&isHost())return;if(isHost())addDeployment(sim,detail.owner,detail.cycle,detail.units);else{const m=match;const payload={at:serverNow(),units:detail.units.map(({unitId,cell,rank,level})=>({unitId,cell,rank,level}))};set(ref(db,collections[m.roomKind]+'/'+m.id+'/deployments/'+m.self+'/'+detail.wave+'/'+detail.cycle),payload).catch(e=>{$('battleNotice').textContent='Deployment failed. '+e.message;});}}});
 $('layoutKnight')?.addEventListener('click',()=>{$('knightInfo').hidden=!$('knightInfo').hidden;});
 field.addEventListener('summoning:enemy-defeated',e=>{const d=e.detail;if(d?.wave===currentWave)board.enemyKilled(d.wave,d.enemyId,d.position);});
 const serverNow=()=>Date.now()+offset;
 onValue(ref(db,'.info/serverTimeOffset'),s=>{if(typeof s.val()==='number'){offset=s.val();clockReady=true;}});
 const roomTTL=300000, collections={public:'publicRoomsV2',private:'privateRoomsV2'};
 const matchRef=(id,kind)=>ref(db,collections[kind]+'/'+id);
 let pendingKind=null,stopList=null,publicData={},busy=false;
 const waitingValid=r=>r&&r.state==='waiting'&&!r.guest&&typeof r.createdAt==='number'&&serverNow()-r.createdAt<roomTTL;
 const codeAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>codeAlphabet[b%32]).join('');
 const setBusy=v=>{busy=v;for(const id of ['createPublic','createPrivate','joinPrivate','cancelQueue','closeRoom'])$(id).disabled=v;for(const el of $('publicRooms').querySelectorAll('button'))el.disabled=v;};
 const clearTimers=()=>{clearInterval(poll);poll=null;stopList?.();stopList=null;stopRoom?.();stopRoom=null;cancelAnimationFrame(frame);frame=0;};
 const lobbyNav=$('lobbyNav');
 function setPage(page){workspace.dataset.lobbyPage=page;$('shopPage').hidden=page!=='shop';$('layoutPage').hidden=page!=='layout';for(const tab of lobbyNav.querySelectorAll('.lobby-tab')){const active=tab.dataset.page===page;tab.classList.toggle('selected',active);if(active)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');}}
 for(const tab of lobbyNav.querySelectorAll('.lobby-tab:not(.locked)'))tab.addEventListener('click',()=>{if(status==='lobby')setPage(tab.dataset.page);});setPage('battle');
 const cleanUI=()=>{sim=null;remoteCombat=null;remotePlans={};friendlyNodes.clear();selectedAlly=null;lastTick=lastPublish=finishedAt=0;writing=false;board.reset();setPage('battle');workspace.classList.remove('playing','browsing');setBusy(false);arena.hidden=true;$('queuePanel').hidden=true;$('soloMode').disabled=false;$('coopMode').disabled=false;$('accounts').disabled=false;$('returnSelf').disabled=false;$('modeStatus').textContent='';layer.replaceChildren();$('playerLeft').hidden=true;$('playerRight').hidden=true;$('prepPanel').hidden=true;$('waveBanner').hidden=true;$('resultPanel').hidden=true;match=null;nodes=[];voted=false;voting=false;oldHP=500;currentWave=0;selected=null;advancing=false;$('enemyDetails').hidden=true;};
 function reset(){const id=pendingId,uid=pendingUid,kind=pendingKind;generation++;clearTimers();pendingId=null;pendingUid=null;pendingKind=null;pendingName=null;status='lobby';cleanUI();if(id&&uid)cancelWaiting(id,uid,kind).catch(()=>{});}
 async function cancelWaiting(id,uid,kind){await get(matchRef(id,kind));return runTransaction(matchRef(id,kind),r=>r&&r.host===uid&&!r.guest?null:undefined,{applyLocally:false});}
 async function leave(){if(busy)return;if(status==='queue'&&pendingId){await closeWaiting();return;}reset();}
 const label=n=>n==='belde'?'Belde':n;
 function queueText(s){$('queueStatus').textContent=s;}
 function lockLobby(){ $('soloMode').disabled=true;$('coopMode').disabled=true;$('accounts').disabled=true;$('returnSelf').disabled=true;$('drawer').hidden=true; }
 function start(data){
  clearTimers();sim=null;remoteCombat=null;remotePlans={};friendlyNodes.clear();selectedAlly=null;lastTick=lastPublish=finishedAt=0;writing=false;status='playing';match=data;pendingId=null;pendingUid=null;pendingKind=null;pendingName=null;setBusy(false);workspace.classList.remove('browsing');workspace.classList.add('playing');layer.classList.toggle('remote-combat',data.kind==='coop'&&data.self!==data.players[0]);arena.hidden=false;$('queuePanel').hidden=true;lockLobby();$('matchKind').textContent='';
  $('playerRight').textContent=label(data.selfName);$('playerRight').hidden=false;$('playerLeft').textContent=label(data.otherName||'');$('playerLeft').hidden=data.kind==='solo';
  layer.replaceChildren();nodes=[];oldHP=500;currentWave=0;selected=null;advancing=false;$('enemyDetails').hidden=true;voted=Boolean(data.votes?.[data.self]);voting=false;
  const crystal=document.createElement('div');crystal.className='crystal';crystal.id='crystal';const ci=new Image();ci.src='assets/monsters/crystal.webp?v=11';ci.alt='';ci.draggable=false;crystal.append(ci);layer.append(crystal);
  $('baseHP').textContent='500 / 500';$('baseFill').style.width='100%';$('prepPanel').hidden=false;$('resultPanel').hidden=true;$('waveBanner').hidden=true;
  if(data.id)stopRoom=onValue(matchRef(data.id,data.roomKind),s=>{if(status!=='playing'||match?.id!==data.id)return;const r=s.val();if(!r)return;if(typeof r.startAt==='number')match.startAt=r.startAt;match.votes=r.votes||{};match.testWaves=r.testWaves||{};remoteCombat=r.combat||null;remotePlans=r.deployments||{};},e=>{console.warn('Match sync:',e.message);});
  board.begin(data);frame=requestAnimationFrame(render);
 }
 function fromRoom(id,r,uid,kind){if(!r||r.state!=='active'||!r.guest||typeof r.startAt!=='number'||![r.host,r.guest].includes(uid))return;const selfHost=r.host===uid;start({kind:'coop',roomKind:kind,id,self:uid,selfName:selfHost?r.hostName:r.guestName,otherName:selfHost?r.guestName:r.hostName,players:[r.host,r.guest],startAt:r.startAt,votes:r.votes||{},testWaves:r.testWaves||{}});}
 function observe(id,uid,kind,g){stopRoom?.();stopRoom=onValue(matchRef(id,kind),s=>{if(g!==generation||status!=='queue'||pendingId!==id)return;const r=s.val();if(r?.guest&&[r.host,r.guest].includes(uid))fromRoom(id,r,uid,kind);},e=>{if(g===generation&&status==='queue')queueText('Room connection issue: '+e.message);});}
 function showOptions(){ $('roomOptions').hidden=false;$('waitingRoom').hidden=true;$('cancelQueue').hidden=false;drawPublic(); }
 function drawPublic(){if(status!=='queue'||pendingId)return;const u=identity();const list=Object.entries(publicData).filter(([id,r])=>waitingValid(r)&&r.host!==u?.uid).sort((a,b)=>b[1].createdAt-a[1].createdAt);$('roomCount').textContent=list.length+' open';const host=$('publicRooms');host.replaceChildren();if(!list.length){const d=document.createElement('div');d.className='room-empty';d.textContent='No open rooms. Create one to get started.';host.append(d);return;}for(const [id,r] of list){const row=document.createElement('div');row.className='room-row';const info=document.createElement('div');info.className='room-row-info';const title=document.createElement('strong');title.textContent=r.roomName;const sub=document.createElement('small');sub.textContent='Host: '+label(r.hostName)+' · 1 / 2 players';info.append(title,sub);const btn=document.createElement('button');btn.textContent='Join';btn.disabled=busy;btn.onclick=()=>joinRoom('public',id);row.append(info,btn);host.append(row);}}
 function openBrowser(){const u=identity();if(!u||!u.connected||!clockReady){$('modeStatus').textContent='Connect to the internet to find a teammate.';return;}status='queue';const g=++generation;lockLobby();workspace.classList.add('browsing');$('queuePanel').hidden=false;$('roomName').value='';$('joinCode').value='';publicData={};queueText('');showOptions();stopList=onValue(query(ref(db,collections.public),orderByChild('state'),equalTo('waiting')),s=>{if(g!==generation||status!=='queue')return;publicData=s.val()||{};drawPublic();},e=>{if(g===generation)queueText('Room list unavailable: '+e.message);});poll=setInterval(()=>{if(g!==generation||status!=='queue')return;if(!pendingId){drawPublic();return;}const left=Math.max(0,Math.ceil((roomTTL-(serverNow()-pendingCreatedAt))/1000));$('waitingExpiry').textContent=left?'Room closes in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Room expired.';if(!left&&!busy)closeWaiting(true);},1000);}
 let pendingCreatedAt=0;
 async function createRoom(kind){if(busy||status!=='queue'||pendingId)return;const u=identity();if(!u?.connected)return queueText('Reconnect first.');const name=$('roomName').value.trim();if(!name||name.length>32)return queueText('Enter a room name (1–32 characters).');const g=generation;setBusy(true);queueText('Creating room…');try{let id,result;for(let tries=0;tries<5;tries++){id=kind==='private'?makeCode():push(ref(db,collections.public)).key;const rr=matchRef(id,kind);if(kind==='private'){try{await set(rr,{host:u.uid,hostName:u.name,roomName:name,createdAt:serverTimestamp(),state:'waiting'});result={committed:true,snapshot:await get(rr)};}catch(e){if(tries===4)throw e;continue;}}else{await get(rr);result=await runTransaction(rr,r=>r?undefined:{host:u.uid,hostName:u.name,roomName:name,createdAt:serverTimestamp(),state:'waiting'},{applyLocally:false});}if(result.committed)break;}if(!result?.committed)throw Error('Could not reserve a room. Try again.');if(g!==generation||status!=='queue'){await cancelWaiting(id,u.uid,kind).catch(()=>{});return;}pendingId=id;pendingKind=kind;pendingUid=u.uid;pendingCreatedAt=result.snapshot.val().createdAt;$('roomOptions').hidden=true;$('waitingRoom').hidden=false;$('cancelQueue').hidden=true;$('waitingName').textContent=name;$('waitingType').textContent=kind==='private'?'PRIVATE ROOM':'PUBLIC ROOM';$('waitingCodeRow').hidden=kind!=='private';$('waitingCode').textContent=kind==='private'?id:'';$('waitingHost').textContent=label(u.name);$('waitingExpiry').textContent='Room closes in 5:00';queueText('Waiting for a teammate. The match starts when someone joins.');observe(id,u.uid,kind,g);}catch(e){if(g===generation)queueText('Could not create room: '+(e.message||e));}finally{if(g===generation)setBusy(false);}}
 async function joinRoom(kind,id){if(busy||status!=='queue'||pendingId)return;const u=identity();if(!u?.connected)return queueText('Reconnect first.');if(kind==='private'&&!/^[A-HJ-NP-Z2-9]{8}$/.test(id))return queueText('Enter a valid 8-character room code.');const g=generation;setBusy(true);queueText('Joining room…');try{const rr=matchRef(id,kind);const existing=await get(rr);if(g!==generation)return;let result;if(kind==='private'){const r=existing.val();if(!waitingValid(r)||r.host===u.uid){queueText('Room not found, already full, or expired.');return;}await set(rr,{...r,guest:u.uid,guestName:u.name,startAt:serverTimestamp(),state:'active'});result={committed:true,snapshot:await get(rr)};}else result=await runTransaction(rr,r=>waitingValid(r)&&r.host!==u.uid?{...r,guest:u.uid,guestName:u.name,startAt:serverTimestamp(),state:'active'}:undefined,{applyLocally:false});if(g!==generation)return;if(result.committed){fromRoom(id,result.snapshot.val(),u.uid,kind);}else queueText('Room not found, already full, or expired.');}catch(e){if(g===generation)queueText('Could not join room. It may be full, closed or expired.');}finally{if(g===generation)setBusy(false);}}
 async function closeWaiting(expired=false){if(busy||!pendingId)return;const g=generation,id=pendingId,uid=pendingUid,kind=pendingKind;setBusy(true);try{const result=await cancelWaiting(id,uid,kind);if(g!==generation||status!=='queue')return;if(result.snapshot.val()?.guest){fromRoom(id,result.snapshot.val(),uid,kind);return;}stopRoom?.();stopRoom=null;pendingId=null;pendingUid=null;pendingKind=null;showOptions();queueText(expired?'Room expired. You can create another.':'Room closed.');}catch(e){if(g===generation)queueText('Could not close room. Reconnect and try again.');}finally{if(g===generation)setBusy(false);}}
 $('createPublic').onclick=()=>createRoom('public');$('createPrivate').onclick=()=>createRoom('private');$('joinPrivate').onclick=()=>joinRoom('private',$('joinCode').value.trim().toUpperCase());$('joinCode').oninput=()=>{$('joinCode').value=$('joinCode').value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);};$('joinCode').onkeydown=e=>{if(e.key==='Enter')$('joinPrivate').click();};$('closeRoom').onclick=()=>closeWaiting();$('copyRoomCode').onclick=async()=>{try{await navigator.clipboard.writeText($('waitingCode').textContent);queueText('Code copied. Share it with your teammate.');}catch(e){queueText('Copy the displayed code manually.');}};
 $('soloMode').onclick=()=>{const u=identity();if(!u||status!=='lobby')return;const name=u.activeUid===u.uid?u.name:($('swapName').textContent||u.name);start({kind:'solo',self:u.uid,selfName:name,players:[u.uid],startAt:serverNow(),votes:{}});};
 $('coopMode').onclick=()=>{const u=identity();if(!u||status!=='lobby')return;if(u.activeUid!==u.uid){$('modeStatus').textContent='Return to your own profile for online co-op.';return;}openBrowser();};
 $('cancelQueue').onclick=()=>leave();$('leaveMatch').onclick=()=>leave();$('backLobby').onclick=()=>leave();
 function drawDragonImpact(n,e,pose,time){
  const svg=n.area;if(!svg)return;
  const fire=pose==='charge'||pose==='fire',claw=pose==='attack',aim=e.aim;
  const elapsed=claw?Math.max(0,.65-(e.attackUntil-time)):pose==='fire'?Math.max(0,.85-(e.fireUntil-time)):0;
  const mode=!aim?'':pose==='charge'?'fire-warning':pose==='fire'?'fire-hit':claw?(elapsed<.30?'claw-warning':'claw-hit'):'';
  if(!mode){if(svg.dataset.mode)svg.replaceChildren();svg.dataset.mode='';return;}
  const r=dragonImpactBounds(aim,fire),key=mode+':'+aim.x+':'+aim.y;
  const ns='http://www.w3.org/2000/svg';const make=(tag,attrs={},parent=svg)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el;};
  if(svg.dataset.key!==key||svg.dataset.mode!==mode){svg.replaceChildren();svg.dataset.key=key;svg.dataset.mode=mode;
   for(let j=0;j<2;j++)for(let i=0;i<r.columns;i++){const x=r.x+i*6,y=r.y+j*5.4;make('polygon',{points:`${x},${y} ${x+6},${y} ${x+6},${y+5.4} ${x},${y+5.4}`});}
   if(mode==='fire-hit'){
    const defs=make('defs'),gradient=make('linearGradient',{id:'flame18-gradient',gradientUnits:'userSpaceOnUse'},defs);make('stop',{offset:'0%','stop-color':'#fff6ba'},gradient);make('stop',{offset:'35%','stop-color':'#ffca45'},gradient);make('stop',{offset:'100%','stop-color':'#f04412','stop-opacity':'.4'},gradient);
    const beam=make('g',{class:'flame18-beam'});make('path',{class:'flame18-cone',fill:'url(#flame18-gradient)'},beam);make('path',{class:'flame18-core',fill:'none',stroke:'#fff2a3','stroke-linecap':'round'},beam);make('path',{class:'flame18-stream',fill:'none',stroke:'#ffb837','stroke-linecap':'round'},beam);
    for(let i=0;i<12;i++)make('circle',{class:'flame18-ember',r:'.35',fill:i%2?'#ffb240':'#fff1a7'},beam);
   }
   if(mode==='claw-hit'){const slashes=make('g',{class:'claw18-slashes'});for(let i=0;i<3;i++)make('path',{fill:'none',stroke:i===1?'#fff5cc':'#ffb85d','stroke-linecap':'round','stroke-width':'.65'},slashes);}
  }
  // The actor's anchor is its ground position. Mouth offsets follow the new atlas poses.
  const d=Number.isInteger(e.dir)?e.dir:4,ang=d*Math.PI/4,dx=Math.sin(ang),dy=-Math.cos(ang);
  const mx=e.x+dx*7.3,my=e.y-13.1+dy*5.5;
  if(mode==='fire-hit'){
   const g=svg.querySelector('.flame18-beam'),tx=aim.x,ty=aim.y,vx=tx-mx,vy=ty-my,len=Math.max(.01,Math.hypot(vx,vy)),nx=-vy/len,ny=vx/len;
   const half=2.7+Math.sin(elapsed*24)*.35,spread=5.3;
   const grad=svg.querySelector('linearGradient');for(const [k,v] of Object.entries({x1:mx,y1:my,x2:tx,y2:ty}))grad.setAttribute(k,v);
   g.querySelector('.flame18-cone').setAttribute('d',`M ${mx} ${my} Q ${mx+vx*.45+nx*half} ${my+vy*.45+ny*half} ${tx+nx*spread} ${ty+ny*spread} Q ${tx+vx*.07} ${ty+vy*.07} ${tx-nx*spread} ${ty-ny*spread} Q ${mx+vx*.45-nx*half} ${my+vy*.45-ny*half} ${mx} ${my} Z`);
   const line=`M ${mx} ${my} Q ${mx+vx*.54+nx*.35} ${my+vy*.54+ny*.35} ${tx} ${ty}`;
   for(const [cl,w] of [['.flame18-core',1.2],['.flame18-stream',2.6]]){const q=g.querySelector(cl);q.setAttribute('d',line);q.setAttribute('stroke-width',w);}
   g.querySelectorAll('circle').forEach((q,i)=>{const p=(elapsed*2.6+i/12)%1,side=Math.sin(i*12.98+elapsed*16)*p*3;q.setAttribute('cx',mx+vx*p+nx*side);q.setAttribute('cy',my+vy*p+ny*side);q.setAttribute('opacity',Math.sin(p*Math.PI)*.95);});
   g.style.opacity=String(Math.min(1,elapsed*13,Math.max(0,(.85-elapsed)*9)));
  }
  if(mode==='claw-hit'){
   const g=svg.querySelector('.claw18-slashes'),vx=aim.x-e.x,vy=aim.y-e.y,l=Math.max(.01,Math.hypot(vx,vy)),ux=vx/l,uy=vy/l,nx=-uy,ny=ux;
   g.querySelectorAll('path').forEach((q,i)=>{const off=(i-1)*1.4,x=aim.x+nx*off,y=aim.y+ny*off;q.setAttribute('d',`M ${x-ux*3-nx*2.6} ${y-uy*3-ny*2.6} Q ${x+ux*2} ${y+uy*2} ${x+ux*3+nx*2.6} ${y+uy*3+ny*2.6}`);});
   g.style.opacity=String(Math.max(0,1-(elapsed-.3)/.35));
  }
 }
 function rebuild(number){
  for(const n of friendlyNodes.values())n.el.remove();friendlyNodes.clear();selectedAlly=null;
  for(const n of nodes){n.el.remove();n.area?.remove();}nodes=[];selected=null;$('enemyDetails').hidden=true;currentWave=number;
  $('waveTitle').textContent='WAVE '+number;$('waveBanner').textContent='Wave '+number;$('resultWave').textContent='Wave '+number+' · Defeat';
  for(const type of new Set(WAVES[number].map(x=>x[0])))for(let d=0;d<8;d++){const im=new Image();im.src=directionalSprite(type,d);}
  for(const [i,[type,hp]] of WAVES[number].entries()){
   const def=MONSTERS[type],el=document.createElement('div');el.className='monster phantom idle'+(['warrior','dragon','summoner','guard'].includes(type)?' '+type:'');el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`Inspect ${def.name}, ${hp} HP`);
   const img=new Image();img.src=path(type,0);img.alt='';img.draggable=false;
   const bar=document.createElement('div');bar.className='monster-hp';const fill=document.createElement('i'),text=document.createElement('b');text.textContent=String(hp);bar.append(fill,text);el.append(img,bar);layer.append(el);
   const n={el,img,last:-1,type,hp,i,fill,text};if(type==='dragon'){const area=document.createElementNS('http://www.w3.org/2000/svg','svg');area.setAttribute('viewBox','0 0 100 100');area.setAttribute('preserveAspectRatio','none');area.setAttribute('aria-hidden','true');area.setAttribute('class','dragon-area');layer.prepend(area);n.area=area;const charge=document.createElement('span');charge.className='dragon-charge';el.append(charge);n.charge=charge;} nodes.push(n);el.onclick=e=>{e.stopPropagation();selectEnemy(n);};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectEnemy(n);}};
  }
 }
 function selectEnemy(n){selectedAlly=null;selected=n;for(const node of nodes)node.el.classList.toggle('selected',node===n);$('enemyDetails').hidden=false;const def=MONSTERS[n.type];$('enemyPortrait').src=path(n.type,0);$('enemyName').textContent=def.name;$('enemyHP').textContent=n.hp+' / '+n.hp;$('enemyAbility').hidden=!def.ability;$('enemyAbilityName').textContent=def.ability?.name||'';$('enemyAbilityText').textContent=def.ability?.description||'';if(match)updateDetails(matchState(serverNow(),match));}
 function updateDetails(s){if(!selected)return;const def=MONSTERS[selected.type],alive=Math.max(0,s.elapsed);const damage=unitDamage(selected.type,alive,s.number);$('enemyDamage').textContent=damage>=10000?damage.toExponential(2):Number(damage.toFixed(2)).toString();$('enemyBaseDamage').textContent=selected.type==='dragon'?'3 / 10':String(def.baseDamage);$('enemyMultiplier').textContent=selected.type==='warrior'?(Math.pow(1.01,Math.floor(alive/1000)).toFixed(2)+'× damage · '+Math.floor(alive/1000)+'s alive'):selected.type==='dragon'?'Fire damage: 45 · Flying · '+(s.prep?'Preparing':selected.current?.pose||'idle'):selected.type==='summoner'?'Healing: 10 HP / 1.5s':selected.type==='guard'?'Guard radius: 3 tiles · Ground':'';}
 $('closeEnemy').onclick=()=>{selectedAlly=null;selected=null;$('enemyDetails').hidden=true;nodes.forEach(n=>n.el.classList.remove('selected'));};
 $('testNextWave').onclick=async()=>{if(!match||advancing)return;const m=match,s=matchState(serverNow(),m);if(s.number>=5||oldHP<=0||m.kind==='coop'&&m.self!==m.players[0])return;advancing=true;$('testNextWave').disabled=true;const next=s.number+1;try{if(m.kind==='solo'){m.testWaves??={};m.testWaves[next]={startAt:serverNow(),votes:{}};}else{await set(ref(db,collections[m.roomKind]+'/'+m.id+'/testWaves/'+next+'/startAt'),serverTimestamp());}}catch(e){$('battleNotice').textContent='Could not advance the test wave: '+e.message;}finally{if(match===m)advancing=false;}};
 $('skipPrep').onclick=async()=>{if(!match||voting)return;const active=match,s=matchState(serverNow(),active);if(!s.prep||s.votes[active.self])return;voting=true;$('skipPrep').disabled=true;try{if(active.kind==='solo'){const votes=s.number===1?active.votes:active.testWaves[s.number].votes;votes[active.self]=Math.max(s.startAt,serverNow());}else{const sub=s.number===1?'votes':'testWaves/'+s.number+'/votes';await set(ref(db,collections[active.roomKind]+'/'+active.id+'/'+sub+'/'+active.self),serverTimestamp());}}catch(e){if(match===active)$('battleNotice').textContent='Vote failed. Try again.';}finally{if(match===active)voting=false;}};
 function actorNode(a){let n=friendlyNodes.get(a.id);if(n)return n;const el=document.createElement('div');el.className='monster friendly';el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label','Inspect Knight');const img=new Image();img.src=knightPath(0);img.alt='';const bar=document.createElement('div');bar.className='monster-hp';const fill=document.createElement('i'),text=document.createElement('b');bar.append(fill,text);el.append(img,bar);layer.append(el);n={el,img,fill,text,last:-1};friendlyNodes.set(a.id,n);el.onclick=e=>{e.stopPropagation();selected=null;selectedAlly=a.id;$('enemyDetails').hidden=false;};el.onkeydown=e=>{if(e.key==='Enter'){selected=null;selectedAlly=a.id;$('enemyDetails').hidden=false;}};return n;}
 function showAlly(a){const buff=resolve(a.hp,a.maxHp);$('enemyPortrait').src=KNIGHT.icon;$('enemyName').textContent='Knight';$('enemyHP').textContent=Math.ceil(a.hp)+' / '+a.maxHp;$('enemyDamage').textContent=(a.damage*buff.damage).toFixed(2);$('enemyBaseDamage').textContent='—';$('enemyAbility').hidden=false;$('enemyAbilityName').textContent='Resolve';$('enemyAbilityText').textContent='Up to +30% damage and +25% attack speed as HP falls.';$('enemyMultiplier').textContent='+'+Math.round((buff.damage-1)*100)+'% DMG · +'+Math.round((buff.speed-1)*100)+'% ATK SPD';}
 function render(){if(status!=='playing'||!match)return;const m=match,now=serverNow(),s=matchState(now,m),number=s.number,form=formations[number],host=isHost();
  if(currentWave!==number){const carry=sim?.hp??remoteCombat?.hp??oldHP;rebuild(number);sim=host?createCombat(number,form,WAVES[number],MONSTERS,carry):null;lastTick=now;finishedAt=0;$('battleNotice').textContent='';}
  const live=host?sim:(remoteCombat?.number===number?remoteCombat:null);s.hp=live?.hp??oldHP;
  // Board ticks for both players; host resolves all combat and guest only publishes its own deployments.
  board.tick(s,m);
  if(host&&sim&&!s.prep&&!sim.done){for(const owner of m.players){if(owner===m.self)continue;for(const [cy,plan] of Object.entries(remotePlans[owner]?.[number]||{})){const cycle=Number(cy);if(Number.isInteger(cycle)&&cycle>=0&&cycle<=Math.floor(Math.max(0,s.elapsed)/15000))addDeployment(sim,owner,cycle,Array.isArray(plan.units)?plan.units:Object.values(plan.units||{}));}}
   const dt=Math.min(.25,Math.max(0,(now-lastTick)/1000));let remaining=dt;while(remaining>1e-6){const step=Math.min(.05,remaining);stepCombat(sim,step,MONSTERS,unitDamage);remaining-=step;}}
  lastTick=now;const state=host?sim:live;s.hp=state?.hp??oldHP;
  if(host&&m.kind==='coop'&&sim&&!writing&&(now-lastPublish>250||sim.done&&!finishedAt)){writing=true;lastPublish=now;set(ref(db,collections[m.roomKind]+'/'+m.id+'/combat'),snapshot(sim)).catch(e=>{$('battleNotice').textContent='Combat sync: '+e.message;}).finally(()=>{if(match===m)writing=false;});}
  voted=Boolean(s.votes[m.self]);$('prepPanel').hidden=!s.prep;$('prepTime').textContent=String(s.remaining);$('skipPrep').disabled=voting||voted||!s.prep;$('skipPrep').textContent=voted?'Ready':'Skip';$('voteNote').textContent=m.kind==='coop'?`${s.validVotes}/2`:'';$('waveBanner').hidden=!(s.elapsed>=0&&s.elapsed<2100);$('baseHP').textContent=`${s.hp} / ${WAVE.baseMax}`;$('baseFill').style.width=(100*s.hp/WAVE.baseMax)+'%';$('testNextWave').hidden=number>=5||!host;$('testNextWave').disabled=advancing||s.hp<=0;$('testNextWave').textContent='Next';if(s.hp<oldHP){const crystal=$('crystal');crystal.classList.remove('hit');void crystal.offsetWidth;crystal.classList.add('hit');}oldHP=s.hp;
  const enemies=state?.enemies||[];const allies=state?.allies||[];const time=state?.t||0;
  nodes.forEach((n,i)=>{const def=MONSTERS[n.type],e=enemies[i]||{x:form.spawn[i],y:form.spawnY?.[i]??31,hp:n.hp,maxHp:n.hp,pose:'idle',attackUntil:0},phase=i*.23,pose=s.prep?'idle':e.pose||'idle';n.current=e;n.el.hidden=e.hp<=0;n.el.style.display=e.hp<=0?'none':'';if(e.hp<=0){n.area?.replaceChildren();return;}let f=def.frames[pose==='hover'?'walk':pose]||def.frames.idle,frameNo=f[Math.floor((now/1000+phase)*(pose==='walk'?7:3))%f.length];let extra='';
   if(n.type==='dragon'){if(pose==='attack'){const q=Math.max(0,.65-(e.attackUntil-time));frameNo=[4,5,6,7,8][Math.min(4,Math.floor(q/.13))];}else if(pose==='charge'){const left=Math.max(0,e.chargeUntil-time);frameNo=left>2.25?8:left>1.5?9:left>.65?10:11;extra=' charging';n.charge.textContent='FIRE '+left.toFixed(1)+'s';}else if(pose==='fire'){frameNo=[12,13,14,15][Math.min(3,Math.floor(Math.max(0,.85-(e.fireUntil-time))/.21))];extra=' breathing-fire';}drawDragonImpact(n,e,pose,time);}
   else if(pose==='attack'){const q=Math.max(0,.45-(e.attackUntil-time));const ff=def.frames.attack;frameNo=ff[Math.min(ff.length-1,Math.floor(q/.45*ff.length))];}else if(n.type==='summoner'&&e.attackUntil>time){frameNo=2;extra=' healing';}
   n.el.className='monster '+pose+(s.prep?' phantom':'')+(['warrior','dragon','summoner','guard'].includes(n.type)?' '+n.type:'')+(selected===n?' selected':'')+extra;n.el.style.left=e.x+'%';n.el.style.top=e.y+'%';n.el.style.zIndex=String(Math.floor(e.y*10)+i);n.text.textContent=Math.ceil(e.hp);n.fill.style.width=100*e.hp/e.maxHp+'%';directArt(n,n.type,e,n.type==='summoner'&&e.attackUntil>time?'heal':pose,frameNo,time,now);
  });
  const ids=new Set();for(const a of allies){if(!a||a.hp<=0||a.ready>time)continue;ids.add(a.id);const n=actorNode(a),pose=a.pose||'idle',buff=resolve(a.hp,a.maxHp);let frameNo=pose==='walk'?[4,5,6,7][Math.floor(now/150)%4]:pose==='attack'?[8,9,10,11,12,13][Math.min(5,Math.floor(Math.max(0,.42-(a.attackUntil-time))/.07))]:Math.floor(now/350)%4;n.el.className='monster friendly '+pose+(selectedAlly===a.id?' selected':'');n.el.style.left=a.x+'%';n.el.style.top=a.y+'%';n.el.style.zIndex=String(Math.floor(a.y*10));n.fill.style.width=100*a.hp/a.maxHp+'%';n.text.textContent=Math.ceil(a.hp);directArt(n,'knight',a,pose,frameNo,time,now);if(selectedAlly===a.id)showAlly(a);}
  for(const [id,n] of friendlyNodes)if(!ids.has(id)){n.el.remove();friendlyNodes.delete(id);if(selectedAlly===id){selectedAlly=null;$('enemyDetails').hidden=true;}}
  for(const kill of state?.kills||[])if(kill)board.enemyKilled(number,kill.id,kill);
  if(selected){if(selected.current?.hp<=0){selected=null;$('enemyDetails').hidden=true;}else{updateDetails({...s,elapsed:time*1000});$('enemyHP').textContent=Math.ceil(selected.current?.hp??selected.hp)+' / '+selected.hp;}}
  if(s.hp<=0){$('resultPanel').querySelector('h2').textContent='Base destroyed';$('resultWave').textContent='Wave '+number+' · Defeat';$('resultPanel').hidden=false;board.tick(s,m);return;}
  if(state?.done&&s.hp>0){if(!finishedAt)finishedAt=now;if(number===5){$('resultPanel').querySelector('h2').textContent='Victory';$('resultWave').textContent='Wave 5';$('resultPanel').hidden=false;return;}if(host&&now-finishedAt>1600&&!advancing)$('testNextWave').click();}
  frame=requestAnimationFrame(render);
 }
 for(let i=0;i<16;i++){const im=new Image();im.src=knightPath(i);}for(const type of ['goblin','knight'])for(let d=0;d<8;d++){const im=new Image();im.src=directionalSprite(type,d);}
 for(const [type,def] of Object.entries(MONSTERS))for(const i of new Set(Object.values(def.frames).flat())){const img=new Image();img.src=path(type,i);}const preload=new Image();preload.src='assets/monsters/crystal.webp?v=11';
 return {reset,leave};
}
