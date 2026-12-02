import {createChat} from './chat.js?v=22';
import {TEMPEST,FORMS,formOf,perks,formIcon,tempestPath,northPath,RANGED_TIMING,splashFootprint} from './tempest.js?v=23';
import {KNIGHT,knightPath,resolve} from './knight.js?v=19';
import {createCombat,addDeployment,stepCombat,snapshot} from './combat-v26.js';
import {createSummonBoard} from './summon-board.js?v=23';

const BASE_MONSTERS=Object.freeze({
 dragon:Object.freeze({id:'dragon',name:'Dreadwing Dragon',hp:300,damage:12,fireDamage:45,baseDamage:3,fireBaseDamage:10,attackEvery:2000,walkMs:13500,footprint:3,flying:true,ability:{name:'Inferno',description:'Flying: only flying units can target it. Claw hits a 2 × 2 area (4 tiles) for 24 damage per unit. After three claws, charges for 3 seconds and breathes fire over 4 × 2 tiles for 90 damage per unit. Claw deals 6 damage to the crystal; fire deals 20.'},frames:{idle:[0,1,2,3,2,1],walk:[0,1,2,3,2,1],attack:[4,5,6,7,8],charge:[8,9,10,11],fire:[12,13,14,15]}}),
 summoner:Object.freeze({id:'goblin-summoner',name:'Goblin Dragonkeeper',hp:30,damage:0,baseDamage:0,attackEvery:1000,walkMs:0,footprint:1,stationary:true,ability:{name:'Dragon Bond',description:'Remains in the rear. While alive, restores 10 HP to the dragon every 1.5 seconds, up to its maximum HP.'},frames:{idle:[0,0,1,0,3],walk:[0],attack:[2,3]}}),
 guard:Object.freeze({id:'goblin',name:'Goblin Guard',hp:70,damage:2,baseDamage:0,attackEvery:1500,walkMs:0,footprint:1,stationary:true,ability:{name:'Bodyguard',description:'Defends its spawn tile. Pursues a ground enemy within 3 tiles of that spawn point, returning to its post when no eligible enemy remains in range.'},frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,9,10,0]}}),
 goblin:Object.freeze({id:'goblin',name:'Goblin',hp:10,damage:1,baseDamage:1,attackEvery:1500,walkMs:16000,footprint:1,frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,9,10,0]}}),
 warrior:Object.freeze({id:'goblin-warrior',name:'Goblin Warrior',hp:50,damage:2,baseDamage:1,attackEvery:1500,walkMs:16000*52/(0.85*Math.hypot(54,5*1166/1349)),footprint:2,ability:{name:'Bloodlust',description:'Every second alive, damage to units is multiplied by 1.01. Compounds indefinitely; base damage stays at 2.'},frames:{idle:[0,1,2,3,1,0],walk:[4,5,6,7],attack:[8,9,10,11,0]}}),
 greed:Object.freeze({id:'greed-v25',name:'Greed Goblin',hp:95,damage:0,baseDamage:1,attackEvery:1600,walkMs:16500,footprint:1,ability:{name:'Greed',description:'Starts at 0 unit damage. Steals 1 damage whenever it attacks or is hit by a friendly unit. When it dies, the bonus damage it gained is split between its living allies.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7,0]}}),
 stormboss:Object.freeze({id:'warlord-v25',name:'Tempest Warlord',hp:700,damage:16,baseDamage:4,attackEvery:2500,walkMs:17500,footprint:2,ability:{name:'Storm Dash / Damage Gather',description:'After every kill, dashes to the nearest unit and deals 50% damage on contact. Every 20 seconds enters an immortal cocoon for 10 seconds, then gains 10% current max HP for each dead ally.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7,0],cocoon:[0],dash:[5,6,7]}})
});
export const MONSTERS=Object.freeze(Object.fromEntries(Object.entries(BASE_MONSTERS).map(([k,d])=>[k,Object.freeze({...d,hp:d.hp*2,damage:d.damage*2,baseDamage:d.baseDamage*2,...(d.fireDamage?{fireDamage:d.fireDamage*2,fireBaseDamage:d.fireBaseDamage*2}:{})})])));
const WAVE={prepMs:30000,baseMax:500};

const BASE_WAVES=Object.freeze({
 1:[['goblin',10],['goblin',10],['goblin',10]],
 2:Array.from({length:5},()=>['goblin',15]),
 3:[['goblin',30],['warrior',50],['goblin',30]],
 4:[['goblin',45],['goblin',45],['warrior',80],['goblin',45],['goblin',45]],
 5:[['summoner',30],['guard',70],['guard',70],['guard',70],['dragon',300]],
 6:[['goblin',65],['greed',95],['warrior',95],['greed',95],['goblin',65]],
 7:[['goblin',80],['greed',110],['warrior',105],['greed',110],['goblin',80]],
 8:[['goblin',95],['greed',125],['warrior',120],['warrior',120],['greed',125],['goblin',95]],
 9:[['greed',140],['goblin',110],['warrior',140],['greed',140],['warrior',140],['goblin',110],['greed',140]],
 10:[['greed',160],['greed',160],['stormboss',700],['greed',160],['greed',160]]
});
export const WAVES=Object.freeze(Object.fromEntries(Object.entries(BASE_WAVES).map(([n,entries])=>[n,entries.map(([type,hp])=>[type,hp*2])])));
// Larger Y is closer to the friendly base. Frontline tanks protect rear damage dealers.
// Keep formation arrays aligned with WAVES, including during preparation and guest rendering.
export const formations={
 1:{spawn:[35,50,65],target:[40.5,50,59.5],y:[85,79.5,85]},
 2:{spawn:[30,40,50,60,70],spawnY:[34,42,34,42,34],target:[34,42,50,58,66],y:[85,80,78,80,85]},
 3:{spawn:[36,50,64],spawnY:[43,33,43],target:[37,50,63],y:[85,83,85]},
 4:{spawn:[30,40,50,60,70],spawnY:[38,47,33,47,38],target:[34,42,50,58,66],y:[85,80,78,80,85]},
 5:{spawn:[50,36,50,64,50],spawnY:[29,35,39,35,51],target:[50,36,50,64,50],y:[29,35,39,35,77]},
 6:{spawn:[30,38,50,62,70],spawnY:[39,48,33,48,39],target:[34,42,50,58,66],y:[85,81,79,81,85]},
 7:{spawn:[30,38,50,62,70],spawnY:[40,51,32,51,40],target:[35,42.5,50,57.5,65],y:[85,81,79,81,85]},
 8:{spawn:[29,36,39,61,64,71],spawnY:[40,50,32,32,50,40],target:[32,39,46,54,61,68],y:[85,82,79,79,82,85]},
 9:{spawn:[32,30,39,50,61,70,68],spawnY:[49,39,32,53,32,39,49],target:[30,36.5,43,50,57,63.5,70],y:[85,83,80,78,80,83,85]},
 10:{spawn:[29,43,50,57,71],spawnY:[47,54,33,54,47],target:[33,42,50,58,67],y:[85,82,79,82,85]}
};

export function unitDamage(subject,aliveMs,number=1){
 const type=typeof subject==='string'?subject:subject?.type;
 const def=MONSTERS[type];
 if(!def)return 0;
 if(type==='greed')return typeof subject==='string'?0:(subject.damage||0);
 if(type==='stormboss')return typeof subject==='string'?def.damage:(subject.damage||def.damage);
 const base=type==='goblin'?2*([1,1,1.25,1.5,1.75,2,2.2,2.4,2.6,2.8,3][number]??1):type==='warrior'?2*(number>=6?2.25+(number-5)*.25:number>=4?2.25:2):def.damage;
 return base*(type==='warrior'?Math.pow(1.01,Math.max(0,Math.floor(aliveMs/1000))):1)+(typeof subject==='object'?subject.inheritedDamage||0:0);
}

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
 for(let n=2;n<=10;n++){const next=m.testWaves?.[n];if(!next||typeof next.startAt!=='number'||next.startAt<startAt||next.startAt>now)break;const previous=waveState(next.startAt,startAt,votes,m.players,number,base);base=previous.hp;number=n;startAt=next.startAt;votes=next.votes||{};}
 return {...waveState(now,startAt,votes,m.players,number,base),number,startAt,votes};
}
const $=id=>document.getElementById(id), path=(type,i)=>`assets/monsters/${MONSTERS[type].id}-${String(i).padStart(2,'0')}.webp${['greed','stormboss'].includes(type)?'':type==='dragon'?'?v=13':type==='warrior'&&(i===6||i===7)?'?v=11':''}`;
export function createBattleController(api){
 const {db,ref,get,set,push,onValue,runTransaction,serverTimestamp,identity,query,orderByChild,equalTo}=api;
 const workspace=document.querySelector('.workspace'), arena=document.querySelector('.arena-shell'), field=$('field'), layer=$('battleLayer');
 const chat=createChat($('battleChat'),api);
 let offset=0, clockReady=false, status='lobby', generation=0, pendingId=null, pendingUid=null, pendingName=null, stopRoom=null, match=null, poll=null, polling=false, frame=0, nodes=[], oldHP=500, voted=false, voting=false;
 let currentWave=0,selected=null,advancing=false;
 let sim=null,remoteCombat=null,remotePlans={},friendlyNodes=new Map(),lastTick=0,lastPublish=0,finishedAt=0,writing=false,selectedAlly=null;
 function collectRewards(state){if(!state)return;for(const reward of Object.values(state.rewardLedger||{})){if(reward)board.enemyKilled(reward.wave,reward.id,reward.wave===currentWave?reward:null);}for(const reward of Object.values(state.kills||{})){if(reward)board.enemyKilled(reward.wave||state.number,reward.id,state.number===currentWave?reward:null);}}
 const isHost=()=>match?.kind==='solo'||match?.self===match?.players[0];
 const board=createSummonBoard($('summonBoard'),{onDeploy:detail=>{if(!match||!sim&&isHost())return;if(isHost())addDeployment(sim,detail.owner,detail.cycle,detail.units,match.players.indexOf(detail.owner),match.kind==='coop');else{const m=match;const payload={at:serverNow(),units:detail.units.map(({unitId,cell,rank,level,form,upgradeOnly})=>({unitId,cell,rank,level,form,...(upgradeOnly?{upgradeOnly:true}:{})}))};set(ref(db,collections[m.roomKind]+'/'+m.id+'/deployments/'+m.self+'/'+detail.wave+'/'+detail.cycle),payload).catch(e=>{$('battleNotice').textContent='Deployment failed. '+e.message;});}}});
 $('layoutTempest')?.addEventListener('click',()=>{$('tempestInfo').hidden=!$('tempestInfo').hidden;});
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
 const cleanUI=()=>{chat.reset();sim=null;remoteCombat=null;remotePlans={};friendlyNodes.clear();selectedAlly=null;lastTick=lastPublish=finishedAt=0;writing=false;board.reset();setPage('battle');workspace.classList.remove('playing','browsing');setBusy(false);arena.hidden=true;$('queuePanel').hidden=true;$('soloMode').disabled=false;$('coopMode').disabled=false;$('accounts').disabled=false;$('returnSelf').disabled=false;$('modeStatus').textContent='';layer.replaceChildren();$('playerLeft').hidden=true;$('playerRight').hidden=true;$('prepPanel').hidden=true;$('waveBanner').hidden=true;$('resultPanel').hidden=true;match=null;nodes=[];voted=false;voting=false;oldHP=500;currentWave=0;selected=null;advancing=false;$('enemyDetails').hidden=true;};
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
  if(data.id)stopRoom=onValue(matchRef(data.id,data.roomKind),s=>{if(status!=='playing'||match?.id!==data.id)return;const r=s.val();if(!r)return;if(typeof r.startAt==='number')match.startAt=r.startAt;match.votes=r.votes||{};match.testWaves=r.testWaves||{};remoteCombat=r.combat||null;if(remoteCombat)collectRewards(remoteCombat);remotePlans=r.deployments||{};},e=>{console.warn('Match sync:',e.message);});
  chat.start(data);board.begin(data);frame=requestAnimationFrame(render);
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
  for(const n of friendlyNodes.values()){n.el.remove();n.orb?.remove();n.bolt?.remove();}friendlyNodes.clear();selectedAlly=null;
  for(const n of nodes){n.el.remove();n.area?.remove();}nodes=[];selected=null;$('enemyDetails').hidden=true;currentWave=number;
  $('waveTitle').textContent='WAVE '+number;$('waveBanner').textContent='Wave '+number;$('resultWave').textContent='Wave '+number+' · Defeat';
  for(const [i,[type,hp]] of WAVES[number].entries()){
   const def=MONSTERS[type],el=document.createElement('div');el.className='monster phantom idle'+(['warrior','dragon','summoner','guard','greed','stormboss'].includes(type)?' '+type:'');el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`Inspect ${def.name}, ${hp} HP`);
   const img=new Image();img.src=path(type,0);img.alt='';img.draggable=false;
   const bar=document.createElement('div');bar.className='monster-hp';const fill=document.createElement('i'),text=document.createElement('b');text.textContent=String(hp);bar.append(fill,text);el.append(img,bar);layer.append(el);
   const n={el,img,last:-1,type,hp,i,fill,text};if(type==='dragon'){const area=document.createElementNS('http://www.w3.org/2000/svg','svg');area.setAttribute('viewBox','0 0 600 694');area.setAttribute('preserveAspectRatio','none');area.setAttribute('aria-hidden','true');area.setAttribute('class','dragon-area');layer.prepend(area);n.area=area;const fx=document.createElement('div');fx.className='dragon-fire';fx.setAttribute('aria-hidden','true');el.append(fx);const charge=document.createElement('span');charge.className='dragon-charge';el.append(charge);n.charge=charge;} nodes.push(n);el.onclick=e=>{e.stopPropagation();selectEnemy(n);};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectEnemy(n);}};
  }
 }
 function selectEnemy(n){selectedAlly=null;selected=n;for(const node of nodes)node.el.classList.toggle('selected',node===n);$('enemyDetails').hidden=false;const def=MONSTERS[n.type];$('enemyPortrait').src=path(n.type,0);$('enemyName').textContent=def.name;$('enemyHP').textContent=n.hp+' / '+n.hp;$('enemyAbility').hidden=!def.ability;$('enemyAbilityName').textContent=def.ability?.name||'';$('enemyAbilityText').textContent=def.ability?.description||'';if(match)updateDetails(matchState(serverNow(),match));}
 function updateDetails(s){if(!selected)return;const def=MONSTERS[selected.type],alive=Math.max(0,s.elapsed);const damage=unitDamage({...selected.current,type:selected.type},alive,s.number);$('enemyDamage').textContent=damage>=10000?damage.toExponential(2):Number(damage.toFixed(2)).toString();$('enemyBaseDamage').textContent=selected.type==='dragon'?'6 / 20':String(def.baseDamage);$('enemyMultiplier').textContent=selected.type==='warrior'?(Math.pow(1.01,Math.floor(alive/1000)).toFixed(2)+'× damage · '+Math.floor(alive/1000)+'s alive'):selected.type==='dragon'?'Fire damage: 90 · Flying · '+(s.prep?'Preparing':selected.current?.pose||'idle'):selected.type==='summoner'?'Healing: 10 HP / 1.5s':selected.type==='guard'?'Guard radius: 3 tiles · Ground':selected.type==='greed'?`Stolen bonus: +${Math.round(selected.current?.stealBonus||0)} damage`:selected.type==='stormboss'?`SPA 2.5s · Dead allies: ${selected.current?.deadAllies||0}${selected.current?.pose==='cocoon'?' · Cocoon: '+Math.max(0,Math.ceil((selected.current.cocoonUntil||0)-alive/1000))+'s':''}`:'';}
 $('closeEnemy').onclick=()=>{selectedAlly=null;selected=null;$('enemyDetails').hidden=true;nodes.forEach(n=>n.el.classList.remove('selected'));};
 $('testNextWave').onclick=async()=>{if(!match||advancing)return;const m=match,s=matchState(serverNow(),m);if(s.number>=10||oldHP<=0||m.kind==='coop'&&m.self!==m.players[0])return;advancing=true;$('testNextWave').disabled=true;const next=s.number+1;try{if(m.kind==='solo'){m.testWaves??={};m.testWaves[next]={startAt:serverNow(),votes:{}};}else{if(sim)await set(ref(db,collections[m.roomKind]+'/'+m.id+'/combat'),snapshot(sim));await set(ref(db,collections[m.roomKind]+'/'+m.id+'/testWaves/'+next+'/startAt'),serverTimestamp());}}catch(e){$('battleNotice').textContent='Could not advance the test wave: '+e.message;}finally{if(match===m)advancing=false;}};
 $('skipPrep').onclick=async()=>{if(!match||voting)return;const active=match,s=matchState(serverNow(),active);if(!s.prep||s.votes[active.self])return;voting=true;$('skipPrep').disabled=true;try{if(active.kind==='solo'){const votes=s.number===1?active.votes:active.testWaves[s.number].votes;votes[active.self]=Math.max(s.startAt,serverNow());}else{const sub=s.number===1?'votes':'testWaves/'+s.number+'/votes';await set(ref(db,collections[active.roomKind]+'/'+active.id+'/'+sub+'/'+active.self),serverTimestamp());}}catch(e){if(match===active)$('battleNotice').textContent='Vote failed. Try again.';}finally{if(match===active)voting=false;}};
 function actorNode(a){let n=friendlyNodes.get(a.id);if(n)return n;const el=document.createElement('div');el.className='monster friendly';el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',a.unitId==='tempest'?'Inspect Rimuru':'Inspect Knight');const img=new Image();img.src=a.unitId==='tempest'?tempestPath(formOf(a.form)==='heal'?12:formOf(a.form)==='ranged'?16:0):northPath(4);img.alt='';const bar=document.createElement('div');bar.className='monster-hp';const fill=document.createElement('i'),text=document.createElement('b');bar.append(fill,text);el.append(img,bar);layer.append(el);n={el,img,fill,text,last:-1};friendlyNodes.set(a.id,n);el.onclick=e=>{e.stopPropagation();selected=null;selectedAlly=a.id;$('enemyDetails').hidden=false;};el.onkeydown=e=>{if(e.key==='Enter'){selected=null;selectedAlly=a.id;$('enemyDetails').hidden=false;}};return n;}
 function showAlly(a){const special=a.unitId==='tempest',f=formOf(a.form),p=perks(a.rank),buff=special?{damage:1,speed:1}:resolve(a.hp,a.maxHp);$('enemyPortrait').src=special?formIcon(f):KNIGHT.icon;$('enemyName').textContent=special?FORMS[f].name:'Knight';$('enemyHP').textContent=Math.ceil(a.hp)+' / '+a.maxHp;$('enemyDamage').textContent=(a.damage*buff.damage).toFixed(2);$('enemyBaseDamage').textContent='—';$('enemyAbility').hidden=false;$('enemyAbilityName').textContent=special?({assassin:'Shadowstep',ranged:'Electrocution',heal:'Water Blessing'}[f]):'Resolve';$('enemyAbilityText').textContent=special?({assassin:`Every ${p.teleportEvery} attacks: teleport to the lowest-HP other ground enemy (current target if alone), 2× damage.`,ranged:`5s cooldown · locks target until defeated · direct hit plus ${p.splash*100}% splash in a 3×3 area. Can hit flying enemies.`,heal:`Every 3s: heal allies ${p.heal*100}% max HP and slow all enemies ${p.slow*100}% for 2s. Can slow flying enemies.`}[f]):'Up to +30% damage and +25% attack speed as HP falls.';$('enemyMultiplier').textContent=special?`+${a.rank} · Lv.${a.level}`:'+'+Math.round((buff.damage-1)*100)+'% DMG · +'+Math.round((buff.speed-1)*100)+'% ATK SPD';}
 function positionActor(n,a,host){if(host||n.px===undefined||Math.hypot(a.x-n.px,a.y-n.py)>9){n.px=a.x;n.py=a.y;}else{n.px+=(a.x-n.px)*.16;n.py+=(a.y-n.py)*.16;}const x=n.px.toFixed(3)+'%',y=n.py.toFixed(3)+'%';if(n.el.style.left!==x)n.el.style.left=x;if(n.el.style.top!==y)n.el.style.top=y;}
 // All effect coordinates are projected into the arena's existing tile plane.
 const lightningPaths=Array.from({length:9},()=>'<path class="rimuru-arc"/>').join('');
 const nineTiles=Array.from({length:9},()=>'<polygon class="rimuru-tile"/>').join('');
 function projectBurst(impact,aim){const f=splashFootprint(aim),width=f.maxX-f.minX,height=f.maxY-f.minY;impact.style.left=(f.minX+width/2)+'%';impact.style.top=(f.minY+height/2)+'%';impact.style.width=width+'%';impact.style.height=height+'%';
  const signature=f.r0+':'+f.c0+':'+aim.x.toFixed(2)+':'+aim.y.toFixed(2);if(impact.dataset.projection===signature)return;impact.dataset.projection=signature;
  const toLocal=([x,y])=>[(x-f.minX)/width*300,(y-f.minY)/height*270],tiles=impact.querySelectorAll('.rimuru-tile'),arcs=impact.querySelectorAll('.rimuru-arc:not(.core)'),[cx,cy]=toLocal([aim.x,aim.y]);
  f.tiles.forEach((p,i)=>{const corners=p.map(toLocal);tiles[i].setAttribute('points',corners.map(a=>a.join(',')).join(' '));const x=corners.reduce((a,b)=>a+b[0],0)/4,y=corners.reduce((a,b)=>a+b[1],0)/4,dx=x-cx,dy=y-cy;arcs[i].setAttribute('d',`M${cx} ${cy} L${cx+dx*.28+8} ${cy+dy*.28-7} L${cx+dx*.52-9} ${cy+dy*.52+8} L${cx+dx*.75+6} ${cy+dy*.75-7} L${x} ${y}`);});
  for(const bolt of impact.querySelectorAll('.rimuru-thunder'))bolt.setAttribute('d',`M${cx-14} -155 L${cx+16} -94 L${cx-9} -53 L${cx+23} -11 L${cx-13} ${cy*.45} L${cx} ${cy}`);
  impact.querySelector('.rimuru-arc.core').setAttribute('d',`M${cx} 12 L${cx-13} ${cy*.54} L${cx+16} ${cy*.79} L${cx} ${cy} L${cx+10} ${cy+32} L${cx-8} 238`);
 }
 function friendlyFX(n,a,time){if(a.unitId!=='tempest')return;const f=formOf(a.form),attack=a.pose==='attack';if(!n.fx){n.fx=document.createElement('div');n.fx.className='tempest-fx';n.el.append(n.fx);}const cls='tempest-fx '+(attack&&f==='heal'?'heal':'')+(a.teleportUntil>time?' teleport':'');if(n.fx.className!==cls)n.fx.className=cls;
 if(attack&&f==='ranged'&&a.aim){
  if(!n.orb){n.orb=document.createElement('div');n.orb.className='rimuru-electric';n.orb.innerHTML=`<div class="rimuru-charge"></div><img class="rimuru-projectile" src="assets/units/rimuru-orb.webp?v=22" alt=""><div class="rimuru-impact"><div class="rimuru-ground"></div><svg viewBox="0 0 300 270" preserveAspectRatio="none" aria-hidden="true">${nineTiles}<g class="rimuru-arcs">${lightningPaths}<path class="rimuru-thunder halo"/><path class="rimuru-thunder bolt"/><path class="rimuru-arc core" d="M150 12 L137 79 L166 101 L142 136 L161 177 L141 211 L150 258"/></g><g class="rimuru-sparks">${Array.from({length:14},(_,i)=>`<circle cx="${150+120*Math.cos(i*2.399)}" cy="${135+110*Math.sin(i*2.399)}" r="${i%3+2}"/>`).join('')}</g></svg><img src="assets/units/rimuru-impact.webp?v=22" alt=""><i></i><i></i><div class="rimuru-flash"></div></div>`;layer.append(n.orb);}
  const elapsed=Math.max(0,RANGED_TIMING.end-(a.attackUntil-time)),q=Math.max(0,Math.min(1,(elapsed-RANGED_TIMING.charge)/(RANGED_TIMING.impact-RANGED_TIMING.charge)));
  const w=layer.clientWidth||1,h=layer.clientHeight||1,ax=n.px??a.x,ay=n.py??a.y,ox=ax+1.2,oy=ay-4.5,tx=a.aim.x,ty=a.aim.y-(a.aim.flying?7:2.2),dx=(tx-ox)*w/100,dy=(ty-oy)*h/100;
  const x=ox+(tx-ox)*q,y=oy+(ty-oy)*q,charge=n.orb.children[0],projectile=n.orb.children[1],impact=n.orb.children[2];n.orb.hidden=false;charge.hidden=elapsed>=RANGED_TIMING.charge;charge.style.left=ox+'%';charge.style.top=oy+'%';projectile.hidden=elapsed<RANGED_TIMING.charge||elapsed>=RANGED_TIMING.impact;projectile.style.left=x+'%';projectile.style.top=y+'%';projectile.style.transform=`translate(-50%,-50%) rotate(${Math.atan2(dy,dx)*180/Math.PI}deg)`;
  impact.hidden=elapsed<RANGED_TIMING.impact;if(!impact.hidden)projectBurst(impact,a.aim);impact.style.setProperty('--burst',String(Math.min(1,Math.max(0,(elapsed-RANGED_TIMING.impact)/(RANGED_TIMING.end-RANGED_TIMING.impact)))));
 }else if(n.orb)n.orb.hidden=true;
 if(f==='assassin'&&a.teleportUntil>time&&a.teleportUntil-time<.53&&a.aim){
  if(!n.bolt){n.bolt=document.createElement('div');n.bolt.className='rimuru-shadowbolt';n.bolt.innerHTML='<svg viewBox="0 0 100 55" preserveAspectRatio="none" aria-hidden="true"><path class="blade-glow" d="M3 28 L20 18 L30 30 L44 12 L57 29 L75 16 L97 28"/><path class="blade-core" d="M3 28 L20 18 L30 30 L44 12 L57 29 L75 16 L97 28"/><path class="blade-branch" d="M30 30 L38 44 L59 39 M57 29 L67 6 L83 13 M75 16 L88 39 L99 34"/></svg>';layer.append(n.bolt);}
  const w=layer.clientWidth||1,h=layer.clientHeight||1,x=n.px??a.x,y=(n.py??a.y)-3,tx=a.aim.x,ty=a.aim.y-2,dx=(tx-x)*w/100,dy=(ty-y)*h/100,angle=Math.atan2(dy,dx)*180/Math.PI,progress=Math.max(0,Math.min(1,1-(a.teleportUntil-time)/.65));n.bolt.hidden=false;n.bolt.style.left=(x+tx)/2+'%';n.bolt.style.top=(y+ty)/2+'%';n.bolt.style.width=Math.max(w*.13,Math.hypot(dx,dy)+w*.06)+'px';n.bolt.style.height=w*.09+'px';n.bolt.style.transform=`translate(-50%,-50%) rotate(${angle}deg)`;n.bolt.style.opacity=String(Math.max(0,1-progress*.9));
 }else if(n.bolt)n.bolt.hidden=true;
 }


 function render(){if(status!=='playing'||!match)return;const m=match,now=serverNow(),s=matchState(now,m),number=s.number,form=formations[number],host=isHost();
  if(currentWave!==number){const carry=sim?.hp??remoteCombat?.hp??oldHP;rebuild(number);const ledger=sim?.rewardLedger||remoteCombat?.rewardLedger||{};sim=host?createCombat(number,form,WAVES[number],MONSTERS,carry,ledger):null;lastTick=now;finishedAt=0;$('battleNotice').textContent='';}
  const live=host?sim:(remoteCombat?.number===number?remoteCombat:null);s.hp=live?.hp??oldHP;
  // Board ticks for both players; host resolves all combat and guest only publishes its own deployments.
  collectRewards(live);board.tick(s,m);
  if(host&&sim&&!s.prep&&!sim.done){for(const owner of m.players){if(owner===m.self)continue;for(const [cy,plan] of Object.entries(remotePlans[owner]?.[number]||{})){const special=/^r\d+$/.test(cy),cycle=special?cy:Number(cy);if(!sim.deployed[owner+':'+cycle]&&(special||Number.isInteger(cycle)&&cycle>=0&&cycle<=Math.floor(Math.max(0,s.elapsed)/15000))){const units=Array.isArray(plan.units)?plan.units:Object.values(plan.units||{});addDeployment(sim,owner,cycle,special?units.filter(u=>u.unitId==='tempest'):units,m.players.indexOf(owner),true);}}}
   const dt=Math.min(.25,Math.max(0,(now-lastTick)/1000));let remaining=dt;while(remaining>1e-6){const step=Math.min(.05,remaining);stepCombat(sim,step,MONSTERS,unitDamage);remaining-=step;}}
  lastTick=now;const state=host?sim:live;s.hp=state?.hp??oldHP;
  if(host&&m.kind==='coop'&&sim&&!writing&&(now-lastPublish>250||sim.done&&!finishedAt)){writing=true;lastPublish=now;set(ref(db,collections[m.roomKind]+'/'+m.id+'/combat'),snapshot(sim)).catch(e=>{$('battleNotice').textContent='Combat sync: '+e.message;}).finally(()=>{if(match===m)writing=false;});}
  voted=Boolean(s.votes[m.self]);$('prepPanel').hidden=!s.prep;$('prepTime').textContent=String(s.remaining);$('skipPrep').disabled=voting||voted||!s.prep;$('skipPrep').textContent=voted?'Ready':'Skip';$('voteNote').textContent=m.kind==='coop'?`${s.validVotes}/2`:'';$('waveBanner').hidden=!(s.elapsed>=0&&s.elapsed<2100);$('baseHP').textContent=`${s.hp} / ${WAVE.baseMax}`;$('baseFill').style.width=(100*s.hp/WAVE.baseMax)+'%';$('testNextWave').hidden=number>=10||!host;$('testNextWave').disabled=advancing||s.hp<=0;$('testNextWave').textContent='Next';if(s.hp<oldHP){const crystal=$('crystal');crystal.classList.remove('hit');void crystal.offsetWidth;crystal.classList.add('hit');}oldHP=s.hp;
  const enemies=state?.enemies||[];const allies=state?.allies||[];const time=state?.t||0;if(!s.prep&&state?.number===number)board.setAscendedAlive(allies.some(a=>a.owner===m.self&&a.unitId==='tempest'&&a.hp>0));
  nodes.forEach((n,i)=>{const def=MONSTERS[n.type],e=enemies[i]||{x:form.spawn[i],y:form.spawnY?.[i]??31,hp:n.hp,maxHp:n.hp,pose:'idle',attackUntil:0},phase=i*.23,pose=s.prep?'idle':e.pose||'idle';n.current=e;n.el.hidden=e.hp<=0;n.el.style.display=e.hp<=0?'none':'';if(e.hp<=0){n.area?.replaceChildren();return;}let f=def.frames[pose==='hover'?'walk':pose]||def.frames.idle,frameNo=f[Math.floor((now/1000+phase)*(pose==='walk'?7:3))%f.length];let extra='';
   if(n.type==='dragon'){if(pose==='attack'){const q=Math.max(0,.65-(e.attackUntil-time));frameNo=[4,5,6,7,8][Math.min(4,Math.floor(q/.13))];}else if(pose==='charge'){const left=Math.max(0,e.chargeUntil-time);frameNo=left>2.25?8:left>1.5?9:left>.65?10:11;extra=' charging';n.charge.textContent='FIRE '+left.toFixed(1)+'s';}else if(pose==='fire'){frameNo=[12,13,14,15][Math.min(3,Math.floor(Math.max(0,.85-(e.fireUntil-time))/.21))];extra=' breathing-fire';}drawDragonImpact(n,{phase:pose==='attack'?'claw':pose,local:pose==='attack'?800:0});if(n.area&&e.aim){n.area.style.transform=`translate(${e.aim.x-50}%,${e.aim.y-83}%)`;}}
   else if(pose==='attack'||pose==='dash'){const duration=n.type==='stormboss'?(pose==='dash'?.35:.65):.45;const q=Math.max(0,duration-(e.attackUntil-time));const ff=def.frames[pose]||def.frames.attack;frameNo=ff[Math.min(ff.length-1,Math.floor(q/duration*ff.length))];}else if(n.type==='summoner'&&e.attackUntil>time){frameNo=2;extra=' healing';}
   n.el.className='monster '+pose+(s.prep?' phantom':'')+(['warrior','dragon','summoner','guard','greed','stormboss'].includes(n.type)?' '+n.type:'')+(selected===n?' selected':'')+extra;positionActor(n,e,host);n.el.style.zIndex=String(Math.floor(e.y*10)+i);const hp=String(Math.ceil(e.hp)),pct=(100*e.hp/e.maxHp).toFixed(2)+'%';if(n.text.textContent!==hp)n.text.textContent=hp;if(n.fill.style.width!==pct)n.fill.style.width=pct;if(frameNo!==n.last){n.last=frameNo;n.img.src=path(n.type,frameNo);}
  });
  const ids=new Set();for(const a of allies){if(!a||a.hp<=0||a.ready>time)continue;ids.add(a.id);const n=actorNode(a),pose=a.pose||'idle',special=a.unitId==='tempest',f=formOf(a.form);let frameNo,src;if(special){if(f==='heal'){frameNo=pose==='attack'?[12,13,14,15][Math.min(3,Math.floor(Math.max(0,.65-(a.attackUntil-time))/.16))]:[12,13,15,13][Math.floor(now/320)%4];}else if(f==='ranged'){frameNo=pose==='attack'?[20,21,22,22,23,20][Math.min(5,Math.floor(Math.max(0,RANGED_TIMING.end-(a.attackUntil-time))/(RANGED_TIMING.end/6)))]:pose==='walk'?[16,17,18,19][Math.floor(now/125)%4]:20;}else{frameNo=pose==='walk'?[0,1,2,3][Math.floor(now/100)%4]:pose==='attack'?[4,5,6,7][Math.min(3,Math.floor(Math.max(0,.42-(a.attackUntil-time))/.105))]:0;}src=tempestPath(frameNo);}else{frameNo=pose==='walk'?Math.floor(now/150)%4:pose==='attack'?[5,6,7,4][Math.min(3,Math.floor(Math.max(0,.42-(a.attackUntil-time))/.105))]:4;src=northPath(frameNo);}
   const cls='monster friendly '+pose+(special?' tempest '+f:'')+(selectedAlly===a.id?' selected':'');if(n.el.className!==cls)n.el.className=cls;positionActor(n,a,host);const z=String(Math.floor(a.y*10));if(n.el.style.zIndex!==z)n.el.style.zIndex=z;const hp=String(Math.ceil(a.hp));if(n.text.textContent!==hp)n.text.textContent=hp;const pct=(100*a.hp/a.maxHp).toFixed(2)+'%';if(n.fill.style.width!==pct)n.fill.style.width=pct;if(n.last!==src){n.last=src;n.img.src=src;}friendlyFX(n,a,time);if(selectedAlly===a.id)showAlly(a);}
  for(const [id,n] of friendlyNodes)if(!ids.has(id)){n.el.remove();n.orb?.remove();n.bolt?.remove();friendlyNodes.delete(id);if(selectedAlly===id){selectedAlly=null;$('enemyDetails').hidden=true;}}
  collectRewards(state);
  if(selected){if(selected.current?.hp<=0){selected=null;$('enemyDetails').hidden=true;}else{updateDetails({...s,elapsed:time*1000});$('enemyHP').textContent=Math.ceil(selected.current?.hp??selected.hp)+' / '+(selected.current?.maxHp??selected.hp);}}
  if(s.hp<=0){$('resultPanel').querySelector('h2').textContent='Base destroyed';$('resultWave').textContent='Wave '+number+' · Defeat';$('resultPanel').hidden=false;board.tick(s,m);return;}
  if(state?.done&&s.hp>0){if(!finishedAt)finishedAt=now;if(number===10){$('resultPanel').querySelector('h2').textContent='Victory';$('resultWave').textContent='Wave 10';$('resultPanel').hidden=false;return;}if(host&&now-finishedAt>1600&&!advancing)$('testNextWave').click();}
  frame=requestAnimationFrame(render);
 }
 for(const i of [0,1,2,3,4,5,6,7,12,13,14,15,16,17,18,19,20,21,22,23]){const im=new Image();im.src=tempestPath(i);if(i<8){const k=new Image();k.src=northPath(i);}}
 for(const [type,def] of Object.entries(MONSTERS))for(const i of new Set(Object.values(def.frames).flat())){const img=new Image();img.src=path(type,i);}const preload=new Image();preload.src='assets/monsters/crystal.webp?v=11';
 return {reset,leave};
}
