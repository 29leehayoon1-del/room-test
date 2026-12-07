// Visual-only, 10 FPS authored entrance sequences. No combat state mutation.
export const FPS=10, FRAME_MS=100, COUNT=25;
const ROOT='assets/units/v142/boss/';
const W=192,H=256,COLS=5;
export const RAVAGER_ROAR=Object.freeze([61,67,73,79,84,85,93,101,109,117,125,133,140,148,0]);
const STORM=Object.freeze([0,0,0,0,49,50,52,54,55,56,57,58,59,60,61,62,64,65,67,69,71,72,0,0,0]);
const DRAGON=Object.freeze([0,1,2,3,2,1,0,1,2,3,2,1,0,1,0]);
export function bossType(wave,type){return (wave===5&&['summoner','dragon'].includes(type))||(wave===10&&type==='stormboss')||(wave===15&&type==='roarboss');}
export function entranceFrame(age){return age>=0&&age<COUNT*FRAME_MS?Math.floor(age/FRAME_MS):-1;}
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
export function bossPose(wave,type,frame){if(!bossType(wave,type)||frame<0||frame>=COUNT)return null;
 const settle=1;
 if(type==='roarboss')return {opacity:frame<8?0:frame<10?mix(0,1,(frame-7)/2):settle,frame:frame<10?0:RAVAGER_ROAR[frame-10],fx:frame<10?'beam':'roar'};
 if(type==='stormboss')return {opacity:frame<4?frame/4:settle,frame:STORM[frame],fx:'storm'};
 if(type==='summoner')return {opacity:frame<3?(frame+1)/3:settle,frame:0,keeper:frame<22?Math.round(frame*35/21):null,fx:'dragon'};
 return {opacity:frame<10?0:frame<15?(frame-9)/5:settle,frame:frame<10?0:DRAGON[frame-10],fx:'dragon'};
}
export function createBossEntrances(field,screen){
 const imgs={};for(const name of ['beam','dragon','storm','roar']){const im=new Image();im.src=(name==='dragon'?ROOT:'assets/units/v143/boss/')+name+'.webp';imgs[name]=im;}
 const canvas=document.createElement('canvas');canvas.className='boss-entrance142';canvas.width=600;canvas.height=694;canvas.setAttribute('aria-hidden','true');canvas.hidden=true;field.append(canvas);
 const ctx=canvas.getContext('2d');const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let key=null,start=0,last=-2,frame=-1,suppressed=false,shake=null,shaken=false;
 const stopShake=()=>{shake?.cancel?.();shake=null;};
 function reset(){key=null;start=0;last=-2;frame=-1;suppressed=false;shaken=false;stopShake();canvas.hidden=true;ctx?.clearRect(0,0,600,694);}
 function blit(name,i,x,y,w,h,alpha=1){const im=imgs[name];if(!ctx||!im?.complete||!im.naturalWidth||alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,i%COLS*W,Math.floor(i/COLS)*H,W,H,x-w/2,y-h*.895,w,h);ctx.restore();}
 function smooth(name,index,max,x,y,w,h,frac,alpha=1){const i=Math.min(max,index);blit(name,i,x,y,w,h,alpha*(1-frac));if(i<max)blit(name,i+1,x,y,w,h,alpha*frac);else blit(name,i,x,y,w,h,alpha*frac);}
 function update({wave,prep,now,startAt,off,form}){
  const id=wave+':'+startAt;if(id!==key){reset();key=id;start=now;}
  if(off||reduce?.matches||document.hidden)suppressed=true;
  frame=prep&&!suppressed&&[5,10,15].includes(wave)?entranceFrame(now-start):-1;
  if(frame===-1){if(!canvas.hidden){canvas.hidden=true;ctx?.clearRect(0,0,600,694);}stopShake();last=-2;return;}
  if(wave===15&&frame>=4&&frame<13&&!shaken){shaken=true;if(screen?.animate){shake=screen.animate([{transform:'translate(0,0)'},{transform:'translate(-5px,3px)'},{transform:'translate(5px,-3px)'},{transform:'translate(-4px,-2px)'},{transform:'translate(3px,2px)'},{transform:'translate(-2px,1px)'},{transform:'translate(0,0)'}],{duration:720,easing:'ease-out'});}}
  const age=Math.max(0,now-start),sample=wave===5?frame:Math.floor(age/33.333);if(last===sample)return;last=sample;canvas.hidden=false;if(!ctx)return;ctx.clearRect(0,0,600,694);
  const xy=i=>[600*(form.spawn[i]??50)/100,694*(form.spawnY?.[i]??31)/100];
  if(wave===5){const [x,y]=xy(0),[dx,dy]=xy(4);blit('dragon',frame,x,y,102,150);if(frame>=7){const j=Math.min(24,Math.max(0,frame-7));blit('dragon',j,dx,dy,200,245);}
   if(frame>=5&&frame<17){const q=(frame-5)/12;ctx.save();ctx.strokeStyle=`rgba(255,204,99,${Math.sin(q*Math.PI)*.7})`;ctx.lineWidth=2;ctx.shadowColor='#ffba42';ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(x,y-22);ctx.quadraticCurveTo(x+56,(y+dy)/2-38,dx,dy-24);ctx.stroke();ctx.restore();}}
  else if(wave===10){const [x,y]=xy(2),frac=(age%FRAME_MS)/FRAME_MS;const fade=Math.min(1,Math.max(0,(2500-age)/400));smooth('storm',frame,24,x,y+9,205,Math.min(255,(y+9)/.895),frac,fade);}
  else {const [x,y]=xy(0),frac=(age%FRAME_MS)/FRAME_MS;if(frame<10){smooth('beam',frame,9,x,y+10,195,(y+10)/.895,frac,1);}else{if(age<1200)blit('beam',9,x,y+10,195,(y+10)/.895,Math.max(0,1-(age-1000)/200)*.5);const fade=Math.min(1,Math.max(0,(2500-age)/450));smooth('roar',frame-10,14,x,y+12,225,Math.min(265,(y+12)/.895),frac,fade);}}
 }
 function pose(n,wave){if(!bossType(wave,n.type))return null;const plan=bossPose(wave,n.type,frame);n.el.style.opacity=plan?String(plan.opacity):'';return plan;}
 return {reset,update,pose};
}
