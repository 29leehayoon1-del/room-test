const KEY='arena-display-device-v101';
const VALID=['computer','phone','tablet'];
export function recommendedDevice({width,coarse,touch}){return width<560?'phone':coarse||touch>1?'tablet':'computer';}
export function deviceQuality(device,memory,cores){return device==='phone'||(memory>0&&memory<=4)||(cores>0&&cores<=4)?'light':'full';}

function ensureRosterToggle(){
 let btn=document.getElementById('enemyRosterToggle103');
 if(btn)return btn;
 btn=document.createElement('button');
 btn.id='enemyRosterToggle103';
 btn.type='button';
 btn.className='ghost enemy-toggle103';
 btn.hidden=true;
 btn.setAttribute('aria-pressed','false');
 btn.textContent='Enemies';
 document.body.append(btn);
 return btn;
}

export function setupDevice(){
 const root=document.documentElement;
 let selected;
 try{selected=localStorage.getItem(KEY);}catch{}
 const dialog=document.getElementById('deviceMenu101'),settings=document.getElementById('deviceSettings101');
 const labels={computer:'Computer',phone:'Phone',tablet:'Tablet'};
 const recommended=recommendedDevice({width:Math.min(screen.width,innerWidth),coarse:matchMedia('(pointer: coarse)').matches,touch:navigator.maxTouchPoints||0});
 const rosterToggle=ensureRosterToggle();
 let rosterOpen=false;

 function apply(mode){
  root.dataset.device=mode;
  root.dataset.quality=deviceQuality(mode,navigator.deviceMemory||0,navigator.hardwareConcurrency||0);
  settings.textContent='Display';
  settings.title=`Change display mode (${labels[mode]})`;
  for(const b of dialog.querySelectorAll('[data-device-choice]')) b.setAttribute('aria-pressed',String(b.dataset.deviceChoice===mode));
  syncRosterDrawer();
 }
 function open(){if(!dialog.open)dialog.showModal();}
 function inBattle(){const workspace=document.querySelector('.workspace');const arena=document.querySelector('.arena-shell');return !!workspace&&workspace.classList.contains('playing')&&!!arena&&!arena.hidden;}
 function syncRosterDrawer(){
  const roster=document.getElementById('enemyRoster76');
  if(!roster)return;
  const phone=root.dataset.device==='phone';
  const active=inBattle();
  const visible=phone&&active;
  if(!visible) rosterOpen=false;
  const pressed=String(visible&&rosterOpen);
  if(rosterToggle.hidden===visible) rosterToggle.hidden=!visible;
  if(rosterToggle.getAttribute('aria-pressed')!==pressed) rosterToggle.setAttribute('aria-pressed',pressed);
  const state=visible&&rosterOpen?'open':'closed';
  if(root.dataset.enemyRoster!==state) root.dataset.enemyRoster=state;
  const hideRoster=visible&&!rosterOpen;
  if(roster.hidden!==hideRoster) roster.hidden=hideRoster;
 }
 rosterToggle.addEventListener('click',()=>{rosterOpen=!rosterOpen;syncRosterDrawer();});
 for(const b of dialog.querySelectorAll('[data-device-choice]')){
  if(b.dataset.deviceChoice===recommended){const r=document.createElement('small');r.className='recommended101';r.textContent='Recommended';b.append(r);}
  b.onclick=()=>{selected=b.dataset.deviceChoice;try{localStorage.setItem(KEY,selected);}catch{}apply(selected);dialog.close();};
 }
 dialog.addEventListener('cancel',e=>{if(!VALID.includes(selected))e.preventDefault();});
 settings.onclick=open;
 document.getElementById('entryDisplay101').onclick=open;
 apply(VALID.includes(selected)?selected:recommended);
 if(!VALID.includes(selected))open();
 // Observe only the two elements whose state determines whether a battle is active.
 const observer=new MutationObserver(syncRosterDrawer);
 const workspace=document.querySelector('.workspace'),arena=document.querySelector('.arena-shell');
 if(workspace)observer.observe(workspace,{attributes:true,attributeFilter:['class']});
 if(arena)observer.observe(arena,{attributes:true,attributeFilter:['hidden']});
 addEventListener('resize',syncRosterDrawer,{passive:true});
 document.addEventListener('visibilitychange',syncRosterDrawer);
 setTimeout(syncRosterDrawer,0);
}
