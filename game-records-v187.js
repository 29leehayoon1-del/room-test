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
  if(c.eventCount>=30000){c.truncated=true;return;}
  c.pendingEvents.push({t:Math.max(0,performance.now()-c.startedAt),type:String(type||'event'),detail:safeCopy(detail)||{}});
  c.eventCount++;
  if(c.pendingEvents.length>=20)void flush(c);
 }
 function frame(data={}){
  const c=active;if(!c||c.finished||!data.combat)return;
  const now=performance.now();
  if(c.lastFrameAt&&now-c.lastFrameAt<300)return;
  c.lastFrameAt=now;
  if(c.frameCount>=7200){c.truncated=true;return;}
  c.pendingFrames.push({
   t:Math.max(0,now-c.startedAt),
   wave:Number(data.wave)||1,
   prep:!!data.prep,
   prepRemaining:Number.isFinite(Number(data.prepRemaining))?Number(data.prepRemaining):null,
   elapsed:Number.isFinite(Number(data.elapsed))?Number(data.elapsed):0,
   hp:Number.isFinite(Number(data.hp))?Number(data.hp):500,
   hpMax:Number.isFinite(Number(data.hpMax))?Number(data.hpMax):500,
   speed:[1,2,3].includes(Number(data.speed))?Number(data.speed):1,
   combat:compactCombat(data.combat),
   board:safeCopy(data.board),
   peerBoard:safeCopy(data.peerBoard)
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
  dialog=make('dialog','game-records186');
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
  }catch(error){const denied=/permission denied|PERMISSION_DENIED/i.test(String(error?.message||error?.code||error));showMessage(body,denied?'Firebase blocked the Game Records read. Deploy the latest database-rules.json, then reload this page.':'Could not load game records: '+(error.message||error));}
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
  const game=make('section','gr-game-screen');
  const top=make('div','gr-game-topbar');
  const topLeft=make('div','gr-game-top-left');
  const wave=make('strong','gr-wave-label','WAVE 1');
  const mode=make('span','gr-game-mode',String(r.meta.mode||'Solo').toUpperCase());
  topLeft.append(wave,mode);
  const topRight=make('div','gr-game-top-right');
  const crystals=make('span','gr-top-currency','0 crystals');
  const speedLabel=make('span','gr-top-speed','1×');
  for(const text of ['Next','Turn off effects','Save & exit','Forfeit'])topRight.append(make('span','gr-game-pill',text));
  topRight.prepend(crystals,speedLabel);
  top.append(topLeft,topRight);

  const body=make('div','gr-game-body');
  const stageColumn=make('section','gr-game-stage-column');
  const stage=make('div','gr-stage');
  const field=make('div','gr-field');
  const crystal=make('img','gr-crystal');crystal.src='assets/monsters/crystal.webp';crystal.alt='Base crystal';
  const prepOverlay=make('div','gr-prep-overlay');
  const prepOverlayTitle=make('strong','','PREPARATION');
  const prepOverlayTime=make('b','','30');
  prepOverlay.append(prepOverlayTitle,prepOverlayTime);
  field.append(crystal,prepOverlay);stage.append(field);
  const baseHealth=make('div','gr-base-health');
  const baseLabel=make('span','gr-base-label','Base HP 500 / 500');
  const baseTrack=make('span','gr-base-track'),baseFill=make('i');baseTrack.append(baseFill);
  baseHealth.append(baseLabel,baseTrack);
  const metaLine=make('div','gr-frame-meta');
  stageColumn.append(stage,baseHealth,metaLine);

  const sidebar=make('aside','gr-game-sidebar');
  const prepPanel=make('section','gr-hud-panel gr-prep-panel');
  const prepHead=make('div','gr-panel-head');prepHead.append(make('strong','','Wave preparation'),make('span','gr-muted','Recorded'));
  const prepText=make('div','gr-prep-countdown','—');
  const prepCaption=make('small','gr-muted','Preparation timer');
  prepPanel.append(prepHead,prepText,prepCaption);

  const boardPanel=make('section','gr-hud-panel gr-board-panel');
  const boardHead=make('div','gr-panel-head');boardHead.append(make('strong','','Summon board'),make('span','gr-muted','Your units'));
  const boardGrid=make('div','gr-board-grid');
  const boardPocket=make('div','gr-pocket');
  const summonRow=make('div','gr-summon-row');
  const summonText=make('strong','gr-summon-button','Epic · FREE');
  const summonCaption=make('span','gr-muted','Recorded summon availability');
  summonRow.append(summonText,summonCaption);
  boardPanel.append(boardHead,boardGrid,boardPocket,summonRow);

  const sellPanel=make('section','gr-hud-panel gr-sell-panel');
  const sellLabel=make('span','gr-sell-label','Select a unit to sell');
  const sellButton=make('span','gr-sell-button','Sell');
  sellPanel.append(sellLabel,sellButton);

  const upgradePanel=make('section','gr-hud-panel gr-upgrade-panel');
  const upgradeHead=make('div','gr-panel-head');upgradeHead.append(make('strong','','Upgrades'),make('span','gr-muted','Recorded levels'));
  const upgradeList=make('div','gr-upgrade-list');
  upgradePanel.append(upgradeHead,upgradeList);

  const enemyPanel=make('section','gr-hud-panel gr-enemy-panel');
  const enemyHead=make('div','gr-panel-head');enemyHead.append(make('strong','','Enemies'),make('span','gr-muted','Battle status'));
  const enemyCounts=make('div','gr-enemy-counts');
  const enemiesAlive=make('strong','','Alive 0');
  const enemiesDead=make('strong','','0 Dead');
  enemyCounts.append(enemiesAlive,enemiesDead);
  const enemyRows=make('div','gr-enemy-rows');
  enemyPanel.append(enemyHead,enemyCounts,enemyRows);

  const peerBoardPanel=make('section','gr-hud-panel gr-peer-panel');
  const peerHead=make('div','gr-panel-head');peerHead.append(make('strong','','Teammate board'),make('span','gr-muted','Co-op actions'));
  const peerBoardGrid=make('div','gr-board-grid');
  const peerBoardPocket=make('div','gr-pocket');
  peerBoardPanel.append(peerHead,peerBoardGrid,peerBoardPocket);
  peerBoardPanel.hidden=r.meta.mode!=='coop';

  sidebar.append(prepPanel,boardPanel,sellPanel,upgradePanel,enemyPanel);
  if(r.meta.mode==='coop')sidebar.append(peerBoardPanel);
  body.append(stageColumn,sidebar);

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

  const timeline=make('section','gr-timeline-panel');
  const eventHead=make('div','gr-panel-head');eventHead.append(make('strong','','Player actions'),make('span','gr-muted',String(r.events.length)+' recorded events'));
  const eventList=make('div','gr-events');
  for(const ev of r.events){
   const row=make('button','gr-event');
   row.type='button';
   row.append(make('time','',timeLabel(ev.t)),make('span','',eventText(ev)));
   row.onclick=()=>{if(!replay)return;replay.current=Number(ev.t)||0;replay.playing=false;play.textContent='Play';if(raf)cancelAnimationFrame(raf);raf=0;slider.value=String(replay.current);renderAt(replay.current);};
   eventList.append(row);
  }
  timeline.append(eventHead,eventList);
  game.append(top,body,controls,slider,timeline);
  layout.append(game);d.append(head,layout);
  replay.ui={field,metaLine,boardGrid,boardPocket,peerBoardGrid,peerBoardPocket,peerBoardPanel,clock,slider,play,speedButtons,wave,mode,crystals,speedLabel,prepPanel,prepText,prepOverlay:prepOverlayTime,prepOverlayWrap:prepOverlay,baseFill,baseLabel,summonText,sellLabel,upgradeList,enemiesAlive,enemiesDead,enemyRows};
  for(const k of [1,2,5])speedButtons[k].classList.toggle('active',k===1);
  renderAt(0);
 }
 function eventText(ev){
  const x=ev.detail||{},type=ev.type||'event';
  if(type==='game.start')return 'Game started · '+(x.mode||'Battle');
  if(type==='unit.select')return 'Selected '+(x.unitId||'unit')+' for a game action';
  if(type==='unit.position-mode')return 'Changed placement mode · '+(x.unitId||'unit');
  if(type==='unit.inspect')return (x.owner==='teammate'?'Inspected teammate unit · ':'Inspected unit · ')+(x.name||x.unitId||'unit');
  if(type==='enemy.defeated')return 'Defeated '+(x.enemyName||x.enemyId||'enemy')+' · Wave '+(x.wave||'?');
  if(type==='crystal.gained')return 'Gained '+(x.amount||0)+' crystals';
  if(type==='effects.toggle')return x.enabled===false?'Turned effects off':'Turned effects on';
  if(type==='prep.skip')return 'Skipped preparation';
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
  if(type==='unit.deploy')return 'Deployed '+((x.units||[]).map(u=>u.unitId).join(', ')||'units')+' · Wave '+(x.wave||'?');
  if(type==='unit.recruit-transfer')return x.merged?'Merged a recruit in the '+(x.toArea||'board'):'Moved a recruit between board and pocket';
  if(type==='peer.board.update')return 'Teammate changed their board';
  if(type==='triplets.change')return 'Changed Triplets form to '+(x.form||'');
  return type.replace(/[._-]/g,' ');
 }
 function drawBoard(board,grid,pocketNode){
  if(!grid||!pocketNode)return;
  grid.replaceChildren();
  const cells=board?.cells||[],count=15;
  grid.style.gridTemplateColumns='repeat(5,minmax(0,1fr))';
  for(let i=0;i<count;i++){
   const piece=cells[i],slot=make('div','gr-board-slot'+(i===board?.selectedIndex?' selected':''));
   if(piece){
    const img=make('img');img.src=portraitFor(piece.id,piece.form);img.alt=piece.id;
    slot.append(img,make('b','',piece.id==='looter'?'Lv.'+(piece.rank||1):'+'+(piece.rank||1)));
   }else slot.append(make('span','gr-empty-slot','·'));
   grid.append(slot);
  }
  pocketNode.replaceChildren();
  const pocketSlots=board?.inventory||[];
  const pocket=pocketSlots.filter(Boolean);
  const capacity=pocketSlots.length||5;
  pocketNode.append(make('small','gr-muted','Pocket '+pocket.length+' / '+capacity));
  for(let i=0;i<capacity;i++){
   const piece=pocketSlots[i],chip=make('span','gr-pocket-chip'+(i===board?.selectedPocket?' selected':''));
   if(piece){const img=make('img');img.src=portraitFor(piece.id);img.alt='';chip.append(img,make('b','',displayUnitName(piece.id)+' +'+(piece.rank||1)));}
   else chip.append(make('small','gr-muted','Empty'));
   pocketNode.append(chip);
  }
 }
 function displayUnitName(id){
  const names={knight:'Knight',promise1:'Promise 1',promise2:'Shield Master',promise3:'Absorber',sniper:'Sniper',spear:'Spear Thrower',sheepherder:'Sheep Herder',looter:'Looter',tempest:'Triplets',waterqueen:'Tideweaver'};
  return names[id]||String(id||'Unit').replace(/^recruit-/,'').replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
 }
 function drawReplayHUD(frame,combat,board,peerBoard,t){
  const ui=replay?.ui;if(!ui)return;
  const wave=Number(frame.wave)||1,hp=Math.max(0,Number(frame.hp)||0),maxHp=Math.max(1,Number(frame.hpMax)||500);
  ui.wave.textContent='WAVE '+wave;
  ui.mode.textContent=String(replay.meta.mode||'Solo').toUpperCase();
  ui.crystals.textContent=(Number(board?.crystals)||0)+' crystals · '+(Number(board?.water?.shards)||0)+' water shards';
  ui.speedLabel.textContent=(Number(frame.speed)||1)+'×';
  ui.prepPanel.hidden=!frame.prep;
  ui.prepText.textContent=frame.prepRemaining==null?'PREPARATION':String(Math.max(0,Number(frame.prepRemaining)))+'s';
  ui.prepOverlayWrap.hidden=!frame.prep;
  ui.prepOverlay.textContent=frame.prepRemaining==null?'PREP':String(Math.max(0,Number(frame.prepRemaining)));
  ui.baseLabel.textContent='Base HP '+Math.ceil(hp)+' / '+Math.ceil(maxHp);
  ui.baseFill.style.width=Math.max(0,Math.min(100,hp/maxHp*100))+'%';
  ui.metaLine.textContent='Wave '+wave+' · '+(frame.prep?'Preparation':'Battle in progress')+' · '+timeLabel(t);
  const selected=Number.isInteger(board?.selectedIndex)&&board.selectedIndex>=0?board.cells?.[board.selectedIndex]:null;
  const selectedPocket=Number.isInteger(board?.selectedPocket)&&board.selectedPocket>=0?board.inventory?.[board.selectedPocket]:null;
  ui.sellLabel.textContent=selected?'Selected: '+displayUnitName(selected.id)+' +'+(selected.rank||1):selectedPocket?'Pocket selected: '+displayUnitName(selectedPocket.id)+' +'+(selectedPocket.rank||1):'Select a unit to sell';
  ui.summonText.textContent=board?.freeEpic?'Epic · FREE':board?.unlimitedCrystals?'Summon · FREE':'Summon · 1 Crystal';
  ui.upgradeList.replaceChildren();
  const seen=new Set();
  for(const piece of board?.cells||[]){
   if(!piece||seen.has(piece.id))continue;seen.add(piece.id);
   const row=make('div','gr-upgrade-row');
   const img=make('img');img.src=portraitFor(piece.id,piece.form);img.alt='';
   const info=make('span','gr-upgrade-info');
   const level=piece.id==='looter'?(piece.rank||1):Number(board?.levels?.[piece.id])||1;
   info.append(make('strong','',displayUnitName(piece.id)),make('small','gr-muted','Level '+level+(level>=6?' · MAX':' · Upgrade cost '+level)));
   row.append(img,info,make('b','gr-upgrade-level',level>=6?'MAX':'Lv.'+level));
   ui.upgradeList.append(row);
  }
  for(const [name,levelValue] of Object.entries(board?.water?.levels||{})){
   const row=make('div','gr-upgrade-row gr-water-upgrade');
   const img=make('img');img.src='assets/ui/v152/water-shard.webp';img.alt='';
   const info=make('span','gr-upgrade-info');
   info.append(make('strong','','Water · '+displayUnitName(name)),make('small','gr-muted','Level '+(Number(levelValue)||0)));
   row.append(img,info,make('b','gr-upgrade-level','Lv.'+(Number(levelValue)||0)));
   ui.upgradeList.append(row);
  }
  if(!ui.upgradeList.children.length)ui.upgradeList.append(make('small','gr-muted','No units to upgrade yet.'));
  const enemies=combat?.enemies||[],alive=enemies.filter(e=>Number(e.hp)>0),dead=enemies.filter(e=>Number(e.hp)<=0);
  ui.enemiesAlive.textContent='Alive '+alive.length;
  ui.enemiesDead.textContent=dead.length+' Dead';
  ui.enemyRows.replaceChildren();
  for(const enemy of [...alive,...dead].slice(0,12)){
   const row=make('div','gr-enemy-row'+(Number(enemy.hp)<=0?' dead':''));
   const img=make('img');img.src=portraitFor(enemy.type);img.alt='';
   const info=make('span','gr-enemy-info');
   const hpNow=Math.max(0,Number(enemy.hp)||0),hpMax=Math.max(1,Number(enemy.maxHp)||1);
   const name=displayUnitName(enemy.type);
   const bar=make('span','gr-enemy-hp'),fill=make('i');fill.style.width=Math.max(0,Math.min(100,hpNow/hpMax*100))+'%';bar.append(fill);
   info.append(make('strong','',name),bar);
   row.append(img,info,make('b','gr-enemy-value',Math.ceil(hpNow)+'/'+Math.ceil(hpMax)));
   ui.enemyRows.append(row);
  }
  if(!ui.enemyRows.children.length)ui.enemyRows.append(make('small','gr-muted','No enemies in this frame.'));
  if(ui.peerBoardPanel){
   ui.peerBoardPanel.hidden=replay.meta.mode!=='coop';
   if(replay.meta.mode==='coop')drawBoard(peerBoard,ui.peerBoardGrid,ui.peerBoardPocket);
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
  let board=f<.5?a.board:b.board,peerBoard=f<.5?a.peerBoard:b.peerBoard;
  for(let i=replay.events.length-1;i>=0;i--){const ev=replay.events[i],detail=ev.detail||{};if(Number(ev.t)>t)continue;if(detail.board){board=detail.board;break;}}
  for(let i=replay.events.length-1;i>=0;i--){const ev=replay.events[i],detail=ev.detail||{};if(Number(ev.t)>t)continue;if(detail.peerBoard){peerBoard=detail.peerBoard;break;}}
  drawBoard(board,replay.ui.boardGrid,replay.ui.boardPocket);
  if(replay.ui.peerBoardGrid&&replay.meta.mode==='coop')drawBoard(peerBoard,replay.ui.peerBoardGrid,replay.ui.peerBoardPocket);
  drawReplayHUD(f<.5?a:b,combat,board,peerBoard,t);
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
