import {TEMPEST,FORMS,tempestStats} from './tempest-v99.js';
import {WATER,queenStats} from './water-v99.js';
import {gradeBadge} from './grade-badge-v152.js';
import {gradesFor,gradeFactor} from './card-profile-v152.js';
import {badgePath} from './grade-v144.mjs';
import {LOOTER,looterStats} from './looter-v123.js';
import {SPEAR,spearStats} from './spear-v122.js';
import {nearestDrop,dragThreshold} from './drag-v109.js';
import {readLoadout,writeLoadout,normalize,access,isUnlocked,activePreset,selectPreset,validDeck,commonCount,epicCount} from './loadout-v158.js';
import {renderUnitPanel,portraitFor} from './ability-v133.js';
import {PROMISES,promiseStats} from './promise-v116.js';
import {KNIGHT,knightStats} from './knight-v99.js';
import {SNIPER,sniperStats} from './sniper-v99.js';
import {SHEEPHERDER,sheepHerderStats} from './sheep-v133.js';

const MAX_EQUIPPED=5;
const ALL_UNITS=[
  TEMPEST,WATER,
  LOOTER,
  SPEAR,
  {id:'knight',name:KNIGHT.name,rarity:KNIGHT.rarity},
  {id:'sniper',name:SNIPER.name,rarity:SNIPER.rarity},
  ...PROMISES.map(p=>({id:p.id,name:p.name,rarity:p.id==='promise1'?'magic':p.rarity})),
  {id:'sheepherder',name:SHEEPHERDER.name,rarity:SHEEPHERDER.rarity}
];
const UNIT_MAP=new Map(ALL_UNITS.map(u=>[u.id,u]));
const rarityOrder={magic:6,mythic:5,secret:4,legendary:3,epic:2,rare:1,common:0};
const priority=id=>id?(rarityOrder[UNIT_MAP.get(id)?.rarity]??0):-1;

function availableUnits(){return ALL_UNITS;}
function loadLoadout(){return readLoadout();}
function saveLoadout(ids){return writeLoadout(ids);}
function unitStats(id){
 if(id==='tempest'){const st=tempestStats(1,1,'assassin');return {id,name:TEMPEST.name,hp:st.maxHp,damage:st.damage,spa:FORMS.assassin.attackEvery,level:1,owner:'Mythic · Three selectable forms',extra:'Select a form in battle preparation. Additional Triplets summons raise its rank. Every wave after placement upgrades the chosen form.'};}
 if(id==='waterqueen'){const st=queenStats({levels:{}});return {id,name:WATER.name,hp:st.maxHp,damage:st.damage,spa:st.spa,level:1,owner:'Mythic · Hydro upgrades'};}
 if(id==='looter'){const st=looterStats();return {id,name:LOOTER.name,hp:st.maxHp,damage:st.damage,spa:null,level:1,owner:'Legendary · Backpack search'};}
 if(id==='spear'){const st=spearStats();return {id,name:SPEAR.name,hp:st.maxHp,damage:st.damage,spa:st.attackEvery,level:1,owner:'Base stats · +1'};}
  if(id==='knight'){
    const st=knightStats(1,1);
    return {id,name:KNIGHT.name,hp:st.maxHp??st.hp,damage:st.damage,spa:KNIGHT.attackEvery/1000,level:1,owner:'Base stats · +1'};
  }
  if(id==='sniper'){
    const st=sniperStats(1,1);
    return {id,name:SNIPER.name,hp:st.maxHp??st.hp,damage:st.damage,spa:SNIPER.attackEvery,level:1,owner:'Base stats · +1'};
  }
  if(id==='sheepherder'){
    const st=sheepHerderStats(1,1);
    return {id,name:SHEEPHERDER.name,hp:st.maxHp??st.hp,damage:st.damage,spa:st.attackEvery,level:1,owner:'Base stats · +1'};
  }
  if(id==='promise1'){
    const st=promiseStats('promise1',1,1,0);
    return {id,name:'Promise 1',hp:st.maxHp??st.hp,damage:st.damage,spa:null,level:1,owner:'Base stats · +1'};
  }
  if(id==='promise2'){
    const st=promiseStats('promise2',1,1,1);
    return {id,name:'Shield Master',hp:st.maxHp??st.hp,damage:st.damage,spa:st.spa,level:1,owner:'Base stats · +1'};
  }
  if(id==='promise3'){
    const st=promiseStats('promise3',1,1,0);
    return {id,name:'Absorber',hp:st.maxHp??st.hp,damage:st.damage,spa:st.spa,level:1,owner:'Base stats · +1'};
  }
  return {id,name:UNIT_MAP.get(id)?.name||id,hp:'—',damage:'—',spa:null,level:1,owner:'Base stats · +1'};
}

function rarityLabel(r){
  return r==='magic'?'Magic':r==='mythic'?'Mythic':r==='legendary'?'Legendary':r==='epic'?'Epic':'Common';
}

function card(unit,{equipped=false,locked=false}={}){
  const node=document.createElement('button');
  node.type='button';
  node.className=`layout-card107 unit-id-${unit.id} ${unit.rarity}${equipped?' equipped':''}${locked?' locked':''}`;
  node.dataset.unitId=unit.id;
  node.draggable=false;
  node.disabled=!!locked;
  node.innerHTML=`<span class="portrait107"><img src="${portraitFor(unit.id)}" alt="${unit.name}" draggable="false"></span><span class="meta107"><strong>${unit.name}</strong><small>${rarityLabel(unit.rarity)}</small></span>`;
  const grade=gradeBadge(unit.id,gradesFor()[unit.id],{selectable:!locked,empty:!locked});if(grade)node.append(grade);
  if(locked){const lock=document.createElement('span');lock.className='lock-label107';lock.textContent='Locked';node.append(lock);}
  if(unit.id==='promise1'){
    const serial=document.documentElement.dataset.promiseSerial||'—/10';
    const badge=document.createElement('span');
    badge.className='serial101';
    badge.textContent=serial;
    node.querySelector('.meta107').append(badge);
  }
  return node;
}

function mountLayout(){
  const page=document.getElementById('layoutPage');
  if(!page) return;
  page.innerHTML=`
    <div class="layout-heading145"><h1>Layout</h1><span>5 units per team</span></div><div class="preset-tabs145" id="layoutPresets145" aria-label="Saved team presets">${[1,2,3,4,5].map(n=>`<button type="button" data-preset="${n}">${n}</button>`).join('')}</div>
    <div class="layout-builder107">
      <section class="layout-column107">
        <div class="layout-section-head107"><h2>Equipped</h2><span id="equippedCount107">0 / ${MAX_EQUIPPED}</span></div>
        <div id="equippedGrid107" class="equipped-grid107" aria-label="Equipped loadout"></div>
        <div id="deckRule170" class="deck-rule170" role="status" aria-live="polite"></div><p class="layout-sub107">Drag to swap · Tap to inspect</p>
        <div class="layout-section-head107"><h2>Collection</h2><span id="collectionCount107"></span></div>
        <div id="collectionGrid107" class="collection-grid107" aria-label="Unit collection"></div>
      </section>
      <aside class="layout-inspect107">
        <div id="layoutInfoMount107" class="knight-info"></div>
      </aside>
    </div>`;

  const equippedGrid=page.querySelector('#equippedGrid107');
  const collectionGrid=page.querySelector('#collectionGrid107');
  const equippedCount=page.querySelector('#equippedCount107');
  const collectionCount=page.querySelector('#collectionCount107');
  const info=page.querySelector('#layoutInfoMount107');

  let equipped=loadLoadout();
  let selectedId=equipped[0] || availableUnits()[0]?.id || null;
  let dragState=null;

  function showInfo(id){
    selectedId=id;
    if(!id||!isUnlocked(id)){info.hidden=true;info.replaceChildren();return;}
    info.hidden=false;
    const stats=unitStats(id);const mult=gradeFactor(gradesFor(),id);if(typeof stats.hp==='number')stats.hp*=mult;if(typeof stats.damage==='number')stats.damage*=mult;stats.owner+=` · Grade ${gradesFor()[id]?.join(' / ')||'Ungraded'}`;
    renderUnitPanel(info,stats);
    if(id==='tempest'){
      const chooser=document.createElement('div');chooser.className='mythic-form-preview161';
      for(const [key,f] of Object.entries(FORMS)){const b=document.createElement('button');b.type='button';const im=new Image();im.src=portraitFor(id,key);im.alt='';b.append(im,document.createTextNode(f.short));b.onclick=()=>{const base=tempestStats(1,1,key);renderUnitPanel(info,{...stats,name:f.name,form:key,hp:base.maxHp*mult,damage:base.damage*mult,spa:f.attackEvery});info.append(chooser);};chooser.append(b);}info.append(chooser);
    }
  }

  function reserveList(){
    const activeSet=new Set(equipped);
    return availableUnits().filter(u=>!activeSet.has(u.id)).map(u=>({...u,locked:!isUnlocked(u.id)})).sort((a,b)=>priority(b.id)-priority(a.id));
  }

  function persist(){
    equipped=saveLoadout(equipped);
  }

  function compact(){
    equipped=equipped.filter(Boolean).slice(0,MAX_EQUIPPED);
  }


  function change(id,target){
    if(!isUnlocked(id)) return;
    const from=equipped.indexOf(id);let next=[...equipped];
    if(target==='reserve'){if(from<0)return;next.splice(from,1);}
    else {const i=Number(target);if(!Number.isInteger(i)||i<0||i>=MAX_EQUIPPED)return;
      if(from>=0){if(i===from)return;if(next[i]) [next[from],next[i]]=[next[i],next[from]];else{next.splice(from,1);next.push(id);}}
      else if(availableUnits().some(u=>u.id===id)){if(i>=next.length)next.push(id);else next[i]=id;}
    }
    if(!next.some(u=>u!=='promise1')&&next.length&&from>=0&&target==='reserve')return;
    if(!validDeck(next)){const note=page.querySelector('#deckRule170');note.dataset.warning='true';note.textContent='Keep at least 2 Common and 1 Epic unit equipped. Swap with the same rarity if needed.';return;}
    equipped=saveLoadout(next);selectedId=id;render();
  }
  let pointer=null,ignoreUntil=0,pendingRefresh=false;
  const clear=()=>{const d=pointer;pointer=null;d?.ghost?.remove();d?.card.classList.remove('drag-source109');page.querySelectorAll('.drag-over').forEach(n=>n.classList.remove('drag-over'));if(d&&page.hasPointerCapture?.(d.id))try{page.releasePointerCapture(d.id);}catch{}};
  function refreshAfter(){if(pendingRefresh){pendingRefresh=false;equipped=loadLoadout();render();}}
  function targetAt(x,y,d){
    const entries=[...equippedGrid.children].map(slot=>({slot,rect:slot.getBoundingClientRect()}));
    if(equipped.includes(d.unit))entries.push({slot:collectionGrid,rect:collectionGrid.getBoundingClientRect()});
    return nearestDrop(entries,x,y,{pad:d.type==='touch'?34:25,previous:d.target})?.slot||null;
  }
  function move(e){const d=pointer;if(!d||e.pointerId!==d.id)return;
    if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>=dragThreshold(d.type)){
      const g=d.card.cloneNode(true);g.classList.add('loadout-ghost108');g.setAttribute('aria-hidden','true');g.tabIndex=-1;document.body.append(g);d.ghost=g;d.card.classList.add('drag-source109');
    }
    if(!d.ghost)return;e.preventDefault();d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';const target=targetAt(e.clientX,e.clientY,d);if(target!==d.target){d.target?.classList.remove('drag-over');target?.classList.add('drag-over');d.target=target;}
  }
  page.addEventListener('pointerdown',e=>{if(e.target.closest('[data-grade-unit]'))return;const card=e.target.closest('.layout-card107');if(!card||card.disabled||!isUnlocked(card.dataset.unitId)||pointer||e.button!==0||e.isPrimary===false)return;pointer={id:e.pointerId,unit:card.dataset.unitId,x:e.clientX,y:e.clientY,type:e.pointerType,card,target:null};e.preventDefault();try{page.setPointerCapture(e.pointerId);}catch{};});
  document.addEventListener('pointermove',move,{capture:true,passive:false});
  document.addEventListener('pointerup',e=>{const d=pointer;if(!d||e.pointerId!==d.id)return;const dragged=!!d.ghost||Math.hypot(e.clientX-d.x,e.clientY-d.y)>=dragThreshold(d.type);const target=dragged?targetAt(e.clientX,e.clientY,d):null;clear();ignoreUntil=Date.now()+250;e.preventDefault();if(dragged){if(target)change(d.unit,target===collectionGrid?'reserve':target.dataset.slotIndex);}else{if(document.documentElement.dataset.tutorial158==='equip'&&!equipped.includes(d.unit)&&equipped.length<MAX_EQUIPPED){change(d.unit,equipped.length);refreshAfter();return;}showInfo(d.unit);page.querySelectorAll('.layout-card107').forEach(n=>n.classList.toggle('selected',n.dataset.unitId===selectedId));}refreshAfter();},true);
  const cancel=e=>{if(!pointer||e?.pointerId!=null&&e.pointerId!==pointer.id)return;clear();refreshAfter();};
  document.addEventListener('pointercancel',cancel,true);page.addEventListener('lostpointercapture',cancel);window.addEventListener('blur',()=>cancel());document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  page.addEventListener('contextmenu',e=>{if(e.target.closest('.layout-card107'))e.preventDefault();});
  page.addEventListener('dragstart',e=>e.preventDefault());
  page.addEventListener('click',e=>{if(Date.now()<ignoreUntil&&e.detail!==0){e.preventDefault();return;}const btn=e.target.closest('.layout-card107');if(btn&&!btn.disabled&&isUnlocked(btn.dataset.unitId)){showInfo(btn.dataset.unitId);page.querySelectorAll('.layout-card107').forEach(n=>n.classList.toggle('selected',n.dataset.unitId===selectedId));}});
  page.querySelector('#layoutPresets145').addEventListener('click',e=>{const b=e.target.closest('[data-preset]');if(b)selectPreset(Number(b.dataset.preset));});
  document.addEventListener('loadout-preset-change',()=>{clear();pendingRefresh=false;equipped=loadLoadout();selectedId=null;render();});
  function render(){
    for(const b of page.querySelectorAll('#layoutPresets145 button'))b.setAttribute('aria-pressed',String(Number(b.dataset.preset)===activePreset()));
    equippedGrid.replaceChildren();collectionGrid.replaceChildren();
    equippedCount.textContent=`${equipped.length} / ${MAX_EQUIPPED}`;
    const rule=page.querySelector('#deckRule170');rule.dataset.warning=String(!validDeck(equipped));rule.replaceChildren();const label=document.createElement('strong');label.textContent=`${commonCount(equipped)}/2 Common · ${epicCount(equipped)}/1 Epic`;rule.append(label,document.createTextNode(' · Required minimums · Up to 5 units'));
const reserve=reserveList();
collectionCount.textContent=`${reserve.filter(u=>!u.locked).length} available · ${reserve.filter(u=>u.locked).length} locked`;
for(const i of Array.from({length:MAX_EQUIPPED},(_,i)=>i).sort((a,b)=>priority(equipped[b])-priority(equipped[a]))){
  const slot=document.createElement('div');slot.className='equip-slot107';slot.dataset.slotIndex=String(i);
  const id=equipped[i];
  if(id){const btn=card(UNIT_MAP.get(id),{equipped:true,locked:false});btn.classList.toggle('selected',selectedId===id);slot.append(btn);}else slot.innerHTML='<span class="empty-equip107">Drop here</span>';
  equippedGrid.append(slot);
}
for(const unit of reserve){const btn=card(unit,{locked:!!unit.locked});btn.classList.toggle('selected',!unit.locked&&selectedId===unit.id);collectionGrid.append(btn);}
    if(!selectedId || !isUnlocked(selectedId) || (!equipped.includes(selectedId) && !reserve.some(u=>u.id===selectedId))){
      selectedId=equipped[0]||reserve[0]?.id||null;
    }
    showInfo(selectedId);
  }

  document.addEventListener('card-grades-change',()=>{if(pointer){pendingRefresh=true;return;}equipped=loadLoadout();render();});
  document.addEventListener('special-access-change',()=>{if(pointer){pendingRefresh=true;return;}equipped=loadLoadout();render();});
  document.addEventListener('loadout-account-change',()=>{clear();pendingRefresh=false;equipped=loadLoadout();selectedId=null;render();});
  window.addEventListener('storage',e=>{if(e.key===null||e.key?.startsWith('sa-loadout-presets-v145:')){if(pointer){pendingRefresh=true;return;}equipped=loadLoadout();render();}});
  render();
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mountLayout,{once:true});
else mountLayout();
