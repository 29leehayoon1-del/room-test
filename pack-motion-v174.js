// Belde Tower premium foil pack renderer. Uses generated keyframes and interpolates
// between them at 30 FPS for the flip, tear, extraction and card-shuffle stages.
const W=300,H=370,DPR=2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>v*v*(3-2*v);
const imageCache=new Map();
const frontPath='assets/ui/v174/belde-pack-front.webp';
const doubleFrontPath='assets/ui/v174/belde-double-pack-front.webp';
const backPath='assets/ui/v174/belde-pack-back.webp';
const framePath=i=>`assets/ui/v174/frames/pack-frame-${String(i).padStart(2,'0')}.webp`;
function load(src){
 if(!imageCache.has(src)){const im=new Image();im.decoding='async';im.src=src;imageCache.set(src,im);}
 return imageCache.get(src);
}
function fit(ctx,im,x,y,w,h,alpha=1){
 if(!im?.complete||!im.naturalWidth)return;
 const s=Math.min(w/im.naturalWidth,h/im.naturalHeight),dw=im.naturalWidth*s,dh=im.naturalHeight*s;
 ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
}
function backdrop(ctx,glow='#d9b66c',strength=.08){
 ctx.fillStyle='#080a14';ctx.fillRect(0,0,W,H);
 const g=ctx.createRadialGradient(W/2,H*.48,8,W/2,H*.48,190);
 g.addColorStop(0,`${glow}${Math.round(strength*255).toString(16).padStart(2,'0')}`);g.addColorStop(1,'#080a1400');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function rarityGlow(r){return ({common:'#aeb6c4',epic:'#b58aff',legendary:'#f2c65f',mythic:'#f7f8ff',magic:'#63aaff'})[r]||'#d9b66c';}
export function packCanvas(src,kind='regular'){
 const el=document.createElement('canvas');el.width=W*DPR;el.height=H*DPR;el.className='pack-canvas174';el.setAttribute('aria-hidden','true');
 const ctx=el.getContext('2d');ctx.scale(DPR,DPR);
 const front=load(kind==='double'?doubleFrontPath:frontPath),back=load(backPath),frames=Array.from({length:12},(_,i)=>load(framePath(i)));
 let last=['front',0,1,'common'];
 const aliveImages=[front,back,...frames];
 const drawFront=()=>{ctx.save();ctx.shadowColor='#d8a94d66';ctx.shadowBlur=22;fit(ctx,front,38,4,224,360);ctx.restore();};
 const drawBack=()=>{ctx.save();ctx.shadowColor='#d8a94d55';ctx.shadowBlur=20;fit(ctx,back,38,4,224,360);ctx.restore();};
 const drawFrame=(i,alpha=1,scale=1,dy=0)=>{
  const im=frames[Math.max(0,Math.min(11,Math.round(i)))];if(!im?.complete||!im.naturalWidth)return;
  ctx.save();ctx.globalAlpha=alpha;const w=300*scale,h=300*scale;ctx.drawImage(im,(W-w)/2,35+dy+(300-h)/2,w,h);ctx.restore();
 };
 const blendFrames=(value,first,last,alpha=1)=>{
  const pos=clamp(value)*(last-first),a=Math.floor(pos),f=pos-a;
  drawFrame(first+a,alpha*(1-f));drawFrame(Math.min(last,first+a+1),alpha*f);
 };
 function draw(mode='front',p=0,count=1,best='common'){
  last=[mode,p,count,best];ctx.clearRect(0,0,W,H);const glow=rarityGlow(best);
  backdrop(ctx,mode==='sort'?glow:'#d9b66c',mode==='sort'?.17:.07);
  if(mode==='front'){drawFront();}
  else if(mode==='flip'){
   const q=ease(clamp(p));blendFrames(q,0,3);
   const shimmer=ctx.createLinearGradient(55,80,245,300);shimmer.addColorStop(0,'#fff0');shimmer.addColorStop(.5,'#fff7');shimmer.addColorStop(1,'#fff0');ctx.fillStyle=shimmer;ctx.globalAlpha=Math.sin(q*Math.PI)*.18;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
  }
  else if(mode==='back'){
   drawBack();const q=clamp(p);if(q>0){blendFrames(q,4,5,.12+q*.88);ctx.save();ctx.strokeStyle='#ffe39a';ctx.lineWidth=1.5+q*2;ctx.shadowColor='#ffc95b';ctx.shadowBlur=8;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(W/2,44);ctx.lineTo(W/2,44+q*278);ctx.stroke();ctx.restore();}
  }
  else if(mode==='torn'){blendFrames(1,5,6);}
  else if(mode==='pull'){
   const q=ease(clamp(p));blendFrames(q,6,8);if(q>.55){ctx.save();ctx.globalAlpha=(q-.55)*.9;ctx.fillStyle=glow;ctx.shadowColor=glow;ctx.shadowBlur=24;ctx.beginPath();ctx.ellipse(W/2,215,78,90,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  }
  else if(mode==='sort'){
   const q=ease(clamp(p));const g=ctx.createRadialGradient(W/2,H*.52,4,W/2,H*.52,175);g.addColorStop(0,glow+'55');g.addColorStop(1,glow+'00');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);blendFrames(q,8,11);
   // Subtle sparkle sweep to make the automatic shuffle feel deliberate.
   const sx=-40+q*380;ctx.save();ctx.globalAlpha=.22;ctx.strokeStyle=glow;ctx.lineWidth=2;ctx.shadowColor=glow;ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(sx,75);ctx.lineTo(sx-35,290);ctx.stroke();ctx.restore();
  }
  else {drawFront();}
 }
 for(const im of aliveImages)im.addEventListener('load',()=>draw(...last),{once:true});
 draw();return {el,draw};
}
export function animateFrames(ms,paint,done,alive=()=>true){
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduce){paint(1);if(alive())done?.();return;}
 const start=performance.now(),fps=30,total=Math.max(2,Math.round(ms*fps/1000));let previous=-1;
 function tick(now){if(!alive())return;const frame=Math.min(total,Math.floor((now-start)/ms*total));if(frame!==previous){previous=frame;paint(frame/total);}if(frame<total)requestAnimationFrame(tick);else if(alive())done?.();}
 requestAnimationFrame(tick);
}
