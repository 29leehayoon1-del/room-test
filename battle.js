import {createSummonBoard} from './summon-board.js?v=15';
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
 for(let n=2;n<=5;n++){const next=m.testWaves?.[n];if(!next||typeof next.startAt!=='number'||next.startAt<startAt||next.startAt>now)break;const previous=waveState(next.startAt,startAt,votes,m.players,number,base);if(previous.hp<=0)break;base=previous.hp;number=n;startAt=next.startAt;votes=next.votes||{};}
 return {...waveState(now,startAt,votes,m.players,number,base),number,startAt,votes};
}
const $=id=>document.getElementById(id), path=(type,i)=>`assets/monsters/${MONSTERS[type].id}-${String(i).padStart(2,'0')}.webp${type==='dragon'?'?v=13':type==='warrior'&&(i===6||i===7)?'?v=11':''}`;
export function createBattleController(api){
 const {db,ref,get,set,push,onValue,runTransaction,serverTimestamp,identity,query,orderByChild,equalTo}=api;
 const workspace=document.querySelector('.workspace'), arena=document.querySelector('.arena-shell'), field=$('field'), layer=$('battleLayer');
 let offset=0, clockReady=false, status='lobby', generation=0, pendingId=null, pendingUid=null, pendingName=null, stopRoom=null, match=null, poll=null, polling=false, frame=0, nodes=[], oldHP=500, voted=false, voting=false;
 let currentWave=0,selected=null,advancing=false;
 const board=createSummonBoard($('summonBoard'),{onDeploy:detail=>field.dispatchEvent(new CustomEvent('summoning:deploy',{detail}))});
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
 const cleanUI=()=>{board.reset();setPage('battle');workspace.classList.remove('playing','browsing');setBusy(false);arena.hidden=true;$('queuePanel').hidden=true;$('soloMode').disabled=false;$('coopMode').disabled=false;$('accounts').disabled=false;$('returnSelf').disabled=false;$('modeStatus').textContent='';layer.replaceChildren();$('playerLeft').hidden=true;$('playerRight').hidden=true;$('prepPanel').hidden=true;$('waveBanner').hidden=true;$('resultPanel').hidden=true;match=null;nodes=[];voted=false;voting=false;oldHP=500;currentWave=0;selected=null;advancing=false;$('enemyDetails').hidden=true;};
 function reset(){const id=pendingId,uid=pendingUid,kind=pendingKind;generation++;clearTimers();pendingId=null;pendingUid=null;pendingKind=null;pendingName=null;status='lobby';cleanUI();if(id&&uid)cancelWaiting(id,uid,kind).catch(()=>{});}
 async function cancelWaiting(id,uid,kind){await get(matchRef(id,kind));return runTransaction(matchRef(id,kind),r=>r&&r.host===uid&&!r.guest?null:undefined,{applyLocally:false});}
 async function leave(){if(busy)return;if(status==='queue'&&pendingId){await closeWaiting();return;}reset();}
 const label=n=>n==='belde'?'Belde':n;
 function queueText(s){$('queueStatus').textContent=s;}
 function lockLobby(){ $('soloMode').disabled=true;$('coopMode').disabled=true;$('accounts').disabled=true;$('returnSelf').disabled=true;$('drawer').hidden=true; }
 function start(data){
  clearTimers();status='playing';match=data;pendingId=null;pendingUid=null;pendingKind=null;pendingName=null;setBusy(false);workspace.classList.remove('browsing');workspace.classList.add('playing');arena.hidden=false;$('queuePanel').hidden=true;lockLobby();$('matchKind').textContent='';
  $('playerRight').textContent=label(data.selfName);$('playerRight').hidden=false;$('playerLeft').textContent=label(data.otherName||'');$('playerLeft').hidden=data.kind==='solo';
  layer.replaceChildren();nodes=[];oldHP=500;currentWave=0;selected=null;advancing=false;$('enemyDetails').hidden=true;voted=Boolean(data.votes?.[data.self]);voting=false;
  const crystal=document.createElement('div');crystal.className='crystal';crystal.id='crystal';const ci=new Image();ci.src='assets/monsters/crystal.webp?v=11';ci.alt='';ci.draggable=false;crystal.append(ci);layer.append(crystal);
  $('baseHP').textContent='500 / 500';$('baseFill').style.width='100%';$('prepPanel').hidden=false;$('resultPanel').hidden=true;$('waveBanner').hidden=true;
  if(data.id)stopRoom=onValue(matchRef(data.id,data.roomKind),s=>{if(status!=='playing'||match?.id!==data.id)return;const r=s.val();if(!r)return;if(typeof r.startAt==='number')match.startAt=r.startAt;match.votes=r.votes||{};match.testWaves=r.testWaves||{};},e=>{console.warn('Match sync:',e.message);});
  board.begin(data);frame=requestAnimationFrame(render);
 }
 function fromRoom(id,r,uid,kind){if(!r||r.state!=='active'||!r.guest||typeof r.startAt!=='number'||![r.host,r.guest].includes(uid))return;const selfHost=r.host===uid;start({kind:'coop',roomKind:kind,id,self:uid,selfName:selfHost?r.hostName:r.guestName,otherName:selfHost?r.guestName:r.hostName,players:[r.host,r.guest],startAt:r.startAt,votes:r.votes||{},testWaves:r.testWaves||{}});}
 function observe(id,uid,kind,g){stopRoom?.();stopRoom=onValue(matchRef(id,kind),s=>{if(g!==generation||status!=='queue'||pendingId!==id)return;const r=s.val();if(r?.guest&&[r.host,r.guest].includes(uid))fromRoom(id,r,uid,kind);},e=>{if(g===generation&&status==='queue')queueText('Room connection issue: '+e.message);});}
 function showOptions(){ $('roomOptions').hidden=false;$('waitingRoom').hidden=true;$('cancelQueue').hidden=false;drawPublic(); }
 function drawPublic(){if(status!=='queue'||pendingId)return;const u=identity();const list=Object.entries(publicData).filter(([id,r])=>waitingValid(r)&&r.host!==u?.uid).sort((a,b)=>b[1].createdAt-a[1].createdAt);$('roomCount').textContent=list.length+' open';const host=$('publicRooms');host.replaceChildren();if(!list.length){const d=document.createElement('div');d.className='room-empty';d.textContent='No open rooms. Create one to get started.';host.append(d);return;}for(const [id,r] of list){const row=document.createElement('div');row.className='room-row';const info=document.createElement('div');info.className='room-row-info';const title=document.createElement('strong');title.textContent=r.roomName;const sub=document.createElement('small');sub.textContent='Host: '+label(r.hostName)+' · 1 / 2 players';info.append(title,sub);const btn=document.createElement('button');btn.textContent='Join';btn.disabled=busy;btn.onclick=()=>joinRoom('public',id);row.append(info,btn);host.append(row);}}
 function openBrowser(){const u=identity();if(!u||!u.connected||!clockReady){$('modeStatus').textContent='Connect to the internet to find a teammate.';return;}status='queue';const g=++generation;lockLobby();workspace.classList.add('browsing');$('queuePanel').hidden=false;$('roomName').value='';$('joinCode').value='';publicData={};queueText('');showOptions();stopList=onValue(query(ref(db,collections.public),orderByChild('state'),equalTo('waiting')),s=>{if(g!==generation||status!=='queue')return;publicData=s.val()||{};drawPublic();},e=>{if(g===generation)queueText('Room list unavailable: '+e.message);});poll=setInterval(()=>{if(g!==generation||status!=='queue')return;if(!pendingId){drawPublic();return;}const left=Math.max(0,Math.ceil((roomTTL-(serverNow()-pendingCreatedAt))/1000));$('waitingExpiry').textContent=left?'Room closes in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Room expired.';if(!left&&!busy)closeWaiting(true);},1000);}
 let pendingCreatedAt=0;
 async function createRoom(kind){if(busy||status!=='queue'||pendingId)return;const u=identity();if(!u?.connected)return queueText('Reconnect first.');const name=$('roomName').value.trim();if(!name||name.length>32)return queueText('Enter a room name (1–32 characters).');const g=generation;setBusy(true);queueText('Creating room…');try{let id,result;for(let tries=0;tries<5;tries++){id=kind==='private'?makeCode():push(ref(db,collections.public)).key;const rr=matchRef(id,kind);await get(rr);result=await runTransaction(rr,r=>r?undefined:{host:u.uid,hostName:u.name,roomName:name,createdAt:serverTimestamp(),state:'waiting'},{applyLocally:false});if(result.committed)break;}if(!result?.committed)throw Error('Could not reserve a room. Try again.');if(g!==generation||status!=='queue'){await cancelWaiting(id,u.uid,kind).catch(()=>{});return;}pendingId=id;pendingKind=kind;pendingUid=u.uid;pendingCreatedAt=result.snapshot.val().createdAt;$('roomOptions').hidden=true;$('waitingRoom').hidden=false;$('cancelQueue').hidden=true;$('waitingName').textContent=name;$('waitingType').textContent=kind==='private'?'PRIVATE ROOM':'PUBLIC ROOM';$('waitingCodeRow').hidden=kind!=='private';$('waitingCode').textContent=kind==='private'?id:'';$('waitingHost').textContent=label(u.name);$('waitingExpiry').textContent='Room closes in 5:00';queueText('Waiting for a teammate. The match starts when someone joins.');observe(id,u.uid,kind,g);}catch(e){if(g===generation)queueText('Could not create room: '+(e.message||e));}finally{if(g===generation)setBusy(false);}}
 async function joinRoom(kind,id){if(busy||status!=='queue'||pendingId)return;const u=identity();if(!u?.connected)return queueText('Reconnect first.');if(kind==='private'&&!/^[A-HJ-NP-Z2-9]{8}$/.test(id))return queueText('Enter a valid 8-character room code.');const g=generation;setBusy(true);queueText('Joining room…');try{const rr=matchRef(id,kind);await get(rr);if(g!==generation)return;const result=await runTransaction(rr,r=>waitingValid(r)&&r.host!==u.uid?{...r,guest:u.uid,guestName:u.name,startAt:serverTimestamp(),state:'active'}:undefined,{applyLocally:false});if(g!==generation)return;if(result.committed){fromRoom(id,result.snapshot.val(),u.uid,kind);}else queueText('Room not found, already full, or expired.');}catch(e){if(g===generation)queueText('Could not join room. It may be full, closed or expired.');}finally{if(g===generation)setBusy(false);}}
 async function closeWaiting(expired=false){if(busy||!pendingId)return;const g=generation,id=pendingId,uid=pendingUid,kind=pendingKind;setBusy(true);try{const result=await cancelWaiting(id,uid,kind);if(g!==generation||status!=='queue')return;if(result.snapshot.val()?.guest){fromRoom(id,result.snapshot.val(),uid,kind);return;}stopRoom?.();stopRoom=null;pendingId=null;pendingUid=null;pendingKind=null;showOptions();queueText(expired?'Room expired. You can create another.':'Room closed.');}catch(e){if(g===generation)queueText('Could not close room. Reconnect and try again.');}finally{if(g===generation)setBusy(false);}}
 $('createPublic').onclick=()=>createRoom('public');$('createPrivate').onclick=()=>createRoom('private');$('joinPrivate').onclick=()=>joinRoom('private',$('joinCode').value.trim().toUpperCase());$('joinCode').oninput=()=>{$('joinCode').value=$('joinCode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');};$('joinCode').onkeydown=e=>{if(e.key==='Enter')$('joinPrivate').click();};$('closeRoom').onclick=()=>closeWaiting();$('copyRoomCode').onclick=async()=>{try{await navigator.clipboard.writeText($('waitingCode').textContent);queueText('Code copied. Share it with your teammate.');}catch(e){queueText('Copy the displayed code manually.');}};
 $('soloMode').onclick=()=>{const u=identity();if(!u||status!=='lobby')return;const name=u.activeUid===u.uid?u.name:($('swapName').textContent||u.name);start({kind:'solo',self:u.uid,selfName:name,players:[u.uid],startAt:serverNow(),votes:{}});};
 $('coopMode').onclick=()=>{const u=identity();if(!u||status!=='lobby')return;if(u.activeUid!==u.uid){$('modeStatus').textContent='Return to your own profile for online co-op.';return;}openBrowser();};
 $('cancelQueue').onclick=()=>leave();$('leaveMatch').onclick=()=>leave();$('backLobby').onclick=()=>leave();
 function drawDragonImpact(n,a){
  const svg=n.area;if(!svg)return;const phase=a.phase,q=a.local%2000;
  const mode=phase==='charge'?'fire-warning':phase==='fire'?'fire-hit':phase==='claw'?(q<700?'claw-warning':q<1150?'claw-hit':''):'',old=svg.dataset.mode;
  if(old===mode)return;svg.dataset.mode=mode;svg.replaceChildren();if(!mode)return;
  const fire=mode.startsWith('fire'),columns=fire?4:2;
  // Coordinates measured on a 600 x 694 projection of the arena. The grid widens toward the base.
  const rows=[547,577,607],edges=rows.map((_,r)=>{const step=35+r;return Array.from({length:columns+1},(_,c)=>300+(c-columns/2)*step);});
  for(let r=0;r<2;r++)for(let c=0;c<columns;c++){
   const polygon=document.createElementNS('http://www.w3.org/2000/svg','polygon');
   polygon.setAttribute('points',`${edges[r][c]},${rows[r]} ${edges[r][c+1]},${rows[r]} ${edges[r+1][c+1]},${rows[r+1]} ${edges[r+1][c]},${rows[r+1]}`);svg.append(polygon);
  }
 }
 function rebuild(number){
  for(const n of nodes){n.el.remove();n.area?.remove();}nodes=[];selected=null;$('enemyDetails').hidden=true;currentWave=number;
  $('waveTitle').textContent='WAVE '+number;$('waveBanner').textContent='Wave '+number;$('resultWave').textContent='Wave '+number+' · Defeat';
  for(const [i,[type,hp]] of WAVES[number].entries()){
   const def=MONSTERS[type],el=document.createElement('div');el.className='monster phantom idle'+(['warrior','dragon','summoner','guard'].includes(type)?' '+type:'');el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`Inspect ${def.name}, ${hp} HP`);
   const img=new Image();img.src=path(type,0);img.alt='';img.draggable=false;
   const bar=document.createElement('div');bar.className='monster-hp';const fill=document.createElement('i'),text=document.createElement('b');text.textContent=String(hp);bar.append(fill,text);el.append(img,bar);layer.append(el);
   const n={el,img,last:-1,type,hp,i,fill,text};if(type==='dragon'){const area=document.createElementNS('http://www.w3.org/2000/svg','svg');area.setAttribute('viewBox','0 0 600 694');area.setAttribute('preserveAspectRatio','none');area.setAttribute('aria-hidden','true');area.setAttribute('class','dragon-area');layer.prepend(area);n.area=area;const fx=document.createElement('div');fx.className='dragon-fire';fx.setAttribute('aria-hidden','true');el.append(fx);const charge=document.createElement('span');charge.className='dragon-charge';el.append(charge);n.charge=charge;} nodes.push(n);el.onclick=e=>{e.stopPropagation();selectEnemy(n);};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectEnemy(n);}};
  }
 }
 function selectEnemy(n){selected=n;for(const node of nodes)node.el.classList.toggle('selected',node===n);$('enemyDetails').hidden=false;const def=MONSTERS[n.type];$('enemyPortrait').src=path(n.type,0);$('enemyName').textContent=def.name;$('enemyHP').textContent=n.hp+' / '+n.hp;$('enemyAbility').hidden=!def.ability;$('enemyAbilityName').textContent=def.ability?.name||'';$('enemyAbilityText').textContent=def.ability?.description||'';if(match)updateDetails(matchState(serverNow(),match));}
 function updateDetails(s){if(!selected)return;const def=MONSTERS[selected.type],alive=Math.max(0,s.elapsed);const damage=unitDamage(selected.type,alive,s.number);$('enemyDamage').textContent=damage>=10000?damage.toExponential(2):Number(damage.toFixed(2)).toString();$('enemyBaseDamage').textContent=selected.type==='dragon'?'3 / 10':String(def.baseDamage);$('enemyMultiplier').textContent=selected.type==='warrior'?(Math.pow(1.01,Math.floor(alive/1000)).toFixed(2)+'× damage · '+Math.floor(alive/1000)+'s alive'):selected.type==='dragon'?'Fire damage: 45 · Flying · '+(s.prep?'Preparing':dragonAttackState(s.elapsed).phase):selected.type==='summoner'?'Healing: 10 HP / 1.5s':selected.type==='guard'?'Guard radius: 3 tiles · Ground':'';}
 $('closeEnemy').onclick=()=>{selected=null;$('enemyDetails').hidden=true;nodes.forEach(n=>n.el.classList.remove('selected'));};
 $('testNextWave').onclick=async()=>{if(!match||advancing)return;const m=match,s=matchState(serverNow(),m);if(s.number>=5||s.hp<=0||m.kind==='coop'&&m.self!==m.players[0])return;advancing=true;$('testNextWave').disabled=true;const next=s.number+1;try{if(m.kind==='solo'){m.testWaves??={};m.testWaves[next]={startAt:serverNow(),votes:{}};}else{await set(ref(db,collections[m.roomKind]+'/'+m.id+'/testWaves/'+next+'/startAt'),serverTimestamp());}}catch(e){$('battleNotice').textContent='Could not advance the test wave: '+e.message;}finally{if(match===m)advancing=false;}};
 $('skipPrep').onclick=async()=>{if(!match||voting)return;const active=match,s=matchState(serverNow(),active);if(!s.prep||s.votes[active.self])return;voting=true;$('skipPrep').disabled=true;try{if(active.kind==='solo'){const votes=s.number===1?active.votes:active.testWaves[s.number].votes;votes[active.self]=Math.max(s.startAt,serverNow());}else{const sub=s.number===1?'votes':'testWaves/'+s.number+'/votes';await set(ref(db,collections[active.roomKind]+'/'+active.id+'/'+sub+'/'+active.self),serverTimestamp());}}catch(e){if(match===active)$('battleNotice').textContent='Vote failed. Try again.';}finally{if(match===active)voting=false;}};
 function render(){if(status!=='playing'||!match)return;const m=match,now=serverNow(),s=matchState(now,m),number=s.number,form=formations[number];if(currentWave!==number){rebuild(number);$('battleNotice').textContent='';}
  voted=Boolean(s.votes[m.self]);$('prepPanel').hidden=!s.prep;$('prepTime').textContent=String(s.remaining);$('skipPrep').disabled=voting||voted||!s.prep;$('skipPrep').textContent=voted?'Ready':'Skip';$('voteNote').textContent=m.kind==='coop'?`${s.validVotes}/2`:'';$('waveBanner').hidden=!(s.elapsed>=0&&s.elapsed<2100);$('baseHP').textContent=`${s.hp} / ${WAVE.baseMax}`;$('baseFill').style.width=(100*s.hp/WAVE.baseMax)+'%';$('testNextWave').hidden=number>=5||m.kind==='coop'&&m.self!==m.players[0];$('testNextWave').disabled=advancing||s.hp<=0;$('testNextWave').textContent='Next';if(s.hp<oldHP){const crystal=$('crystal');crystal.classList.remove('hit');void crystal.offsetWidth;crystal.classList.add('hit');}oldHP=s.hp;
  board.tick(s,m);
  nodes.forEach((n,i)=>{const def=MONSTERS[n.type],elapsed=Math.max(0,s.elapsed),walk=def.walkMs,t=walk>0?Math.min(1,elapsed/walk):0,phase=i*.23;let pose,frameNo,x,y,extra='';const startY=form.spawnY?.[i]??31;
   if(s.prep){pose='idle';const f=def.frames.idle;frameNo=f[Math.floor((now/1000+phase)*2)%f.length];x=form.spawn[i];y=startY;}
   else if(def.stationary){x=form.spawn[i];y=startY;pose='idle';const f=def.frames.idle;frameNo=f[Math.floor((elapsed/1000+phase)*2)%f.length];if(n.type==='summoner'&&elapsed>=1500&&elapsed%1500<280){frameNo=2;extra=' healing';}}
   else if(n.type==='dragon'){
    const a=dragonAttackState(elapsed);x=form.spawn[i]+(form.target[i]-form.spawn[i])*t;y=startY+(form.y[i]-startY)*t;
    pose='hover';const fly=def.frames.walk;frameNo=fly[Math.floor(elapsed/220)%fly.length];
    if(a.phase==='claw'){pose='attack';const q=a.local%2000;frameNo=q<180?4:q<480?5:q<700?5:q<850?6:q<1030?7:8;}
    if(a.phase==='charge'){pose='charge';frameNo=a.remaining>2.25?8:a.remaining>1.5?9:a.remaining>.65?10:11;extra=' charging';n.charge.textContent='FIRE '+a.remaining.toFixed(1)+'s';}
    if(a.fire){pose='fire';const q=a.local-9000;frameNo=q<180?12:q<440?13:q<720?14:15;extra=' breathing-fire';}
    drawDragonImpact(n,a);
   }
   else if(elapsed<walk){pose='walk';const f=def.frames.walk;frameNo=f[Math.floor((elapsed/1000+phase)*7*(n.type==='warrior'?.85:1))%f.length];x=form.spawn[i]+(form.target[i]-form.spawn[i])*t;y=startY+(form.y[i]-startY)*t;}
   else{pose='attack';const strike=375+i*150,p=((elapsed-walk-strike+def.attackEvery)%def.attackEvery)/def.attackEvery;frameNo=n.type==='warrior'?(p<.12?10:p<.28?11:p<.70?0:p<.85?8:9):(p<.15?9:p<.30?10:p<.78?0:8);x=form.target[i];y=form.y[i];}
   n.el.className='monster '+pose+(s.prep?' phantom':'')+(['warrior','dragon','summoner','guard'].includes(n.type)?' '+n.type:'')+(selected===n?' selected':'')+extra;n.el.style.left=x+'%';n.el.style.top=y+'%';n.el.style.zIndex=String(Math.floor(y*10)+i);if(frameNo!==n.last){n.last=frameNo;n.img.src=path(n.type,frameNo);}
  });updateDetails(s);
  if(s.hp<=0){$('resultPanel').hidden=false;return;}frame=requestAnimationFrame(render);
 }
 for(const [type,def] of Object.entries(MONSTERS))for(const i of new Set(Object.values(def.frames).flat())){const img=new Image();img.src=path(type,i);}const preload=new Image();preload.src='assets/monsters/crystal.webp?v=11';
 return {reset,leave};
}
