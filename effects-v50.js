export const fx48Path=(kind,i)=>`assets/units/${kind==='flame'?'v50':'v48'}/${kind}-${String(i).padStart(2,'0')}.webp`;
export const FX48_COUNTS={flame:36,bolt:24,burst:24,heal:24,throw:36,keeper:36};
export const clamp01=x=>Math.max(0,Math.min(1,x));
export function frame48(kind,p){return fx48Path(kind,Math.round(clamp01(p)*(FX48_COUNTS[kind]-1)));}
export function direction48(x,y,tx,ty,w,h){const dx=(tx-x)*w/100,dy=(ty-y)*h/100;return {angle:Math.atan2(dy,dx)*180/Math.PI,length:Math.hypot(dx,dy)};}
export function sprite48(parent,cls=''){const im=new Image();im.alt='';im.draggable=false;im.className='fx48 '+cls;parent.append(im);return im;}
export function display48(im,kind,p,x,y,w,h,anchor='center',angle=0,opacity=1){const src=frame48(kind,p);if(im.getAttribute('src')!==src)im.src=src;im.hidden=opacity<=0;im.style.left=x+'%';im.style.top=y+'%';im.style.width=w+'%';im.style.height=h+'%';im.style.opacity=String(clamp01(opacity));im.style.transform=anchor==='start'?`translate(0,-50%) rotate(${angle}deg)`:anchor==='tip'?`translate(-96%,-50%) rotate(${angle}deg)`:anchor==='ground'?'translate(-50%,-95%)':`translate(-50%,-50%) rotate(${angle}deg)`;im.style.transformOrigin=anchor==='start'?'0% 50%':anchor==='tip'?'96% 50%':'50% 50%';}
export function preload48(){for(const [kind,count] of Object.entries(FX48_COUNTS))for(let i=0;i<count;i++){const im=new Image();im.src=fx48Path(kind,i);}}
