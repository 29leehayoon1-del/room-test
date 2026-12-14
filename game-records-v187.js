import {portraitFor} from './ability-v154.js';

const make=(tag,cls,text)=>{
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;
 return n;
};
const safeCopy=value=>{
 try{return JSON.parse(JSON.stringify(value));}catch{return null;}
};
const pad=n=>String(n).padStart(6,'0');
const timeLabel=ms=>{
 const total=Math.max(0,Math.floor((Number(ms)||0)/1000));
 const m=Math.floor(total/60),s=total%60;
 return m+':'+String(s).padStart(2,'0');
};
const formatDate=value=>{
 const n=Number(value)||0;
 return n?new Date(n).toLocaleString():'Date unavailable';
};
const pick=(o,keys)=>{
 const out={};
 for(const k of keys)if(o&&o[k]!==undefined&&o[k]!==null)out[k]=o[k];
 return out;
};
function compactCombat(c){
 if(!c)return null;
 const enemyKeys=['id','type','hp','maxHp','x','y','pose','attackUntil','chargeUntil','fireUntil','aim','damage','deadAllies','cocoonUntil','inheritedDamage','stealBonus','baseDamage','linkId','bloodStacks','demonAttacks','bloodHits','demonPoseAt','demonImpactAt','demonFacing','riftBossId','riftGuard','riftStacks','riftHits','riftPortals','riftPoseAt','riftDuration','riftDeathAt','enraged','immortalUntil','roarStart','roarEnd','roarLeft','punches','walkAt','punchAt','punchDuration','castAt','healNext','hydroUntil','chillUntil','freezeUntil'];
 const allyKeys=['id','owner','unitId','cell','form','hp','maxHp','x','y','pose','attackUntil','ready','rank','level','damage','aim','teleportUntil','tripletWaves','shotAt','shields','hpShield','hpShieldMax','spinAt','spinInterval','poseAt','walkAt','walkFacing','transformAt','transformUntil','fireUntil','chargeUntil','cocoonUntil','fireDamage','capturedWave','sourceIndex','flying','stealBonus','deadAllies','horrorUntil','bloodAffliction','linkId','bloodStacks','demonPoseAt','demonImpactAt','demonFacing','enraged','immortalUntil','guardCell','guardUnitId','spa','range','baseSpeed','luckyUntil','luckyDamage','luckySpeed','lootPhase','lootCell','lootUnit'];
 return {
  number:c.number,t:c.t,hp:c.hp,done:!!c.done,
  enemies:(c.enemies||[]).map(e=>pick(e,enemyKeys)),
  allies:(c.allies||[]).map(a=>pick(a,allyKeys))
 };
}
function interpolateActors(a,b,f){
 const right=new Map((b||[]).map(x=>[x.id,x]));
 return (a||[]).map(x=>{
  const y=right.get(x.id);
  if(!y)return x;
  const out={...x};
  for(const k of ['x','y','hp'])if(Number.isFinite(x[k])&&Number.isFinite(y[k]))out[k]=x[k]+(y[k]-x[k])*f;
  if(f>=.5)for(const k of ['pose','aim','attackUntil','chargeUntil','fireUntil','rank','level','form'])if(y[k]!==undefined)out[k]=y[k];
  return out;
 }).concat((b||[]).filter(x=>!(a||[]).some(y=>y.id===x.id)));
}
export function createGameRecords({db,ref,push,set,get,update,serverTimestamp,identity}){
 let active=null,dialog=null,view='list',selectedUid='',selectedName='',replay=null,raf=0;
 const actorNodes=new Map();
 function event(type,detail={}){
  const c=active;if(!c||c.finished)return;
  if(c.eventCount>=20000){c.truncated=true;return;}
  c.pendingEvents.push({t:Math.max(0,performance.now()-c.startedAt),type:String(type||'event'),detail:safeCopy(detail)||{}});
  c.eventCount++;
  if(c.pendingEvents.length>=20)void flush(c);
 }
 function frame(data={}){
  const c=active;if(!c||c.finished||!data.combat)return;
  const now=performance.now();
  if(c.lastFrameAt&&now-c.lastFrameAt<450)return;
  c.lastFrameAt=now;
  if(c.frameCount>=3600){c.truncated=true;return;}
  c.pendingFrames.push({
   t:Math.max(0,now-c.startedAt),
   wave:Number(data.wave)||1,
   prep:!!data.prep,
   hp:Number.isFinite(Number(data.hp))?Number(data.hp):500,
   speed:[1,2,3].includes(Number(data.speed))?Number(data.speed):1,
   combat:compactCombat(data.combat),
   board:safeCopy(data.board),
   peerBoard:safeCopy(data.peerBoard),
   ui:safeCopy(data.ui)
  });
  c.frameCount++;
  if(c.pendingFrames.length>=5)void flush(c);
 }
 async function flush(c=active){
  if(!c||c.flushing||c.failed)return c?.queue;
  if(!c.pendingFrames.length&&!c.pendingEvents.length)return c.queue;
  c.flushing=true;
  const frames=c.pendingFrames.splice(0),events=c.pendingEvents.splice(0);
  const patch={};
  for(const f of frames)patch['frames/f'+pad(c.frameSeq++)]=f;
  for(const e of events)patch['events/e'+pad(c.eventSeq++)]=e;
  c.queue=c.queue.then(async()=>{
   const ok=await c.ready;
   if(!ok)throw new Error('The replay record could not be created.');
   await update(ref(db,c.path),patch);
  }).catch(error=>{
   c.error=error;
   c.pendingFrames.unshift(...frames);
   c.pendingEvents.unshift(...events);
  }).finally(()=>{c.flushing=false;});
  await c.queue;
  return c.queue;
 }
 async function start(match){
  if(active)await finish('interrupted',{reason:'A new game started.'});
  const owner=String(match?.self||identity()?.activeUid||identity()?.uid||'');
  if(!owner)return null;
  const recordRef=push(ref(db,'gameRecords/'+owner));
  const c={
   uid:owner,key:recordRef.key,path:'gameRecords/'+owner+'/'+recordRef.key,
   startedAt:performance.now(),lastFrameAt:0,frameSeq:0,eventSeq:0,
   frameCount:0,eventCount:0,pendingFrames:[],pendingEvents:[],
   queue:Promise.resolve(),flushing:false,finished:false,failed:false,truncated:false,error:null
  };
  active=c;
  const me=identity()||{};
  const names=[String(match.selfName||me.username||'Player')];
  if(match.otherName)names.push(String(match.otherName));
  c.ready=set(recordRef,{
   meta:{
    version:187,username:String(match.selfName||me.username||'Player'),
    mode:match.kind==='coop'?'coop':'solo',players:names,
    startedAt:serverTimestamp(),status:'recording',
    roomId:match.id?String(match.id):null
   },
   frames:{},events:{}
  }).then(()=>true).catch(error=>{c.failed=true;c.error=error;return false;});
  event('game.start',{mode:match.kind==='coop'?'Co-op':'Solo',players:names});
  c.timer=setInterval(()=>{void flush(c);},5000);
  return recordRef.key;
 }
 async function finish(outcome='interrupted',detail={}){
  const c=active;if(!c||c.finished)return;
  event('game.finish',{outcome,...detail});
  c.finished=true;
  clearInterval(c.timer);
  for(let pass=0;pass<3&&(c.pendingFrames.length||c.pendingEvents.length||c.flushing);pass++){await flush(c);await c.queue;}
  try{
   const meta={
    status:'finished',outcome:String(outcome),
    endedAt:serverTimestamp(),
    durationMs:Math.max(0,Math.round(performance.now()-c.startedAt)),
    frameCount:c.frameCount,eventCount:c.eventCount,
    truncated:c.truncated===true
   };
   if(Number.isFinite(Number(detail.wave)))meta.finalWave=Number(detail.wave);
   await update(ref(db,c.path+'/meta'),meta);
  }catch(error){c.error=error;}
  if(active===c)active=null;
 }
 function closePlayback(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(replay){replay.playing=false;replay=null;}
  actorNodes.clear();
  if(dialog?.open)dialog.close();
 }
 function ensureDialog(){
  if(dialog)return dialog;
  dialog=make('dialog','game-records187');
  dialog.setAttribute('aria-label','Game Records');
  dialog.addEventListener('close',()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(replay)replay.playing=false;replay=null;actorNodes.clear();});
  document.body.append(dialog);
  return dialog;
 }
 function open(uid,username){
  if(!identity()?.admin)return;
  closePlayback();
  selectedUid=String(uid);selectedName=String(username||'Player');view='list';
  const d=ensureDialog();
  if(!d.open)d.showModal();
  renderList();
 }
 function showMessage(host,message){
  host.replaceChildren(make('p','gr-empty',message));
 }
 async function renderList(){
  const d=ensureDialog();if(!d.open)return;
  view='list';d.replaceChildren();
  const head=make('header','gr-head');
  const title=make('div','gr-title');
  title.append(make('small','gr-eyebrow','BELDE ADMIN'),make('h2','','Game Records'),make('p','gr-muted','Games played by '+selectedName));
  const close=make('button','gr-close','Close');close.type='button';close.onclick=closePlayback;
  head.append(title,close);
  const body=make('div','gr-list');
  d.append(head,body);
  showMessage(body,'Loading game records…');
  try{
   const snap=await get(ref(db,'gameRecords/'+selectedUid));
   if(!d.open||view!=='list')return;
   const data=snap.val()||{};
   const records=Object.entries(data).filter(([,v])=>v&&v.meta).sort((a,b)=>(Number(b[1].meta.startedAt)||0)-(Number(a[1].meta.startedAt)||0));
   body.replaceChildren();
   if(!records.length){showMessage(body,'No games recorded yet. Games played after V187 is deployed will appear here.');return;}
   for(const [id,record] of records){
    const meta=record.meta||{};
    const card=make('button','gr-record');
    card.type='button';
    const top=make('div','gr-record-top');
    top.append(make('strong','',formatDate(meta.startedAt)),make('span','gr-outcome '+String(meta.outcome||meta.status||'recording').toLowerCase(),meta.outcome||'Recording'));
    const stats=make('div','gr-record-stats');
    stats.append(make('span','',String(meta.mode||'Solo').toUpperCase()),make('span','',(Number(meta.finalWave)||0)?'Wave '+meta.finalWave:'Wave unknown'),make('span','',timeLabel(meta.durationMs||0)),make('span','',''+(Number(meta.eventCount)||0)+' events'));
    card.append(top,stats);
    card.onclick=()=>loadReplay(id,record);
    body.append(card);
   }
  }catch(error){const denied=/permission denied|PERMISSION_DENIED/i.test(String(error?.message||error?.code||error));showMessage(body,denied?'Supabase blocked the Game Records read. Re-run the latest schema.sql, then reload this page.':'Could not load game records: '+(error.message||error));}
 }
 async function loadReplay(id,record){
  const d=ensureDialog();view='replay';d.replaceChildren();
  let full=record;
  try{
   const snap=await get(ref(db,'gameRecords/'+selectedUid+'/'+id));
   if(snap.exists())full=snap.val();
  }catch(error){showMessage(d,'Could not load replay: '+(error.message||error));return;}
  if(!d.open||view!=='replay')return;
  const meta=full.meta||{};
  const frames=Object.entries(full.frames||{}).sort((a,b)=>a[0].localeCompare(b[0])).map(x=>x[1]).filter(x=>Number.isFinite(Number(x?.t)));
  const events=Object.entries(full.events||{}).sort((a,b)=>a[0].localeCompare(b[0])).map(x=>x[1]).filter(x=>Number.isFinite(Number(x?.t)));
  if(!frames.length){showMessage(d,'This record has no replay frames. It may be an incomplete recording.');return;}
  const duration=Math.max(Number(meta.durationMs)||0,Number(frames[frames.length-1].t)||0);
  replay={id,meta,frames,events,duration,current:0,speed:1,playing:false,lastAt:0};
  buildReplay();
 }
 function buildReplay(){
  const r=replay,d=ensureDialog();d.replaceChildren();
  const head=make('header','gr-head gr-replay-head');
  const back=make('button','gr-back','← Game records');back.type='button';back.onclick=()=>{if(replay)replay.playing=false;renderList();};
  const title=make('div','gr-title');
  title.append(make('small','gr-eyebrow','FULL GAME REPLAY'),make('h2','',selectedName),make('p','gr-muted',formatDate(r.meta.startedAt)+' · '+String(r.meta.mode||'Solo').toUpperCase()+' · '+String(r.meta.outcome||'Recording')));
  const close=make('button','gr-close','Close');close.type='button';close.onclick=closePlayback;
  head.append(back,title,close);

  const layout=make('div','gr-replay-layout');
  const left=make('section','gr-main');
  const stage=make('div','gr-stage');
  const field=make('div','gr-field');
  const crystal=make('img','gr-crystal');crystal.src='assets/monsters/crystal.webp';crystal.alt='Base crystal';
  const fieldHud=make('div','gr-field-hud');
  const waveBadge=make('span','gr-field-tag','Wave 1');
  const prepBadge=make('span','gr-field-tag prep','Preparation');
  const baseBadge=make('span','gr-field-tag','500 / 500 HP');
  const speedBadge=make('span','gr-field-tag','1×');
  fieldHud.append(waveBadge,prepBadge,baseBadge,speedBadge);
  field.append(crystal,fieldHud);stage.append(field);
  const replayNote=make('p','gr-replay-note','The battlefield, health bars, summon board, upgrades, currencies, enemy roster and recorded actions are reconstructed from saved snapshots. Older recordings may not contain every panel state.');
  const metaLine=make('div','gr-frame-meta');

  const controls=make('div','gr-controls');
  const play=make('button','gr-play','Play');play.type='button';
  const speed=make('div','gr-speeds');
  const speedButtons={};
  for(const n of [1,2,5]){const b=make('button','gr-speed',n+'×');b.type='button';b.onclick=()=>{if(!replay)return;replay.speed=n;for(const k of [1,2,5])speedButtons[k].classList.toggle('active',k===n);};speedButtons[n]=b;speed.append(b);}
  const clock=make('span','gr-clock','0:00 / 0:00');
  const slider=make('input','gr-slider');slider.type='range';slider.min='0';slider.max=String(Math.max(1,r.duration));slider.step='100';slider.value='0';
  slider.addEventListener('input',()=>{if(!replay)return;replay.current=Number(slider.value);replay.playing=false;play.textContent='Play';renderAt(replay.current);});
  play.onclick=()=>{if(!replay)return;replay.playing=!replay.playing;play.textContent=replay.playing?'Pause':'Play';replay.lastAt=0;if(replay.playing)raf=requestAnimationFrame(playLoop);else if(raf){cancelAnimationFrame(raf);raf=0;}};
  controls.append(play,speed,clock);

  const right=make('aside','gr-side');
  const statsPanel=make('section','gr-replay-panel');
  const statsHead=make('div','gr-panel-head');statsHead.append(make('strong','','Battle status'),make('span','gr-muted','Live snapshot'));statsPanel.append(statsHead);
  const statsGrid=make('div','gr-status-grid');
  const stat=(label)=>{const box=make('div','gr-stat');box.append(make('small','',label));const value=make('strong','','—');box.append(value);statsGrid.append(box);return value;};
  const waveValue=stat('WAVE'),hpValue=stat('BASE HP'),prepValue=stat('PREPARATION'),speedValue=stat('SPEED');
  statsPanel.append(statsGrid);

  const walletPanel=make('section','gr-replay-panel');
  const walletHead=make('div','gr-panel-head');walletHead.append(make('strong','','Currency & rewards'),make('span','gr-muted','Recorded economy'));
  const walletLine=make('div','gr-wallet-line','Belde balance: —');
  const crystalLine=make('div','gr-wallet-line','Crystals: —');
  const packsLine=make('div','gr-wallet-line','Packs: —');
  walletPanel.append(walletHead,walletLine,crystalLine,packsLine);

  const boardPanel=make('section','gr-replay-panel');
  const boardHead=make('div','gr-panel-head');boardHead.append(make('strong','','Summon board'),make('span','gr-muted','15 slots'));
  const boardGrid=make('div','gr-board-grid');
  const boardStatus=make('div','gr-board-status','Board state not recorded.');
  const boardPocket=make('div','gr-pocket');
  boardPanel.append(boardHead,boardGrid,boardStatus,boardPocket);

  const upgradePanel=make('section','gr-replay-panel');
  const upgradeHead=make('div','gr-panel-head');upgradeHead.append(make('strong','','Upgrades'),make('span','gr-muted','Unit levels'));
  const upgradeList=make('div','gr-upgrade-list');
  upgradePanel.append(upgradeHead,upgradeList);

  const rosterPanel=make('section','gr-replay-panel');
  const rosterHead=make('div','gr-panel-head');rosterHead.append(make('strong','','Enemies'),make('span','gr-muted','Roster'));
  const rosterCounts=make('div','gr-roster-counts');
  const rosterAlive=make('div','gr-roster-grid');
  const rosterDead=make('div','gr-roster-grid dead');
  rosterPanel.append(rosterHead,rosterCounts,make('small','gr-roster-label','ALIVE'),rosterAlive,make('small','gr-roster-label','DEFEATED'),rosterDead);

  const detailPanel=make('section','gr-replay-panel');
  const detailHead=make('div','gr-panel-head');detailHead.append(make('strong','','Selected unit / enemy'),make('span','gr-muted','Inspection'));
  const detailBody=make('div','gr-detail-body','No unit or enemy selected at this moment.');
  detailPanel.append(detailHead,detailBody);

  const sellPanel=make('section','gr-replay-panel');
  const sellHead=make('div','gr-panel-head');sellHead.append(make('strong','','Sell / action history'),make('span','gr-muted','Recorded sales'));
  const sellBody=make('div','gr-sales','No units sold during this run.');
  sellPanel.append(sellHead,sellBody);

  let peerBoardGrid=null,peerBoardPocket=null,peerBoardStatus=null,peerBoardPanel=null;
  if(r.meta.mode==='coop'){
    peerBoardPanel=make('section','gr-replay-panel');
    const peerHead=make('div','gr-panel-head');peerHead.append(make('strong','','Teammate summon board'),make('span','gr-muted','Shared match'));
    peerBoardGrid=make('div','gr-board-grid');peerBoardStatus=make('div','gr-board-status','Teammate board not recorded.');
    peerBoardPocket=make('div','gr-pocket');
    peerBoardPanel.append(peerHead,peerBoardGrid,peerBoardStatus,peerBoardPocket);
  }

  const eventPanel=make('section','gr-replay-panel');
  const eventHead=make('div','gr-panel-head');eventHead.append(make('strong','','Game timeline'),make('span','gr-muted',String(r.events.length)+' events'));
  const eventList=make('div','gr-events');
  for(const ev of r.events){
    const row=make('button','gr-event');
    row.type='button';
    row.append(make('time','',timeLabel(ev.t)),make('span','',eventText(ev)));
    row.onclick=()=>{if(!replay)return;replay.current=Number(ev.t)||0;replay.playing=false;play.textContent='Play';if(raf)cancelAnimationFrame(raf);raf=0;slider.value=String(replay.current);renderAt(replay.current);};
    eventList.append(row);
  }
  eventPanel.append(eventHead,eventList);
  right.append(statsPanel,walletPanel,boardPanel,upgradePanel,rosterPanel,detailPanel,sellPanel);
  if(peerBoardPanel)right.append(peerBoardPanel);
  right.append(eventPanel);
  left.append(stage,replayNote,metaLine,controls,slider);
  layout.append(left,right);d.append(head,layout);
  replay.ui={field,fieldHud,waveBadge,prepBadge,baseBadge,speedBadge,metaLine,waveValue,hpValue,prepValue,speedValue,boardGrid,boardPocket,boardStatus,upgradeList,walletLine,crystalLine,packsLine,rosterAlive,rosterDead,rosterCounts,detailBody,sellBody,peerBoardGrid,peerBoardPocket,peerBoardStatus,clock,slider,play,speedButtons};
  for(const k of [1,2,5])speedButtons[k].classList.toggle('active',k===1);
  renderAt(0);
 }
 function eventText(ev){
  const x=ev.detail||{},type=ev.type||'event';
  if(type==='game.start')return 'Game started · '+(x.mode||'Battle');
  if(type==='game.finish')return 'Game ended · '+(x.outcome||'unknown');
  if(type==='wave.start')return 'Wave '+(x.wave||'?')+' started';
  if(type==='game.speed')return 'Game speed changed to '+(x.speed||1)+'×';
  if(type==='enemy.inspect')return 'Inspected '+(x.enemyName||x.enemyType||'enemy')+' ability';
  if(type==='ability.inspect')return 'Viewed ability · '+(x.name||'Ability');
  if(type==='unit.inspect')return 'Inspected '+(x.name||x.unitId||'unit');
  if(type==='unit.summon')return 'Summoned '+(x.unitId||'unit')+' in slot '+(Number(x.cell)+1);
  if(type==='unit.move')return 'Moved '+(x.unitId||'unit')+' · '+(Number(x.from)+1)+' → '+(Number(x.to)+1);
  if(type==='unit.merge')return 'Merged '+(x.unitId||'units')+' · rank +'+(x.rank||'?');
  if(type==='unit.swap')return 'Swapped board slots '+(Number(x.from)+1)+' and '+(Number(x.to)+1);
  if(type==='unit.sell')return 'Sold '+(x.name||x.unitId||'unit');
  if(type==='unit.upgrade')return 'Upgraded '+(x.unitId||'unit')+' to level '+(x.level||'?');
  if(type==='currency.crystal')return 'Earned a crystal · '+(x.crystals??'')+' remaining';
  if(type==='wallet.reward')return 'Earned +'+(x.amount||0)+' Belde';
  if(type==='unit.deploy')return 'Deployed '+((x.units||[]).map(u=>u.unitId).join(', ')||'units')+' · Wave '+(x.wave||'?');
  if(type==='unit.recruit-transfer')return 'Moved a recruit between board and pocket';
  if(type==='peer.board.update')return 'Teammate changed their board';
  if(type==='triplets.change')return 'Changed Triplets form to '+(x.form||'');
  return type.replace(/[._-]/g,' ');
 }
 function drawBoard(board,grid,pocketNode,statusNode){
  if(!grid||!pocketNode)return;
  grid.replaceChildren();
  const cells=Array.isArray(board?.cells)?board.cells:Array(15).fill(null);
  const count=Math.max(15,cells.length);
  grid.style.gridTemplateColumns='repeat(5,minmax(0,1fr))';
  for(let i=0;i<count;i++){
   const piece=cells[i],slot=make('div','gr-board-slot'+(Number(board?.selected)===i?' selected':''));
   if(piece){
    const img=make('img');img.src=portraitFor(piece.id,piece.form);img.alt=piece.id;
    slot.append(img,make('b','',piece.id==='looter'?'Lv.'+(piece.rank||1):'+'+(piece.rank||1)));
   }else slot.append(make('span','gr-empty-slot','·'));
   grid.append(slot);
  }
  pocketNode.replaceChildren();
  const pocket=(board?.inventory||[]).filter(Boolean);
  pocketNode.append(make('small','gr-muted',pocket.length?'Pocket: '+pocket.map(x=>x.id+' +'+(x.rank||1)).join(' · '):'No pocket recruits'));
  if(statusNode)statusNode.textContent=board
   ?(board.freeEpic?'Free Epic summon available':'Summon cost: 1 crystal')+' · '+(board.rolling?'Summoning…':'Ready')+' · '+(Number(board.crystals)||0)+' crystals'
   :'Board state not recorded in this older replay.';
 }
 function drawUpgrades(board,host){
  host.replaceChildren();
  const entries=Object.entries(board?.levels||{}).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  if(!entries.length){host.append(make('small','gr-muted','No upgrade levels were recorded.'));return;}
  for(const [unit,level] of entries){
   const row=make('div','gr-upgrade-row'),img=make('img');img.src=portraitFor(unit);img.alt='';
   row.append(img,make('span','',unit.replace(/-/g,' ')),make('b','','Lv. '+level));host.append(row);
  }
 }
 function drawRoster(combat,ui){
  const enemies=combat?.enemies||[],alive=enemies.filter(e=>Number(e.hp)>0),dead=enemies.filter(e=>Number(e.hp)<=0);
  ui.rosterCounts.textContent=alive.length+' alive · '+dead.length+' defeated';
  const fill=(host,items,isDead)=>{
   host.replaceChildren();
   for(const enemy of items.slice(0,24)){
    const item=make('div','gr-roster-item'+(isDead?' dead':''));
    const img=make('img');img.src=portraitFor(enemy.type);img.alt='';
    const info=make('span','',String(enemy.type||'Enemy').replace(/-/g,' '));
    const hp=make('small','',Math.ceil(Math.max(0,Number(enemy.hp)||0))+' / '+Math.ceil(Number(enemy.maxHp)||0));
    const bar=make('i','gr-roster-hp'),fill=make('b');fill.style.width=Math.max(0,Math.min(100,(Number(enemy.hp)||0)/Math.max(1,Number(enemy.maxHp)||1)*100))+'%';bar.append(fill);
    item.append(img,info,hp,bar);host.append(item);
   }
   if(!items.length)host.append(make('small','gr-muted',isDead?'No defeated enemies yet.':'No enemies on the field.'));
  };
  fill(ui.rosterAlive,alive,false);fill(ui.rosterDead,dead,true);
 }
 function drawDetails(combat,selected,host){
  host.replaceChildren();
  if(!selected){host.textContent='No unit or enemy selected at this moment.';return;}
  const list=selected.kind==='enemy'?(combat?.enemies||[]):(combat?.allies||[]);
  const actor=list.find(x=>String(x.id)===String(selected.id));
  if(!actor){host.textContent='Selected '+selected.kind+' is not present in this frame.';return;}
  const unitId=selected.kind==='enemy'?actor.type:actor.unitId;
  const img=make('img','gr-detail-portrait');img.src=portraitFor(unitId,actor.form);img.alt='';
  const info=make('div','gr-detail-info');
  info.append(make('strong','',String(unitId||'Unit').replace(/-/g,' ')),make('span','',Math.ceil(Number(actor.hp)||0)+' / '+Math.ceil(Number(actor.maxHp)||0)+' HP'));
  if(actor.rank)info.append(make('span','','Rank +'+actor.rank));
  if(actor.level)info.append(make('span','','Level '+actor.level));
  host.append(img,info);
 }
 function drawSales(events,t,host){
  host.replaceChildren();
  const sales=(events||[]).filter(ev=>ev.type==='unit.sell'&&Number(ev.t)<=t);
  if(!sales.length){host.textContent='No units sold during this run.';return;}
  for(const ev of sales.slice(-8).reverse()){
   const x=ev.detail||{};
   host.append(make('div','gr-sale-row',timeLabel(ev.t)+' · '+(x.name||x.unitId||'Unit')+(Number.isFinite(Number(x.refund))?' · +'+x.refund+' crystals':'')));
  }
 }
 function drawActors(combat){
  const ui=replay?.ui;if(!ui)return;
  const alive=new Set();
  const put=(actor,enemy)=>{
   if(!Number.isFinite(Number(actor.x))||!Number.isFinite(Number(actor.y)))return;
   const key=(enemy?'e:':'a:')+String(actor.id||actor.type||actor.unitId);
   alive.add(key);
   let node=actorNodes.get(key);
   if(!node){
    node=make('div','gr-actor '+(enemy?'enemy':'ally'));
    const img=make('img');img.alt='';
    const bar=make('span','gr-hp');const fill=make('i');
    bar.append(fill);const label=make('small','gr-actor-label');
    node.append(img,bar,label);ui.field.append(node);
    node._img=img;node._fill=fill;node._label=label;actorNodes.set(key,node);
   }
   const unitId=enemy?actor.type:actor.unitId;
   const src=portraitFor(unitId,actor.form);
   if(node._img.getAttribute('src')!==src)node._img.src=src;
   node.style.left=actor.x+'%';node.style.top=actor.y+'%';
   node.className='gr-actor '+(enemy?'enemy':'ally')+' '+String(actor.pose||'idle').replace(/[^a-z0-9_-]/gi,'');
   const hp=Math.max(0,Number(actor.hp)||0),max=Math.max(1,Number(actor.maxHp)||1);
   node._fill.style.width=Math.max(0,Math.min(100,hp/max*100))+'%';
   node._label.textContent=enemy?Math.ceil(hp):((actor.unitId||'').replace(/^recruit-/,'')+' +'+(actor.rank||1));
   node.style.opacity=hp<=0?'.28':'1';
  };
  for(const e of combat?.enemies||[])put(e,true);
  for(const a of combat?.allies||[])put(a,false);
  for(const [key,node] of actorNodes)if(!alive.has(key)){node.remove();actorNodes.delete(key);}
 }
 function framePair(t){
  const frames=replay.frames;let lo=0,hi=frames.length-1;
  while(lo<hi){const mid=Math.floor((lo+hi+1)/2);if(Number(frames[mid].t)<=t)lo=mid;else hi=mid-1;}
  const a=frames[lo],b=frames[Math.min(frames.length-1,lo+1)];
  const span=Math.max(1,Number(b.t)-Number(a.t)),f=Math.max(0,Math.min(1,(t-Number(a.t))/span));
  return {a,b,f};
 }
 function renderAt(t){
  if(!replay?.ui)return;
  const {a,b,f}=framePair(t),combatA=a.combat||{},combatB=b.combat||{};
  const combat={
   enemies:interpolateActors(combatA.enemies,combatB.enemies,f),
   allies:interpolateActors(combatA.allies,combatB.allies,f)
  };
  drawActors(combat);
  const current=f<.5?a:b,uiState=current.ui||{};
  let board=current.board||null,peerBoard=current.peerBoard||null;
  for(let i=replay.events.length-1;i>=0;i--){const ev=replay.events[i],detail=ev.detail||{};if(Number(ev.t)>t)continue;if(detail.board){board=detail.board;break;}}
  for(let i=replay.events.length-1;i>=0;i--){const ev=replay.events[i],detail=ev.detail||{};if(Number(ev.t)>t)continue;if(detail.peerBoard){peerBoard=detail.peerBoard;break;}}
  drawBoard(board,replay.ui.boardGrid,replay.ui.boardPocket,replay.ui.boardStatus);
  drawUpgrades(board,replay.ui.upgradeList);
  if(replay.ui.peerBoardGrid)drawBoard(peerBoard,replay.ui.peerBoardGrid,replay.ui.peerBoardPocket,replay.ui.peerBoardStatus);
  drawRoster(combat,replay.ui);
  drawDetails(combat,uiState.selected,replay.ui.detailBody);
  drawSales(replay.events,t,replay.ui.sellBody);

  const wave=Number(current.wave)||1,hp=Math.max(0,Number(current.hp)||0),baseMax=Math.max(1,Number(uiState.baseMax)||500);
  replay.ui.waveBadge.textContent='Wave '+wave;
  replay.ui.prepBadge.textContent=current.prep?'Preparation · '+(uiState.prepRemaining||'—'):'Battle in progress';
  replay.ui.prepBadge.hidden=!current.prep;
  replay.ui.baseBadge.textContent=Math.ceil(hp)+' / '+baseMax+' HP';
  replay.ui.speedBadge.textContent=(Number(current.speed)||1)+'×';
  replay.ui.waveValue.textContent=String(wave);
  replay.ui.hpValue.textContent=Math.ceil(hp)+' / '+baseMax;
  replay.ui.prepValue.textContent=current.prep?(uiState.prepRemaining||'—'):'Complete';
  replay.ui.speedValue.textContent=(Number(current.speed)||1)+'×';

  const belde=Number(uiState.beldeBalance);
  replay.ui.walletLine.textContent='Belde balance: '+(Number.isFinite(belde)?belde.toLocaleString():'Not recorded');
  replay.ui.crystalLine.textContent='Run earnings: +'+(Number(uiState.earnedBelde)||0)+' Belde · Crystals: '+(Number(board?.crystals)||0);
  replay.ui.packsLine.textContent='Packs owned: '+(uiState.packs??'—')+' regular · '+(uiState.doublePacks??'—')+' double';
  replay.ui.metaLine.textContent=(current.prep?'Preparation timer':'Battle')+' · '+(combat.enemies||[]).filter(e=>e.hp>0).length+' enemies alive · '+(combat.allies||[]).length+' friendly units';
  replay.ui.clock.textContent=timeLabel(t)+' / '+timeLabel(replay.duration);
  replay.ui.slider.value=String(Math.min(replay.duration,t));
 }
 function playLoop(now){
  if(!replay?.playing)return;
  if(!replay.lastAt)replay.lastAt=now;
  const delta=Math.min(100,Math.max(0,now-replay.lastAt));
  replay.lastAt=now;
  replay.current=Math.min(replay.duration,replay.current+delta*replay.speed);
  renderAt(replay.current);
  if(replay.current>=replay.duration){replay.playing=false;replay.ui.play.textContent='Play';raf=0;return;}
  raf=requestAnimationFrame(playLoop);
 }
 if(typeof document!=='undefined')document.addEventListener('game-replay-event',e=>{const d=e.detail||{};event(d.type||'ability.inspect',d);});
 function close(){closePlayback();}
 if(typeof window!=='undefined')window.addEventListener('pagehide',()=>{if(active)void finish('interrupted',{reason:'Page closed'});});
 return {open,close,start,event,frame,finish,getCurrentId:()=>active?.key||null};
}
