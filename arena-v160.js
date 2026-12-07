import {createArenaEnvironment as original} from './arena-v132.js';
export {arenaTheme,arenaTransition,arenaFrame,FADE_MS} from './arena-v132.js';
// Reuse the existing map painting and already-rendered animation canvas. No duplicate image fetches.
export function createArenaEnvironment(field){
 const env=original(field);
 const motion=field.querySelector('.arena-motion130');
 const front=document.createElement('div');front.className='crystal-foreground160';front.setAttribute('aria-hidden','true');
 const crop=document.createElement('canvas');crop.width=192;crop.height=160;crop.className='crystal-motion160';front.append(crop);field.append(front);
 const ctx=crop.getContext('2d');let last=-Infinity,painted=false;
 function clear(){if(painted){ctx?.clearRect(0,0,crop.width,crop.height);painted=false;}last=-Infinity;}
 function reset(){env.reset();clear();}
 function update(wave,now,off=false){
  env.update(wave,now,off);
  // The static foreground is always present, even with effects disabled.
  if(!ctx||!motion||motion.hidden||off){clear();return;}
  if(now-last<33)return;last=now;
  ctx.clearRect(0,0,crop.width,crop.height);
  // The original motion surface is 640 x 800; crop only the base region.
  const sx=motion.width/640,sy=motion.height/800;
  ctx.drawImage(motion,224*sx,620*sy,192*sx,160*sy,0,0,192,160);painted=true;
 }
 return {reset,update};
}
