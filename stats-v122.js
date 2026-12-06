import {portraitFor,RECRUIT_IDS} from './ability-v122.js';
import {RECRUITS} from './promise-v105.js';
import {PROMISES} from './promise-v105.js';
import {WATER,WATER_NAMES,waterPath} from './water-v99.js';
import {KNIGHT} from './knight-v99.js';
import {formIcon} from './tempest-v99.js';
import {sniperIcon} from './sniper-v99.js';
import {consolidateStats} from './combat-v122.js';
const units=[['looter','Looter',portraitFor('looter')],['spear','Spear Thrower',portraitFor('spear')],['sheepherder','Sheep Herder',portraitFor('sheepherder')],...['knight','sniper','rimuru','waterqueen'].map((id,i)=>[id,['Knight','Sniper','Rimuru','SpiritSummoner'][i],portraitFor(id)]),...PROMISES.map(p=>[p.id,p.name,portraitFor(p.id)]),...RECRUIT_IDS.map(id=>[id,RECRUITS[id.slice(8)].name,portraitFor(id)])];
const metrics=[['damage','Damage'],['healing','Healing'],['taken','Taken']];
const fmt=n=>Math.round(n||0).toLocaleString('en-US');
export function createStatsPanel(button){
 const modal=document.createElement('dialog');modal.className='combat-stats';modal.setAttribute('aria-labelledby','statsHeading');
 modal.innerHTML='<div class="stats-head"><h2 id="statsHeading">Stats</h2><button type="button" class="stats-close" aria-label="Close statistics">×</button></div><div class="stats-sort" aria-label="Sort statistics"></div><div class="stats-content"></div>';
 document.body.append(modal);const content=modal.querySelector('.stats-content'),sort=modal.querySelector('.stats-sort');let match=null,values={},metric='damage',last='',dirty=true;
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
 for(const [key,name] of metrics){const b=make('button','',name);b.type='button';b.dataset.metric=key;b.onclick=()=>{metric=key;dirty=true;draw();};sort.append(b);}
 function draw(){if(!modal.open||!match)return;const signature=JSON.stringify(values)+metric;if(!dirty&&signature===last)return;last=signature;dirty=false;for(const b of sort.children)b.setAttribute('aria-pressed',String(b.dataset.metric===metric));content.replaceChildren();
  for(const owner of [match.self,...match.players.filter(p=>p!==match.self)]){const group=make('section','stats-player');group.append(make('h3','',owner===match.self?match.selfName:match.otherName||'Teammate'));const rows=units.filter(([id])=>values[owner]?.[id]).map(([id,name,src])=>({id,name,src,...values[owner][id]})).sort((a,b)=>(b[metric]||0)-(a[metric]||0));
   if(!rows.length){group.append(make('p','stats-empty','No combat yet'));content.append(group);continue;}
   const table=make('table','stats-table');const head=make('thead');const hr=make('tr');for(const v of ['Unit','DMG','Heal','Taken'])hr.append(make('th','',v));head.append(hr);table.append(head);const body=make('tbody');const max=Math.max(0,...rows.map(r=>r[metric]||0));
   for(const r of rows){const tr=make('tr');const td=make('td','stats-unit');const cell=make('div','stats-name');const im=make('img');im.src=portraitFor(r.id);im.alt='';cell.append(im,make('span','',r.name));td.append(cell);tr.append(td);for(const [key] of metrics){const num=make('td',key===metric&&max>0&&r[key]===max?'stats-best':'',fmt(r[key]));tr.append(num);}body.append(tr);}table.append(body);group.append(table);content.append(group);
  }
 }
 button.onclick=()=>{if(!match)return;dirty=true;values=consolidateStats(values);modal.showModal();draw();};modal.querySelector('.stats-close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
 return {begin(data){match=data;values={};metric='damage';dirty=true;last='';if(modal.open)modal.close();},reset(){match=null;values={};last='';if(modal.open)modal.close();},update(data){values=data||{};if(modal.open){values=consolidateStats(values);draw();}}};
}
