import {TEMPEST,formIcon,formOf} from './tempest.js?v=20fix';
import {KNIGHT} from './knight.js?v=19';
export const COLS=5, ROWS=3, MAX_RANK=10, MAX_LEVEL=6, DEPLOY_MS=15000;
export const RARITIES=Object.freeze([{id:'rare',label:'Rare',weight:60},{id:'epic',label:'Epic',weight:30},{id:'legendary',label:'Legendary',weight:10}]);
export const TEST_POOL=Object.freeze(RARITIES.map(r=>Object.freeze({id:'test-'+r.id,name:r.label+' seal',rarity:r.id,icon:'assets/currency-crystal.webp',test:true})));
export const UNIT_POOL=Object.freeze([KNIGHT]);
export const createRun=()=>({
  crystals:3,freeEpic:true,form:'assassin',cells:Array(COLS*ROWS).fill(null),levels:{},kills:new Set(),
  rimuruReserve:[],rimuruActive:null,rimuruAlive:false,rimuruDeployed:false
});
function normalizeRanks(arr){
  const counts=new Map();
  for(const r of arr){const rank=Math.max(1,Math.min(MAX_RANK,Number(r)||1));counts.set(rank,(counts.get(rank)||0)+1);}
  for(let rank=1;rank<MAX_RANK;rank++){
    let count=counts.get(rank)||0;
    const pairs=Math.floor(count/2);
    count%=2;
    counts.set(rank,count);
    if(pairs)counts.set(rank+1,(counts.get(rank+1)||0)+pairs);
  }
  const out=[];
  for(let rank=MAX_RANK;rank>=1;rank--)for(let i=0;i<(counts.get(rank)||0);i++)out.push(rank);
  return out;
}
function addReserveRimuru(s,rank=1){s.rimuruReserve=normalizeRanks([...s.rimuruReserve,rank]);return s.rimuruReserve;}
function takeHighestReserve(s){if(!s.rimuruReserve.length)return null;const rank=s.rimuruReserve.shift();return {rank,level:1,form:formOf(s.form)};}
export function rollUnit(s,pool=UNIT_POOL,rng=Math.random){
 pool=pool.filter(u=>!u.ascensionOnly);
 const empty=s.cells.indexOf(null);if(empty<0)return {ok:false,reason:'Board is full. Merge matching pieces first.'};
 const free=s.freeEpic;if(!free&&s.crystals<1)return {ok:false,reason:'Not enough crystals.'};
 const groups=RARITIES.filter(r=>pool.some(u=>u.rarity===r.id)&&(!free||r.id==='epic'));
 if(!groups.length)return {ok:false,reason:'No units available in this rarity yet.'};
 let v=rng()*groups.reduce((sum,r)=>sum+r.weight,0);let rarity=groups.at(-1).id;for(const r of groups){v-=r.weight;if(v<0){rarity=r.id;break;}}
 const available=pool.filter(u=>u.rarity===rarity);const unit=available[Math.min(available.length-1,Math.floor(rng()*available.length))];
 s.cells[empty]={id:unit.id,rank:1};if(free)s.freeEpic=false;else s.crystals--;return {ok:true,index:empty,unit,free};
}
export function moveOrMerge(s,from,to,rng=Math.random){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=s.cells.length||to>=s.cells.length||from===to||!s.cells[from])return {ok:false,reason:'Choose a piece and a different slot.'};
 const a=s.cells[from],b=s.cells[to];if(!b){s.cells[to]=a;s.cells[from]=null;return {ok:true,merged:false};}
 if(a.id!==b.id||a.rank!==b.rank)return {ok:false,reason:'Merge two identical units with the same + rank.'};
 if(b.rank>=MAX_RANK)return {ok:false,reason:'This piece is already +10.'};
 const rank=b.rank+1,ascended=b.id==='knight'&&rank===3&&rng()<.1;
 s.cells[to]={id:b.id,rank};s.cells[from]=null;
 if(ascended)addReserveRimuru(s,1);
 return {ok:true,merged:true,rank,ascended};
}
export function upgrade(s,id,pool=UNIT_POOL){if(!pool.some(u=>u.id===id)||!s.cells.some(c=>c?.id===id))return {ok:false,reason:'Roll this unit first.'};const level=s.levels[id]||1;if(level>=MAX_LEVEL)return {ok:false,reason:'Level 6 reached.'};const cost=level;if(s.crystals<cost)return {ok:false,reason:'Not enough crystals.'};s.crystals-=cost;s.levels[id]=level+1;return {ok:true,level:level+1,cost};}
export function awardKill(s,wave,enemyId){if(!Number.isInteger(wave)||wave<1||enemyId==null)return false;const key=`${wave}:${enemyId}`;if(s.kills.has(key))return false;s.kills.add(key);s.crystals++;return true;}
export function deploymentAt(elapsed){return elapsed<0?{cycle:0,fraction:0,remaining:15}:{cycle:Math.floor(elapsed/DEPLOY_MS),fraction:(elapsed%DEPLOY_MS)/DEPLOY_MS,remaining:Math.ceil((DEPLOY_MS-elapsed%DEPLOY_MS)/1000)};}
export function deploymentPlan(s,pool=UNIT_POOL){
 const units=s.cells.flatMap((c,index)=>{const def=c&&pool.find(u=>u.id===c.id&&!u.test);if(!def)return [];return [{unitId:c.id,rank:c.rank,level:s.levels[c.id]||1,form:'assassin',cell:index,x:30+(index%COLS)*10,y:86+Math.floor(index/COLS)*2,delay:Math.floor(index/COLS)*260}];});
 if(s.rimuruActive&&!s.rimuruAlive&&!s.rimuruDeployed){units.push({unitId:'tempest',rank:s.rimuruActive.rank,level:1,form:formOf(s.form),cell:-1,special:true,x:50,y:88,delay:120});s.rimuruDeployed=true;}
 return units;
}
export function chooseEnemyTarget(attacker,units,lockedId=null,hasAttacked=false){const eligible=units.filter(u=>u.hp>0&&(attacker.flying===true||u.flying!==true));if(hasAttacked){const locked=eligible.find(u=>u.id===lockedId);if(locked)return locked;}return eligible.sort((a,b)=>Math.hypot(a.x-attacker.x,a.y-attacker.y)-Math.hypot(b.x-attacker.x,b.y-attacker.y)||String(a.id).localeCompare(String(b.id)))[0]||null;}
export function createSummonBoard(root,{onDeploy=()=>{},pool=UNIT_POOL}={}){
 const realPool=pool.length?pool:TEST_POOL;
 const $=id=>root.querySelector('#'+id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 root.innerHTML=`<div class="sb-timer" aria-label="Next deployment"><div id="sbFill"></div><span id="sbTimer">15s</span></div><div class="sb-layout"><div class="sb-wallet"><img src="assets/currency-crystal.webp" alt="Crystals"><b id="sbCrystals">3</b></div><div class="sb-grid" id="sbGrid" aria-label="Fifteen summoning slots"></div><button id="sbRoll" class="sb-roll" type="button"><span class="sb-reel" id="sbReel"><i></i><i></i><i></i></span><strong id="sbRollText">Epic</strong><small id="sbCost">FREE</small></button><button id="sbAscend" class="sb-roll sb-ascend" type="button"><span class="sb-rimuru-badge"><img src="assets/units/tempest-assassin-portrait.webp" alt=""><img src="assets/units/tempest-ranged-portrait.webp" alt=""><img src="assets/units/tempest-heal-portrait.webp" alt=""></span><strong id="sbAscendText">Rimuru</strong><small id="sbAscendCost">LOCKED</small></button></div><div id="sbForms" class="sb-forms" hidden><button type="button" data-form="assassin">Rimuru (Assassin)</button><button type="button" data-form="ranged">Rimuru (Ranged)</button><button type="button" data-form="heal">Rimuru (Slime)</button></div><div id="sbUpgrades" class="sb-upgrades" aria-label="Unit upgrades"></div><div id="sbNotice" class="sb-notice" role="status" aria-live="polite" hidden></div>`;
 let state=createRun(),wave=0,cycle=-1,selected=-1,rolling=false,rollTimer=0,active=false,ended=false,drag=null,swallowClick=0,lastTimer='',dropTimers=[],inPrep=true;
 const grid=$('sbGrid'),slots=[];let noticeTimer;const notice=t=>{clearTimeout(noticeTimer);const n=$('sbNotice');n.textContent=t;n.hidden=!t;if(t)noticeTimer=setTimeout(()=>{n.hidden=true;n.textContent='';},2200);};
 const find=id=>realPool.find(u=>u.id===id)|| (id==='tempest'?TEMPEST:null);
 const createIcon=(u)=>{const icon=el('span','sb-piece-icon');const im=el('img');im.src=u.id==='tempest'?formIcon(state.form):u.icon;im.alt='';im.draggable=false;icon.append(im);return icon;};
 for(let i=0;i<COLS*ROWS;i++){const slot=el('button','sb-slot');slot.type='button';slot.dataset.index=i;slot.addEventListener('click',()=>{if(Date.now()<swallowClick||!active||ended||rolling)return;if(selected>=0&&selected!==i){performMove(selected,i);return;}selected=state.cells[i]&&selected!==i?i:-1;draw();});slot.addEventListener('pointerdown',e=>{if(!active||ended||rolling||!state.cells[i]||e.button!==0)return;drag={from:i,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};});slots.push(slot);grid.append(slot);}
 function cancelDrag(){if(drag?.ghost)drag.ghost.remove();drag=null;for(const slot of slots)slot.classList.remove('drag-over','dragging');}
 function pointerMove(e){if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){drag.moved=true;const a=slots[drag.from];drag.ghost=a.cloneNode(true);drag.ghost.classList.add('sb-drag-ghost');drag.ghost.style.width=a.offsetWidth+'px';drag.ghost.style.height=a.offsetHeight+'px';document.body.append(drag.ghost);a.classList.add('dragging');}if(!drag.moved)return;e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sb-slot');for(const slot of slots)slot.classList.toggle('drag-over',target===slot);}
 function pointerEnd(e){if(!drag||drag.id!==e.pointerId)return;const from=drag.from,moved=drag.moved,target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sb-slot');cancelDrag();if(moved){swallowClick=Date.now()+350;if(target&&grid.contains(target))performMove(from,Number(target.dataset.index));}}
 document.addEventListener('pointermove',pointerMove,{passive:false});document.addEventListener('pointerup',pointerEnd);document.addEventListener('pointercancel',cancelDrag);
 function performMove(from,to){const result=moveOrMerge(state,from,to);selected=-1;draw();if(result.ok){if(result.merged){slots[to].animate([{scale:.85},{scale:1.13},{scale:1}],{duration:320,easing:'ease-out'});notice(result.ascended?'Rimuru awakened!':'');}else notice('');}else notice(result.reason);}
 function draw(){
  const hasRimuru=Boolean(state.rimuruReserve.length||state.rimuruActive);
  const forms=$('sbForms');forms.hidden=!hasRimuru;for(const b of forms.querySelectorAll('button')){b.classList.toggle('chosen',b.dataset.form===state.form);b.disabled=!inPrep||ended;}
  $('sbCrystals').textContent=state.crystals;
  slots.forEach((slot,i)=>{const c=state.cells[i],u=c&&find(c.id);slot.replaceChildren();slot.className='sb-slot'+(u?' '+u.rarity:'')+(i===selected?' selected':'');slot.setAttribute('aria-label',u?`${u.name}, rank +${c.rank}, slot ${i+1}`:`Empty slot ${i+1}`);if(u){slot.append(createIcon(u),el('b','sb-rank','+'+c.rank));}else slot.append(el('span','sb-empty-mark','·'));});
  $('sbRollText').textContent=rolling?'Rolling…':state.freeEpic?'Epic':'Summon';$('sbCost').textContent=state.freeEpic?'FREE':'1';$('sbRoll').disabled=!active||ended||rolling||!state.cells.includes(null)||(!state.freeEpic&&state.crystals<1);
  const canSummonRimuru = active && inPrep && !ended && !rolling && !state.rimuruActive && state.rimuruReserve.length>0;
  $('sbAscend').disabled=!canSummonRimuru;
  $('sbAscendText').textContent=state.rimuruActive?`Rimuru +${state.rimuruActive.rank}`:(state.rimuruReserve[0]?`Rimuru +${state.rimuruReserve[0]}`:'Rimuru');
  $('sbAscendCost').textContent=state.rimuruActive?`${formOf(state.form)} · ready`:(state.rimuruReserve.length?`Summon now · ${state.rimuruReserve.length}`:'LOCKED');
  const upgrades=$('sbUpgrades');upgrades.replaceChildren();for(const u of realPool){const level=state.levels[u.id]||1,owned=state.cells.some(c=>c?.id===u.id);const b=el('button','sb-upgrade '+u.rarity);b.type='button';b.disabled=!active||ended||rolling||!owned||level===MAX_LEVEL||state.crystals<level;b.append(createIcon(u));const txt=el('span');txt.append(el('small','',`Lv.${level}`));const cost=el('span','sb-upgrade-cost');if(level===MAX_LEVEL)cost.textContent='MAX';else{const im=el('img');im.src='assets/currency-crystal.webp';im.alt='Crystals';cost.append(im,el('b','',String(level)));}b.append(txt,cost);b.onclick=()=>{const r=upgrade(state,u.id,realPool);notice(r.ok?'':r.reason);draw();};upgrades.append(b);}for(let i=realPool.length;i<5;i++){const empty=el('div','sb-upgrade sb-upgrade-empty');empty.setAttribute('aria-label','Empty upgrade slot');upgrades.append(empty);}}
  $('sbRoll').onclick=()=>{if(!active||ended||rolling)return;const r=rollUnit(state,realPool);if(!r.ok){notice(r.reason);return;}rolling=true;selected=-1;$('sbRoll').classList.add('rolling');$('sbReel').className='sb-reel';$('sbRollText').textContent='Rolling…';$('sbRoll').disabled=true;notice('');rollTimer=setTimeout(()=>{rolling=false;$('sbRoll').classList.remove('rolling');$('sbReel').className='sb-reel '+r.unit.rarity;draw();notice('');slots[r.index].animate([{opacity:.35,scale:.82},{opacity:1,scale:1.1},{opacity:1,scale:1}],{duration:350,easing:'ease-out'});},750);};
  $('sbAscend').onclick=()=>{if(!active||!inPrep||ended||rolling||state.rimuruActive||!state.rimuruReserve.length)return;const picked=takeHighestReserve(state);if(!picked)return;state.rimuruActive={...picked,form:formOf(state.form)};state.rimuruAlive=false;state.rimuruDeployed=false;draw();notice('Rimuru is ready.');};
  $('sbForms').addEventListener('click',e=>{const f=e.target.closest('[data-form]');if(f&&inPrep&&!ended){state.form=formOf(f.dataset.form);if(state.rimuruActive)state.rimuruActive.form=state.form;draw();}});
 function begin(match){clearTimeout(rollTimer);dropTimers.forEach(clearTimeout);dropTimers=[];cancelDrag();state=createRun();active=true;ended=false;wave=0;cycle=-1;inPrep=true;selected=-1;rolling=false;lastTimer='';root.hidden=false;$('sbRoll').classList.remove('rolling');$('sbReel').className='sb-reel';notice('');draw();}
 function reset(){clearTimeout(noticeTimer);notice('');clearTimeout(rollTimer);dropTimers.forEach(clearTimeout);dropTimers=[];cancelDrag();active=false;root.hidden=true;}
 function tick(s,match){if(!active)return;if(s.hp<=0){if(!ended){ended=true;draw();}return;}const t=deploymentAt(s.elapsed);if(wave!==s.number){wave=s.number;cycle=-1;lastTimer='';state.rimuruAlive=false;state.rimuruDeployed=false;}if(inPrep!==s.prep){inPrep=s.prep;draw();}if(!s.prep&&t.cycle>cycle){if(state.freeEpic){rollUnit(state,realPool);draw();}cycle=t.cycle;const plan=deploymentPlan(state,pool);onDeploy({wave,cycle,owner:match.self,units:plan});root.classList.remove('sb-pulse');void root.offsetWidth;root.classList.add('sb-pulse');}const msg=s.prep?'15s':`${t.remaining}s`;if(msg!==lastTimer){$('sbTimer').textContent=msg;lastTimer=msg;}$('sbFill').style.transform=`scaleX(${t.fraction})`;}
 function setAscendedAlive(alive){
  if(!active)return;
  if(alive){state.rimuruAlive=true;}
  else if(state.rimuruAlive&&state.rimuruDeployed&&state.rimuruActive){state.rimuruAlive=false;state.rimuruActive=null;state.rimuruDeployed=false;draw();notice('Rimuru fell.');}
 }
 function enemyKilled(wave,enemyId,position){if(!active||ended||!awardKill(state,wave,enemyId))return false;draw();if(position){const field=document.getElementById('field');if(field){const drop=el('img','sb-drop');drop.src='assets/currency-crystal.webp';drop.alt='';drop.style.left=position.x+'%';drop.style.top=position.y+'%';field.append(drop);dropTimers.push(setTimeout(()=>drop.remove(),800));}}return true;}
 return {begin,reset,tick,enemyKilled,getState:()=>state,setAscendedAlive};
}
