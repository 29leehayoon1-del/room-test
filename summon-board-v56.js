import {PROMISES,RECRUITS,isPromise,isRecruit,promiseIcon,recruitIcon,pickPromise,recruitReward,promiseFrame,recruitFrame} from './promise-v56.js';
import {WATER,waterEligible,claimWater,SHOP,shopCost,wheelOdds,HYDRO_SHARD} from './water-v50.js';
import {TEMPEST,formIcon,formOf} from './tempest-v50.js';
import {KNIGHT} from './knight-v56.js';
import {SNIPER,sniperIcon} from './sniper-v45.js';
export const COLS=5, ROWS=3, MAX_RANK=10, MAX_LEVEL=6, DEPLOY_MS=15000;
export const RARITIES=Object.freeze([{id:'rare',label:'Rare',weight:60},{id:'epic',label:'Epic',weight:30},{id:'legendary',label:'Legendary',weight:10}]);
export const TEST_POOL=Object.freeze(RARITIES.map(r=>Object.freeze({id:'test-'+r.id,name:r.label+' seal',rarity:r.id,icon:'assets/currency-crystal.webp',test:true})));
export const UNIT_POOL=Object.freeze([KNIGHT,SNIPER]);
export const createRun=()=>({
  nextCopy:1,crystals:3,freeEpic:true,form:'assassin',cells:Array(COLS*ROWS).fill(null),levels:{},kills:new Set(),
  promisePath:0,inventory:Array(3).fill(null),recruitCells:[],recruitedWaves:[],rimuruActive:null,rimuruAlive:false,rimuruDeployed:false
});
export const rimuruCandidates=s=>s.cells.flatMap((c,i)=>c?.id==='knight'&&c.rank===3&&c.ascensionReady===true?[i]:[]);
export function claimRimuru(s,preferred=-1){
 const candidates=rimuruCandidates(s);if(!candidates.length||s.rimuruActive?.rank>=MAX_RANK)return false;
 const i=candidates.includes(preferred)?preferred:candidates[0];
 if(s.rimuruActive){s.rimuruActive.rank++;s.cells[i]=null;if(s.rimuruActive.rank===MAX_RANK)for(const c of s.cells)if(c?.ascensionReady)delete c.ascensionReady;return true;}
 s.rimuruActive={id:'tempest',rank:1,level:1};s.cells[i]=s.rimuruActive;s.form='assassin';s.rimuruAlive=false;s.rimuruDeployed=false;return true;
}
export function rollUnit(s,pool=UNIT_POOL,rng=Math.random){
 pool=pool.filter(u=>!u.ascensionOnly);if(s.promisePath>1)pool=[...pool.filter(u=>!isPromise(u.id)),PROMISES[s.promisePath-1]];
 const empty=s.cells.indexOf(null);if(empty<0)return {ok:false,reason:'Board is full. Merge matching pieces first.'};
 const free=s.freeEpic;if(!free&&s.crystals<1)return {ok:false,reason:'Not enough crystals.'};
 const groups=[{id:'common',weight:60},...RARITIES].filter(r=>pool.some(u=>u.rarity===r.id)&&(!free||r.id==='epic'));
 if(!groups.length)return {ok:false,reason:'No units available in this rarity yet.'};
 let rarity=groups.at(-1).id;const draw=rng();if(groups.length===2&&groups.some(r=>r.id==='epic')&&groups.some(r=>r.id==='legendary'))rarity=draw<.90?'epic':'legendary';else{let v=draw*groups.reduce((sum,r)=>sum+r.weight,0);for(const r of groups){v-=r.weight;if(v<0){rarity=r.id;break;}}}
 const available=pool.filter(u=>u.rarity===rarity);const unit=available[Math.min(available.length-1,Math.floor(rng()*available.length))];
 s.cells[empty]={id:unit.id,rank:1,...(unit.id==='sniper'?{copies:[s.nextCopy++]}:{})};if(free)s.freeEpic=false;else s.crystals--;return {ok:true,index:empty,unit,free};
}
export function moveOrMerge(s,from,to,rng=Math.random){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=s.cells.length||to>=s.cells.length||from===to||!s.cells[from])return {ok:false,reason:'Choose a piece and a different slot.'};
 const a=s.cells[from],b=s.cells[to];if(!b){s.cells[to]=a;s.cells[from]=null;return {ok:true,merged:false};}
 if(a.id==='promise1'||b.id==='promise1')return {ok:false,reason:'Promise 1 cannot merge.'};if(a.id!==b.id||a.rank!==b.rank)return {ok:false,reason:'Merge two identical units with the same + rank.'};
 if(b.rank>=MAX_RANK)return {ok:false,reason:'This piece is already +10.'};
 const rank=b.rank+1,ascended=b.id==='knight'&&rank===3&&(s.rimuruActive?.rank??0)<MAX_RANK&&rng()<.175;
 s.cells[to]={id:b.id,rank,...(ascended?{ascensionReady:true}:{}),...(b.id==='sniper'?{copies:[...a.copies,...b.copies]}:{})};s.cells[from]=null;
 return {ok:true,merged:true,rank,ascended};
}
export function upgrade(s,id,pool=UNIT_POOL){if(id==='tempest'||!pool.some(u=>u.id===id)||!s.cells.some(c=>c?.id===id))return {ok:false,reason:'Roll this unit first.'};const level=s.levels[id]||1;if(level>=MAX_LEVEL)return {ok:false,reason:'Level 6 reached.'};const cost=level;if(s.crystals<cost)return {ok:false,reason:'Not enough crystals.'};s.crystals-=cost;s.levels[id]=level+1;return {ok:true,level:level+1,cost};}
export function awardKill(s,wave,enemyId){if(!Number.isInteger(wave)||wave<1||enemyId==null)return false;const key=`${wave}:${enemyId}`;if(s.kills.has(key))return false;s.kills.add(key);s.crystals++;return true;}
export function deploymentAt(elapsed){return elapsed<0?{cycle:0,fraction:0,remaining:15}:{cycle:Math.floor(elapsed/DEPLOY_MS),fraction:(elapsed%DEPLOY_MS)/DEPLOY_MS,remaining:Math.ceil((DEPLOY_MS-elapsed%DEPLOY_MS)/1000)};}
export function deploymentPlan(s,pool=UNIT_POOL){
 return s.cells.flatMap((c,index)=>{if(!c)return [];if(isPromise(c.id)||isRecruit(c.id))return [{unitId:c.id,rank:c.rank,level:s.levels[c.id]||1,form:isRecruit(c.id)?String(c.token)+':'+(c.dragonCell??27):'assassin',cell:index}];if(c.id==='waterqueen')return [{unitId:'waterqueen',rank:1,level:1,form:'assassin',cell:index}];if(c.id==='tempest')return [{unitId:'tempest',rank:c.rank,level:1,form:formOf(s.form),cell:index}];const def=pool.find(u=>u.id===c.id&&!u.test);if(!def)return [];return [{unitId:c.id,rank:c.rank,level:s.levels[c.id]||1,form:'assassin',cell:index,...(c.id==='sniper'?{copies:c.copies}:{})}];});
}
export function chooseEnemyTarget(attacker,units,lockedId=null,hasAttacked=false){const eligible=units.filter(u=>u.hp>0&&(attacker.flying===true||u.flying!==true));if(hasAttacked){const locked=eligible.find(u=>u.id===lockedId);if(locked)return locked;}return eligible.sort((a,b)=>Math.hypot(a.x-attacker.x,a.y-attacker.y)-Math.hypot(b.x-attacker.x,b.y-attacker.y)||String(a.id).localeCompare(String(b.id)))[0]||null;}
export function createSummonBoard(root,{onDeploy=()=>{},pool=UNIT_POOL}={}){
 const realPool=pool.length?pool:TEST_POOL;
 const $=id=>root.querySelector('#'+id)||secret.querySelector('#'+id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 root.innerHTML=`<div class="sb-timer" aria-label="Next deployment"><div id="sbFill"></div><span id="sbTimer">15s</span></div><div class="sb-layout"><div class="sb-side"><div class="sb-wallet"><img src="assets/currency-crystal.webp" alt="Crystals"><b id="sbCrystals">3</b></div><button id="sbStats" class="sb-stats" type="button" aria-label="Combat statistics"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V12h4v8M10 20V4h4v16M16 20V8h4v12" fill="currentColor"/></svg><span>Stats</span></button><button id="sbWaterClaim" class="sb-water-claim" type="button" hidden aria-label="Summon SpiritSummoner"><img src="${WATER.icon}" alt=""><span>Summon now</span></button></div><div class="sb-grid" id="sbGrid" aria-label="Fifteen summoning slots"></div><button id="sbRoll" class="sb-roll" type="button"><span class="sb-reel" id="sbReel"><i></i><i></i><i></i></span><strong id="sbRollText">Epic</strong><small id="sbCost">FREE</small></button></div><div id="sbUpgrades" class="sb-upgrades" aria-label="Unit upgrades"></div><div id="sbNotice" class="sb-notice" role="status" aria-live="polite" hidden></div>`;
 const secret=document.createElement('div');secret.className='rimuru-overlay';secret.hidden=true;secret.innerHTML=`<button id="sbAscend" class="rimuru-pop" type="button" hidden><img src="${TEMPEST.icon}" alt="Rimuru"><span id="sbAscendLabel">Summon now</span><b id="sbAscendCost" class="secret-badge"></b></button><button id="sbRimuru" class="rimuru-active" type="button" hidden><img id="sbRimuruPortrait" src="${formIcon('assassin')}" alt="Rimuru"><b id="sbRimuruRank">+1</b></button><div id="sbForms" class="rimuru-forms" hidden><div class="rimuru-form-head"><strong>Rimuru</strong><button id="sbCloseForms" type="button" aria-label="Close">×</button></div><div class="rimuru-form-options"><button type="button" data-form="assassin"><img src="${formIcon('assassin')}" alt=""><span>Assassin</span></button><button type="button" data-form="ranged"><img src="${formIcon('ranged')}" alt=""><span>Ranged</span></button><button type="button" data-form="heal"><img src="${formIcon('heal')}" alt=""><span>Slime</span></button></div></div>`;document.getElementById('field').append(secret);
 let state=createRun(),wave=0,cycle=-1,selected=-1,rolling=false,rollTimer=0,active=false,ended=false,drag=null,swallowClick=0,lastTimer='',dropTimers=[],inPrep=true,formOpen=false,specialSequence=0,lastMatch=null;
 const waterPop=document.createElement('div');waterPop.className='secret-water-row';waterPop.innerHTML='<button class="rimuru-pop water-pop" type="button"><img src="'+WATER.icon+'" alt="SpiritSummoner"><span>Summon now</span><b class="secret-badge secret-badge-new">new</b></button>';waterPop.hidden=true;secret.insertBefore(waterPop,$('sbForms'));const shop=document.createElement('dialog');shop.className='combat-stats water-shop';document.body.append(shop);let waterData={shards:0,levels:{}},shopSignature='';
 const access=key=>document.documentElement.dataset[key]==='true';const tideweaverAllowed=()=>{if(access('spiritAccess'))return true;const identity=(document.getElementById('identity')?.textContent||'').trim();const swapped=document.getElementById('swapBanner')&&!document.getElementById('swapBanner').hidden;return identity==='Belde'&&!swapped;};
 function drawShop(){if(!shop.open)return;const signature=JSON.stringify(waterData);if(signature===shopSignature)return;shopSignature=signature;shop.replaceChildren();const head=el('div','stats-head');const title=el('h2','hydro-wallet','SpiritSummoner');const balance=el('span','hydro-price');const shard=el('img');shard.src=HYDRO_SHARD;shard.alt='Hydro Shards';balance.append(shard,el('b','',String(waterData.shards||0)));title.append(balance);head.append(title);const close=el('button','stats-close','×');close.onclick=()=>shop.close();head.append(close);shop.append(head);for(const [key,name,base,max] of SHOP){const l=waterData.levels?.[key]||0,cost=shopCost(key,l),b=el('button','water-shop-row');b.type='button';b.disabled=l>=max||waterData.shards<cost||ended;const detail=key==='chance'?wheelOdds(l).join(' / ')+'%':key==='shield'?(1+l)+' total hit shields':key==='spa'?'+'+l*10+'% speed':key==='summon'?'+'+l*20+'%': '+'+l*15+'%';const price=el('b','hydro-price');if(l>=max)price.textContent='MAX';else{const shard=el('img');shard.src=HYDRO_SHARD;shard.alt='Hydro Shards';price.append(shard,document.createTextNode(String(cost)));}b.append(el('span','',name+' · '+detail),price);b.onclick=()=>{if(lastMatch)onDeploy({wave,cycle:'r'+specialSequence++,owner:lastMatch.self,units:[{unitId:'waterbuy',rank:1,level:1,cell:0,form:key}]});};shop.append(b);}}
 function openShop(){shopSignature='';if(!shop.open)shop.showModal();drawShop();}
 function summonWater(){if(!active||ended||rolling)return;if(!tideweaverAllowed()){notice('SpiritSummoner is exclusive to the admin Belde account.');draw();return;}if(!claimWater(state)){draw();return;}selected=-1;draw();if(!inPrep&&lastMatch)onDeploy({wave,cycle:'r'+specialSequence++,owner:lastMatch.self,units:deploymentPlan(state).filter(u=>u.unitId==='waterqueen')});}
 waterPop.querySelector('button').onclick=summonWater;waterPop.querySelector('button').setAttribute('aria-label','Summon SpiritSummoner');$('sbWaterClaim').onclick=summonWater;
 const grid=$('sbGrid'),slots=[];let noticeTimer;const notice=t=>{clearTimeout(noticeTimer);const n=$('sbNotice');n.textContent=t;n.hidden=!t;if(t)noticeTimer=setTimeout(()=>{n.hidden=true;n.textContent='';},2200);};
 const find=id=>isPromise(id)?PROMISES.find(p=>p.id===id):isRecruit(id)?{id,name:RECRUITS[id.slice(8)].name,rarity:RECRUITS[id.slice(8)].boss?'captured-boss':'captured',icon:recruitIcon(id.slice(8))}:id==='waterqueen'?WATER:realPool.find(u=>u.id===id)|| (id==='tempest'?TEMPEST:null);
 const createIcon=(u,cell)=>{const icon=el('span','sb-piece-icon'+(isPromise(u.id)?' promise-icon '+u.id:'')+(isRecruit(u.id)?' recruit-icon':'')+(u.id==='sniper'?' sniper-icon':''));const im=el('img');im.src=u.id==='sniper'?sniperIcon(cell):u.id==='tempest'?formIcon(state.form):u.icon;im.alt='';im.draggable=false;icon.append(im);return icon;};
 for(let i=0;i<COLS*ROWS;i++){const slot=el('button','sb-slot');slot.type='button';slot.dataset.index=i;slot.addEventListener('click',()=>{if(Date.now()<swallowClick||!active||ended||rolling)return;if(selected>=0&&selected!==i){performMove(selected,i);return;}if(state.cells[i]?.id==='promise1'){selected=i;draw();openRecruitBoard();return;}if(state.cells[i]?.id==='recruit-summoner'&&inPrep){placement=state.cells[i];notice('Tap your half of the arena to place the dragon.');return;}if(state.cells[i]?.id==='waterqueen'&&selected!==i){selected=i;draw();openShop();return;}if(state.cells[i]?.id==='tempest'&&inPrep){selected=i;formOpen=true;draw();return;}selected=state.cells[i]&&selected!==i?i:-1;draw();});slot.addEventListener('pointerdown',e=>{if(!active||ended||rolling||!state.cells[i]||e.button!==0)return;drag={from:i,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};});slots.push(slot);grid.append(slot);}
 function cancelDrag(){if(drag?.ghost)drag.ghost.remove();drag=null;for(const slot of slots)slot.classList.remove('drag-over','dragging');}
 function pointerMove(e){if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){drag.moved=true;const a=slots[drag.from];drag.ghost=a.cloneNode(true);drag.ghost.classList.add('sb-drag-ghost');drag.ghost.style.width=a.offsetWidth+'px';drag.ghost.style.height=a.offsetHeight+'px';document.body.append(drag.ghost);a.classList.add('dragging');}if(!drag.moved)return;e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sb-slot');for(const slot of slots)slot.classList.toggle('drag-over',target===slot);}
 function pointerEnd(e){if(!drag||drag.id!==e.pointerId)return;const from=drag.from,moved=drag.moved,target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sb-slot');cancelDrag();if(moved){swallowClick=Date.now()+350;if(target&&grid.contains(target))performMove(from,Number(target.dataset.index));}}
 document.addEventListener('pointermove',pointerMove,{passive:false});document.addEventListener('pointerup',pointerEnd);document.addEventListener('pointercancel',cancelDrag);
 function performMove(from,to){const result=moveOrMerge(state,from,to);selected=-1;draw();if(result.ok){if(result.merged){slots[to].animate([{scale:.85},{scale:1.13},{scale:1}],{duration:320,easing:'ease-out'});}notice('');}else notice(result.reason);}
 const choice=document.createElement('dialog');choice.className='combat-stats promise-choice';document.body.append(choice);const bag=el('button','sb-stats','Recruits');bag.hidden=true;root.querySelector('.sb-side').append(bag);const inv=document.createElement('dialog');inv.className='combat-stats promise-choice promise-recruit-dialog';document.body.append(inv);let placement=null,recruitSelected=-1;const field=document.getElementById('field');
 function recruitCount(){return (state.inventory||[]).filter(Boolean).length;}
 function recruitMoveOrMerge(from,to){const cells=state.inventory||[];if(from===to||from<0||to<0||from>=cells.length||to>=cells.length||!cells[from])return {ok:false,reason:'Choose a recruit and a different pocket slot.'};const a=cells[from],b=cells[to];if(!b){cells[to]=a;cells[from]=null;return {ok:true,merged:false};}if(a.id!==b.id||a.rank!==b.rank)return {ok:false,reason:'Merge two identical recruits with the same + rank.'};if((b.rank||1)>=MAX_RANK)return {ok:false,reason:'This recruit is already +10.'};cells[to]={...b,rank:(b.rank||1)+1};cells[from]=null;return {ok:true,merged:true};}
 function moveRecruitToBoard(idx){const r=state.inventory?.[idx];if(!r)return false;const i=state.cells.indexOf(null);if(i<0){notice('Free a main board slot first.');return false;}state.cells[i]=r;state.inventory[idx]=null;recruitSelected=-1;if(r.id==='recruit-summoner'){placement=r;notice('Tap your half of the arena to place the dragon.');}draw();return true;}
 function benchRecruitFromBoard(idx){const r=state.cells[idx];if(!r||!isRecruit(r.id))return false;const cells=state.inventory||[];const i=cells.findIndex(v=>v==null);if(i<0){notice('Promise 1 pocket is full.');return false;}cells[i]=r;state.cells[idx]=null;draw();return true;}
 document.addEventListener('special-access-change',()=>{if(choice.open&&!state.promisePath)choosePath();});function choosePath(){choice.replaceChildren(el('h2','','Promise'));for(const [i,p] of PROMISES.entries()){const b=el('button','promise-option '+p.id);const im=el('img');im.src=p.icon;const text=el('span','',p.name);const locked=i===0&&!access('promiseAccess');b.disabled=locked;b.append(im,text,el('small','',locked?'⛓ Locked':['Steal? Maybe some Luck involved.','Resilience · short-range air attack','Shared strength · heavy sword'][i]));b.onclick=()=>{if(pickPromise(state,i+1,access('promiseAccess'))){choice.close();draw();}};choice.append(b);}choice.oncancel=e=>e.preventDefault();if(!choice.open)choice.showModal();}
 function openRecruitBoard(){
 if(state.promisePath!==1)return;
 inv.replaceChildren(el('h2','','Promise 1 Pocket'));
 const close=el('button','ghost','Close');
 close.onclick=()=>inv.close();
 inv.append(close);
 const help=el('p','');
 help.textContent='Promise 1 can store up to 3 captured enemies in her pocket. If the pocket is full, the next recruit goes straight onto the main board. Captured enemies always keep their original base stats from the recruit list, and you can still merge matching recruits together. Click one recruit, then another matching recruit to merge. Click Move to board to send the selected recruit to the main board.';
 inv.append(help);
 const recruitGrid=el('div','promise-recruit-grid promise-pocket-grid');
 for(let i=0;i<3;i++){
  const r=(state.inventory||[])[i],d=r&&find(r.id),b=el('button','sb-slot'+(d?' '+d.rarity:'')+(i===recruitSelected?' selected':''));
  b.type='button';
  b.dataset.index=i;
  if(r&&d){
   b.append(createIcon(d),el('b','sb-rank','+'+(r.rank||1)));
   b.title=`${d.name} · Base HP ${r.base?.hp??RECRUITS[r.id.slice(8)]?.hp??0} · Base DMG ${r.base?.damage??RECRUITS[r.id.slice(8)]?.damage??0}`;
  }else b.append(el('span','sb-empty-mark','·'));
  b.onclick=()=>{
   if(recruitSelected>=0&&recruitSelected!==i&&(state.inventory||[])[recruitSelected]){
    const result=recruitMoveOrMerge(recruitSelected,i);
    if(!result.ok)notice(result.reason); else notice('');
    if(result.merged)b.animate([{scale:.85},{scale:1.13},{scale:1}],{duration:320,easing:'ease-out'});
    recruitSelected=-1;openRecruitBoard();draw();return;
   }
   recruitSelected=r&&recruitSelected!==i?i:-1;openRecruitBoard();
  };
  recruitGrid.append(b);
 }
 inv.append(recruitGrid);
 const pocketInfo=el('p','');
 pocketInfo.textContent=`Pocket ${recruitCount()}/3`;
 inv.append(pocketInfo);
 const actionRow=el('div','promise-recruit-actions');
 if(recruitSelected>=0&&(state.inventory||[])[recruitSelected]){
  const move=el('button','','Move to board');
  move.onclick=()=>{if(moveRecruitToBoard(recruitSelected)){inv.close();}};
  actionRow.append(move);
  const r=(state.inventory||[])[recruitSelected];
  if(r.id==='recruit-summoner')actionRow.append(el('small','','Dragonkeeper will let you place the dragon after moving it to the main board.'));
 }
 inv.append(actionRow);
 const benchWrap=el('div','promise-bench-list');
 for(const [i,r] of state.cells.entries()){
  if(!r||!isRecruit(r.id))continue;
  const d=find(r.id),b=el('button','promise-option '+d.rarity),im=el('img');
  im.src=d.icon;
  b.append(im,el('span','',`Pocket ${d.name}`),el('small','',`Move main-board slot ${i+1} back into the pocket`));
  b.onclick=()=>{benchRecruitFromBoard(i);openRecruitBoard();};
  benchWrap.append(b);
 }
 if(benchWrap.children.length){inv.append(el('h3','','Main board recruits'));inv.append(benchWrap);}
 if(!inv.open)inv.showModal();
}
 bag.onclick=openRecruitBoard;field.addEventListener('click',e=>{if(!placement)return;const r=field.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;if(x<25||x>75||y<59||y>85)return;placement.dragonCell=Math.min(7,Math.max(0,Math.round((x-28)/6)))+8*Math.min(4,Math.max(0,Math.round((y-60)/5)));placement=null;notice('');draw();},true);
function captureWave(n,entries,formation){
 const reward=recruitReward(state,n,entries);
 if(!reward)return;
 const scene=el('div','promise-recruit-scene');
 field.append(scene);
 const cards=[];
 entries.forEach(([type],i)=>{
  const wrap=el('div','promise-preview-card');
  wrap.style.left=formation.spawn[i]+'%';
  wrap.style.top=(formation.spawnY?.[i]??31)+'%';
  const im=el('img','promise-preview-enemy');
  const recruitType=['dragon','summoner'].includes(type)?'summoner':type;
  wrap.append(im);
  const label=el('span','promise-preview-label'+(RECRUITS[recruitType]?.boss?' boss':''),RECRUITS[recruitType]?.name||type);
  wrap.append(label);
  scene.append(wrap);
  cards.push({wrap,im,type:recruitType,x:formation.spawn[i],y:(formation.spawnY?.[i]??31)});
 });
 const girl=el('img','promise-preview-girl');
 const pointer=el('div','promise-preview-pointer');
 pointer.textContent='✦';
 scene.append(girl,pointer);
 const route=entries.map((_,i)=>i).filter(i=>i!==reward.i).concat(reward.i);
 const start=performance.now();
 function lerp(a,b,t){return a+(b-a)*t;}
 function step(now){
  if(!scene.isConnected)return;
  const sec=now/1000;
  const p=Math.min(1,(now-start)/4700);
  cards.forEach((c,idx)=>{
   c.im.src=recruitFrame({unitId:'recruit-'+c.type,pose:'idle',attackUntil:0},sec);
   c.wrap.classList.toggle('recruited',p>.87&&idx===reward.i);
  });
  const segCount=Math.max(1,route.length);
  const scaled=Math.min(segCount-.001,p*segCount);
  const seg=Math.min(segCount-1,Math.floor(scaled));
  const local=Math.min(1,Math.max(0,scaled-seg));
  const curr=cards[route[seg]];
  const prev=seg>0?cards[route[seg-1]]:null;
  const startX=prev?prev.x-6.8:50,startY=prev?prev.y+8:80.5;
  const endX=curr.x-6.8,endY=curr.y+8;
  girl.style.left=lerp(startX,endX,local)+'%';
  girl.style.top=lerp(startY,endY,local)+'%';
  const inspect=p>.87&&route[seg]===reward.i;
  girl.src=promiseFrame({unitId:'promise1',pose:inspect?'attack':'walk',attackUntil:sec+.55},sec);
  girl.style.transform='translate(-50%,-82%)';
  pointer.style.left=(cards[reward.i].x+0.1)+'%';
  pointer.style.top=(cards[reward.i].y-1.3)+'%';
  pointer.style.opacity=inspect?'1':'0';
  if(p<1)requestAnimationFrame(step);
  else setTimeout(()=>scene.remove(),850);
 }
 requestAnimationFrame(step);
 draw();
}
 function draw(){bag.hidden=state.promisePath!==1;bag.textContent='Pocket '+recruitCount()+'/3';
  const waterAllowed=tideweaverAllowed();const waterReady=active&&!ended&&!rolling&&waterAllowed&&waterEligible(state);waterPop.hidden=!waterReady;$('sbWaterClaim').hidden=true;shopSignature='';drawShop();
  const forms=$('sbForms'),candidates=rimuruCandidates(state),rimuruReady=active&&!ended&&candidates.length>0&&(state.rimuruActive?.rank??0)<MAX_RANK;secret.hidden=!active||ended||(!rimuruReady&&!waterReady&&!formOpen);forms.hidden=!formOpen||!state.rimuruActive||!inPrep||ended;for(const b of forms.querySelectorAll('[data-form]')){b.classList.toggle('chosen',b.dataset.form===state.form);b.disabled=!inPrep||ended;}
  $('sbRimuru').hidden=true;$('sbRimuru').disabled=!inPrep||ended;$('sbRimuruPortrait').src=formIcon(state.form);$('sbRimuruRank').textContent='+'+(state.rimuruActive?.rank||1);

  $('sbCrystals').textContent=state.crystals;
  slots.forEach((slot,i)=>{const c=state.cells[i],u=c&&find(c.id);slot.replaceChildren();slot.removeAttribute('title');slot.className='sb-slot'+(u?' '+u.rarity:'')+(c?.id&&/^promise[123]$/.test(c.id)?' promise-slot '+c.id:'')+(i===selected?' selected':'')+(c?.ascensionReady?' ascension-ready '+(state.rimuruActive?'ascension-upgrade':'ascension-new'):'');slot.setAttribute('aria-label',u?`${u.name}, rank +${c.rank}, slot ${i+1}`:`Empty slot ${i+1}`);if(u){slot.append(createIcon(u,i),el('b','sb-rank',isRecruit(c.id)?(u.rarity==='captured-boss'?'BOSS':'WAVE'):'+'+c.rank));if(c.ascensionReady){slot.title=state.rimuruActive?'Eligible to upgrade Rimuru':'Eligible to summon Rimuru';}else slot.removeAttribute('title');}else slot.append(el('span','sb-empty-mark','·'));});
  $('sbRollText').textContent=rolling?'Rolling…':state.freeEpic?'Epic':'Summon';$('sbCost').textContent=state.freeEpic?'FREE':'1';$('sbRoll').disabled=!active||ended||rolling||!state.cells.includes(null)||(!state.freeEpic&&state.crystals<1);
  const canSummonRimuru=rimuruReady;
  $('sbAscend').hidden=!canSummonRimuru;$('sbAscend').disabled=!canSummonRimuru||rolling;$('sbAscendLabel').textContent=state.rimuruActive?'Upgrade Rimuru':'Summon now';const ascendBadge=$('sbAscendCost');const upgradeCount=Math.max(1,candidates.length);ascendBadge.textContent=state.rimuruActive?'+'+upgradeCount:'new';ascendBadge.className='secret-badge '+(state.rimuruActive?'secret-badge-rank':'secret-badge-new');$('sbAscend').setAttribute('aria-label',state.rimuruActive?`Upgrade Rimuru +${upgradeCount}`:'Summon Rimuru');$('sbAscend').querySelector('img').src=formIcon(state.rimuruActive?state.form:'assassin');
  const upgrades=$('sbUpgrades');upgrades.replaceChildren();const upgradesPool=[...realPool,...(state.promisePath>1?[PROMISES[state.promisePath-1]]:[])];for(const u of upgradesPool){const level=state.levels[u.id]||1,owned=state.cells.some(c=>c?.id===u.id);const b=el('button','sb-upgrade '+u.rarity);b.type='button';b.disabled=!active||ended||rolling||!owned||level===MAX_LEVEL||state.crystals<level;b.append(createIcon(u));const txt=el('span');txt.append(el('small','',`Lv.${level}`));const cost=el('span','sb-upgrade-cost');if(level===MAX_LEVEL)cost.textContent='MAX';else{const im=el('img');im.src='assets/currency-crystal.webp';im.alt='Crystals';cost.append(im,el('b','',String(level)));}b.append(txt,cost);b.onclick=()=>{const r=upgrade(state,u.id,upgradesPool);notice(r.ok?'':r.reason);draw();};upgrades.append(b);}for(let i=upgradesPool.length;i<5;i++){const empty=el('div','sb-upgrade sb-upgrade-empty');empty.setAttribute('aria-label','Empty upgrade slot');upgrades.append(empty);}}
  $('sbRoll').onclick=()=>{if(!active||ended||rolling)return;const r=rollUnit(state,realPool);if(!r.ok){notice(r.reason);return;}rolling=true;waterPop.hidden=true;$('sbWaterClaim').hidden=true;selected=-1;$('sbRoll').classList.add('rolling');$('sbReel').className='sb-reel';$('sbRollText').textContent='Rolling…';$('sbRoll').disabled=true;notice('');rollTimer=setTimeout(()=>{rolling=false;$('sbRoll').classList.remove('rolling');$('sbReel').className='sb-reel '+r.unit.rarity;draw();notice('');slots[r.index].animate([{opacity:.35,scale:.82},{opacity:1,scale:1.1},{opacity:1,scale:1}],{duration:350,easing:'ease-out'});},750);};
  $('sbAscend').onclick=()=>{if(!active||ended||rolling)return;const upgrading=!!state.rimuruActive;if(!claimRimuru(state,selected))return;selected=-1;formOpen=!upgrading&&inPrep;draw();if(!inPrep&&lastMatch){if(upgrading&&state.rimuruAlive){onDeploy({wave,cycle:'r'+specialSequence++,owner:lastMatch.self,units:[{unitId:'tempest',rank:state.rimuruActive.rank,level:1,form:formOf(state.form),cell:state.cells.indexOf(state.rimuruActive),upgradeOnly:true}]});}else if(!upgrading)deploySecret(lastMatch);}};
  $('sbRimuru').onclick=()=>{if(inPrep&&state.rimuruActive&&!ended){formOpen=!formOpen;draw();}};
  $('sbCloseForms').onclick=()=>{formOpen=false;draw();};
  $('sbForms').addEventListener('click',e=>{const f=e.target.closest('[data-form]');if(f&&inPrep&&!ended&&state.rimuruActive){state.form=formOf(f.dataset.form);formOpen=false;draw();}});
 function deploySecret(match){if(!state.rimuruActive||state.rimuruAlive)return;state.rimuruDeployed=true;onDeploy({wave,cycle:'r'+specialSequence++,owner:match.self,units:[{unitId:'tempest',rank:state.rimuruActive.rank,level:1,form:formOf(state.form),cell:state.cells.indexOf(state.rimuruActive)}]});}
 function begin(match){clearTimeout(rollTimer);dropTimers.forEach(clearTimeout);dropTimers=[];cancelDrag();state=createRun();waterData={shards:0,levels:{}};if(shop.open)shop.close();formOpen=false;specialSequence=0;lastMatch=match;active=true;ended=false;wave=0;cycle=-1;inPrep=true;selected=-1;rolling=false;lastTimer='';root.hidden=false;$('sbRoll').classList.remove('rolling');$('sbReel').className='sb-reel';notice('');draw();choosePath();}
 function reset(){if(choice.open)choice.close();if(inv.open)inv.close();placement=null;field.querySelectorAll('.promise-recruit-scene').forEach(n=>n.remove());clearTimeout(noticeTimer);notice('');clearTimeout(rollTimer);dropTimers.forEach(clearTimeout);dropTimers=[];cancelDrag();active=false;secret.hidden=true;waterPop.hidden=true;$('sbWaterClaim').hidden=true;if(shop.open)shop.close();root.hidden=true;}
 function tick(s,match){if(!active||!state.promisePath)return;lastMatch=match;if(s.hp<=0){if(!ended){ended=true;draw();}return;}const t=deploymentAt(s.elapsed);if(wave!==s.number){wave=s.number;cycle=-1;lastTimer='';state.rimuruAlive=false;state.rimuruDeployed=false;formOpen=false;draw();}if(inPrep!==s.prep){inPrep=s.prep;if(!inPrep)formOpen=false;draw();}if(!s.prep&&t.cycle>cycle){if(state.freeEpic){rollUnit(state,realPool);draw();}cycle=t.cycle;const plan=deploymentPlan(state,pool);onDeploy({wave,cycle,owner:match.self,units:plan});root.classList.remove('sb-pulse');void root.offsetWidth;root.classList.add('sb-pulse');}const msg=s.prep?'15s':`${t.remaining}s`;if(msg!==lastTimer){$('sbTimer').textContent=msg;lastTimer=msg;}$('sbFill').style.transform=`scaleX(${t.fraction})`;}
 function setAscendedAlive(alive){
  if(!active)return;
  if(alive){state.rimuruAlive=true;}
  else if(state.rimuruAlive&&state.rimuruDeployed&&state.rimuruActive){state.rimuruAlive=false;state.rimuruDeployed=false;draw();}
 }
 function enemyKilled(wave,enemyId,position){if(!active||!awardKill(state,wave,enemyId))return false;draw();if(position){const field=document.getElementById('field');if(field){const drop=el('img','sb-drop');drop.src='assets/currency-crystal.webp';drop.alt='';drop.style.left=position.x+'%';drop.style.top=position.y+'%';field.append(drop);dropTimers.push(setTimeout(()=>drop.remove(),800));}}return true;}
 return {begin,reset,tick,captureWave,enemyKilled,getState:()=>state,setAscendedAlive,updateWater(data){waterData=data||{shards:0,levels:{}};drawShop();},openWaterShop:openShop};
}
