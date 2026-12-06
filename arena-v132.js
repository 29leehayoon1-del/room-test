import {ARENA_SIZE,ARENA_FRAMES,ARENA_COLS,ARENA_PATCHES} from './arena-data-v132.js';
const ROOT='assets/arenas/v130/';
export const arenaTheme=wave=>wave>=11?'demon':'goblin';
export const FADE_MS=2400;
export function arenaTransition(age){const t=Math.max(0,age);return {theme:t<1000?'goblin':'demon',opacity:t<900?t/900:t<1400?1:Math.max(0,1-(t-1400)/1000),done:t>=FADE_MS};}
export function arenaFrame(p,t){const cycle=((t/p.seconds+p.phase)%1+1)%1;return Math.min(ARENA_FRAMES-1,Math.floor(cycle*ARENA_FRAMES));}
function crystalFloatOffset(p,t){const cycle=((t/p.seconds+p.phase)%1+1)%1;const main=Math.sin(cycle*Math.PI*2);const drift=Math.sin(cycle*Math.PI*4)*0.18;return -(main+drift)*4.5;}
export function createArenaEnvironment(field){
 const canvas=document.createElement('canvas');canvas.className='arena-motion130';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');[canvas.width,canvas.height]=ARENA_SIZE;field.prepend(canvas);
 const black=document.createElement('div');black.className='arena-blackout130';black.setAttribute('aria-hidden','true');black.hidden=true;field.append(black);
 const ctx=canvas.getContext('2d');const media=matchMedia('(prefers-reduced-motion: reduce)');
 const images=new Map();const bases={};for(const theme of ['goblin','demon']){const im=new Image();im.src=ROOT+theme+'.webp';bases[theme]=im;im.decode?.().catch(()=>{});}
 let lastTheme=null,lastWave=0,transitionAt=null,lastPaint=-Infinity,lastIndices='',shown=false;
 function load(theme){for(const p of ARENA_PATCHES[theme])if(!images.has(p.file)){const im=new Image();im.src=(p.root||ROOT)+p.file;images.set(p.file,im);}}
 function change(theme){if(lastTheme===theme)return;lastTheme=theme;field.dataset.arena130=theme;field.setAttribute('aria-label',theme==='goblin'?'Goblin village arena with stone tiles and waterfalls':'Demon invasion arena with lava and cracked stone tiles');lastPaint=-Infinity;lastIndices='';ctx?.clearRect(0,0,...ARENA_SIZE);}
 function showEffects(on){if(on===shown)return;shown=on;canvas.hidden=!on;if(!on){ctx?.clearRect(0,0,...ARENA_SIZE);lastIndices='';lastPaint=-Infinity;}}
 function reset(){lastWave=0;transitionAt=null;black.hidden=true;black.style.opacity='0';showEffects(false);change('goblin');}
 function update(wave,now,off=false){
  if(!Number.isFinite(now)||wave<1)return;const target=arenaTheme(wave);
  if(lastWave!==wave){if(lastWave>0&&lastWave<11&&wave>=11&&!media.matches)transitionAt=now;else if(wave<11||lastWave===0){transitionAt=null;change(target);}lastWave=wave;}
  if(transitionAt!==null){if(media.matches){transitionAt=null;change(target);black.hidden=true;}else{const f=arenaTransition(now-transitionAt);change(f.theme);black.hidden=false;black.style.opacity=String(f.opacity);if(f.done){black.hidden=true;transitionAt=null;}}}else{change(target);black.hidden=true;}
  const on=!!ctx&&!off&&!media.matches&&!document.hidden&&document.documentElement.dataset.quality!=='light';showEffects(on);if(!on||now-lastPaint<33)return;lastPaint=now;load(lastTheme);
  const patches=ARENA_PATCHES[lastTheme],frames=patches.map(p=>arenaFrame(p,now/1000)),ready=patches.map(p=>{const im=images.get(p.file);return !!(im?.complete&&im.naturalWidth);});const key=frames.join(',')+'|'+ready.map(Number).join('');if(key===lastIndices)return;lastIndices=key;
  ctx.clearRect(0,0,...ARENA_SIZE);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';for(let j=0;j<patches.length;j++){if(!ready[j])continue;const p=patches[j],i=frames[j],im=images.get(p.file);let dx=p.x,dy=p.y;if(p.float==='crystal')dy=p.y+crystalFloatOffset(p,now/1000);ctx.drawImage(im,(i%ARENA_COLS)*p.w,Math.floor(i/ARENA_COLS)*p.h,p.w,p.h,dx,dy,p.w,p.h);}
 }
 reset();return {reset,update};
}
