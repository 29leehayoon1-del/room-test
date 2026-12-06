const KEY='arena-display-device-v101';const VALID=['computer','phone','tablet'];
export function recommendedDevice({width,coarse,touch}){return width<650?'phone':coarse||touch>1?'tablet':'computer';}
export function deviceQuality(device,memory,cores){return device==='phone'||(memory>0&&memory<=4)||(cores>0&&cores<=4)?'light':'full';}
export function setupDevice(){const root=document.documentElement;let selected;try{selected=localStorage.getItem(KEY);}catch{}const dialog=document.getElementById('deviceMenu101'),settings=document.getElementById('deviceSettings101');const recommended=recommendedDevice({width:Math.min(screen.width,innerWidth),coarse:matchMedia('(pointer: coarse)').matches,touch:navigator.maxTouchPoints||0});
 const labels={computer:'Computer',phone:'Phone',tablet:'Tablet'};
 function apply(mode){root.dataset.device=mode;root.dataset.quality=deviceQuality(mode,navigator.deviceMemory||0,navigator.hardwareConcurrency||0);settings.textContent='Display';settings.title=`Change display mode (${labels[mode]})`;for(const b of dialog.querySelectorAll('[data-device-choice]'))b.setAttribute('aria-pressed',String(b.dataset.deviceChoice===mode));}
 function open(){if(!dialog.open)dialog.showModal();}
 for(const b of dialog.querySelectorAll('[data-device-choice]')){if(b.dataset.deviceChoice===recommended){const r=document.createElement('small');r.className='recommended101';r.textContent='Recommended';b.append(r);}b.onclick=()=>{selected=b.dataset.deviceChoice;try{localStorage.setItem(KEY,selected);}catch{}apply(selected);dialog.close();};}
 dialog.addEventListener('cancel',e=>{if(!VALID.includes(selected))e.preventDefault();});settings.onclick=open;document.getElementById('entryDisplay101').onclick=open;
 apply(VALID.includes(selected)?selected:recommended);if(!VALID.includes(selected))open();
}
