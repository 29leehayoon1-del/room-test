import {renderUnitPanel,portraitFor} from './ability-v107.js';
import {PROMISES,promiseStats} from './promise-v105.js';
import {KNIGHT,knightStats} from './knight-v99.js';
import {SNIPER,sniperStats} from './sniper-v99.js';
import {SHEEPHERDER,sheepHerderStats} from './sheep-v99.js';

const STORAGE_KEY='sa-loadout-v107';
const MAX_EQUIPPED=5;
const DEFAULT_IDS=['knight','sniper','promise1','promise2','promise3'];
const ALL_UNITS=[
  {id:'knight',name:KNIGHT.name,rarity:KNIGHT.rarity},
  {id:'sniper',name:SNIPER.name,rarity:SNIPER.rarity},
  ...PROMISES.map(p=>({id:p.id,name:p.name,rarity:p.rarity})),
  {id:'sheepherder',name:SHEEPHERDER.name,rarity:SHEEPHERDER.rarity}
];
const UNIT_MAP=new Map(ALL_UNITS.map(u=>[u.id,u]));

function promiseAccessEnabled(){
  return document.documentElement.dataset.promiseAccess==='true' || document.getElementById('adminBadge')?.hidden===false;
}
function availableUnits(){
  return ALL_UNITS.filter(u=>u.id!=='promise1' || promiseAccessEnabled());
}
function cleanLoadout(ids){
  const allowed=new Set(availableUnits().map(u=>u.id));
  const out=[];
  for(const raw of ids||[]){
    const id=String(raw);
    if(allowed.has(id) && !out.includes(id)) out.push(id);
    if(out.length>=MAX_EQUIPPED) break;
  }
  if(!out.length){
    for(const id of DEFAULT_IDS){
      if(allowed.has(id) && !out.includes(id)) out.push(id);
      if(out.length>=MAX_EQUIPPED) break;
    }
  }
  if(out.length<Math.min(MAX_EQUIPPED,allowed.size)){
    for(const u of availableUnits()){
      if(!out.includes(u.id)) out.push(u.id);
      if(out.length>=MAX_EQUIPPED) break;
    }
  }
  return out.slice(0,MAX_EQUIPPED);
}
function loadLoadout(){
  try{return cleanLoadout(JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'));}
  catch{return cleanLoadout([]);}
}
function saveLoadout(ids){
  const value=cleanLoadout(ids);
  localStorage.setItem(STORAGE_KEY,JSON.stringify(value));
  document.dispatchEvent(new Event('sa-loadout-change'));
  return value;
}

function unitStats(id){
  if(id==='knight'){
    const st=knightStats(1,1);
    return {id,name:KNIGHT.name,hp:st.maxHp??st.hp,damage:st.damage,spa:KNIGHT.attackEvery/1000,owner:'Loadout unit'};
  }
  if(id==='sniper'){
    const st=sniperStats(1,1);
    return {id,name:SNIPER.name,hp:st.maxHp??st.hp,damage:st.damage,spa:SNIPER.attackEvery,owner:'Loadout unit'};
  }
  if(id==='sheepherder'){
    const st=sheepHerderStats(1,1);
    return {id,name:SHEEPHERDER.name,hp:st.maxHp??st.hp,damage:st.damage,spa:st.attackEvery,owner:'Loadout unit'};
  }
  if(id==='promise1'){
    const st=promiseStats('promise1',1,1,0);
    return {id,name:'Promise 1',hp:st.maxHp??st.hp,damage:st.damage,spa:null,owner:'Loadout unit'};
  }
  if(id==='promise2'){
    const st=promiseStats('promise2',1,1,1);
    return {id,name:'Shield Master',hp:st.maxHp??st.hp,damage:st.damage,spa:st.spa,owner:'Loadout unit'};
  }
  if(id==='promise3'){
    const st=promiseStats('promise3',1,1,0);
    return {id,name:'Absorber',hp:st.maxHp??st.hp,damage:st.damage,spa:st.spa,owner:'Loadout unit'};
  }
  return {id,name:UNIT_MAP.get(id)?.name||id,hp:'—',damage:'—',spa:null,owner:'Loadout unit'};
}

function rarityLabel(r){
  return r==='legendary'?'Legendary':r==='epic'?'Epic':'Common';
}

function card(unit,{equipped=false}={}){
  const node=document.createElement('button');
  node.type='button';
  node.className=`layout-card107 unit-id-${unit.id} ${unit.rarity}${equipped?' equipped':''}`;
  node.dataset.unitId=unit.id;
  node.draggable=true;
  node.innerHTML=`<span class="portrait107"><img src="${portraitFor(unit.id)}" alt="${unit.name}" draggable="false"></span><span class="meta107"><strong>${unit.name}</strong><small>${rarityLabel(unit.rarity)}</small></span>`;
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
    <h1>Layout</h1>
    <p class="layout-help107">Drag units to build your team. Max 5 equipped. Click any unit once to inspect abilities.</p>
    <div class="layout-builder107">
      <section class="layout-column107">
        <div class="layout-section-head107"><h2>Equipped</h2><span id="equippedCount107">0 / ${MAX_EQUIPPED}</span></div>
        <div id="equippedGrid107" class="equipped-grid107" aria-label="Equipped loadout"></div>
        <p class="layout-sub107">Drag a collection unit onto an equipped slot to swap it in.</p>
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
    if(!id){info.hidden=true;info.replaceChildren();return;}
    info.hidden=false;
    const stats=unitStats(id);
    renderUnitPanel(info,stats);
  }

  function reserveList(){
    const activeSet=new Set(equipped);
    return availableUnits().filter(u=>!activeSet.has(u.id));
  }

  function persist(){
    equipped=saveLoadout(equipped);
  }

  function compact(){
    equipped=equipped.filter(Boolean).slice(0,MAX_EQUIPPED);
  }


  collectionGrid.addEventListener('dragover',e=>{e.preventDefault();collectionGrid.classList.add('drag-over');});
  collectionGrid.addEventListener('dragleave',()=>collectionGrid.classList.remove('drag-over'));
  collectionGrid.addEventListener('drop',e=>{
    e.preventDefault();
    collectionGrid.classList.remove('drag-over');
    if(dragState?.from==='equipped'){
      equipped.splice(dragState.index,1);
      render();
      showInfo(equipped[0]||reserveList()[0]?.id||null);
    }
  });

  function render(){
    compact();
    persist();
    equippedGrid.replaceChildren();
    collectionGrid.replaceChildren();
    equippedCount.textContent=`${equipped.length} / ${MAX_EQUIPPED}`;
    const reserve=reserveList();
    collectionCount.textContent=`${reserve.length} available`;

    for(let i=0;i<MAX_EQUIPPED;i++){
      const slot=document.createElement('div');
      slot.className='equip-slot107';
      slot.dataset.slotIndex=String(i);
      slot.addEventListener('dragover',e=>{e.preventDefault();slot.classList.add('drag-over');});
      slot.addEventListener('dragleave',()=>slot.classList.remove('drag-over'));
      slot.addEventListener('drop',e=>{
        e.preventDefault();
        slot.classList.remove('drag-over');
        if(!dragState) return;
        const targetIndex=i;
        if(dragState.from==='equipped'){
          const fromIndex=dragState.index;
          if(fromIndex===targetIndex) return;
          const moved=equipped[fromIndex];
          const target=equipped[targetIndex];
          equipped[targetIndex]=moved;
          if(target) equipped[fromIndex]=target;
          else equipped.splice(fromIndex,1);
        }else if(dragState.from==='reserve'){
          const incoming=dragState.id;
          const replaced=equipped[targetIndex];
          equipped[targetIndex]=incoming;
          if(replaced){
            // replaced unit naturally returns to reserve because it no longer exists in equipped
          }else{
            compact();
          }
        }
        render();
        showInfo(dragState.id);
      });

      const id=equipped[i];
      if(id){
        const unit=UNIT_MAP.get(id);
        const btn=card(unit,{equipped:true});
        if(selectedId===id) btn.classList.add('selected');
        btn.addEventListener('click',()=>showInfo(id));
        btn.addEventListener('dragstart',()=>{dragState={from:'equipped',index:i,id};});
        btn.addEventListener('dragend',()=>{dragState=null;document.querySelectorAll('.drag-over').forEach(n=>n.classList.remove('drag-over'));});
        slot.append(btn);
      }else{
        slot.innerHTML='<span class="empty-equip107">Drop here</span>';
      }
      equippedGrid.append(slot);
    }

    for(const unit of reserve){
      const btn=card(unit);
      if(selectedId===unit.id) btn.classList.add('selected');
      btn.addEventListener('click',()=>showInfo(unit.id));
      btn.addEventListener('dragstart',()=>{dragState={from:'reserve',id:unit.id};});
      btn.addEventListener('dragend',()=>{dragState=null;document.querySelectorAll('.drag-over').forEach(n=>n.classList.remove('drag-over'));});
      btn.addEventListener('dblclick',()=>{
        if(equipped.length>=MAX_EQUIPPED) return;
        equipped.push(unit.id);
        render();
        showInfo(unit.id);
      });
      collectionGrid.append(btn);
    }

    if(!selectedId || (!equipped.includes(selectedId) && !reserve.some(u=>u.id===selectedId))){
      selectedId=equipped[0]||reserve[0]?.id||null;
    }
    showInfo(selectedId);
  }

  render();
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mountLayout,{once:true});
else mountLayout();
