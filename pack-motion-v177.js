// Belde Tower pack renderer: clean top tear, one card shoots upward, then each actual card is revealed.
const W=300,H=370,DPR=2;
const PX=38,PY=4,PW=224,PH=360,STRIP=PH*.17;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const imageCache=new Map();
const frontPath='assets/ui/v174/belde-pack-front.webp';
const doubleFrontPath='assets/ui/v174/belde-double-pack-front.webp';
const cardBackPath='assets/ui/v177/belde-card-back.webp';
function load(src){
 if(!imageCache.has(src)){const im=new Image();im.decoding='async';im.src=src;imageCache.set(src,im);}
 return imageCache.get(src);
}
function bounds(im){
 if(!im?.naturalWidth)return {x:PX,y:PY,w:PW,h:PH};
 const s=Math.min(PW/im.naturalWidth,PH/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;
 return {x:PX+(PW-w)/2,y:PY+(PH-h)/2,w,h};
}
function seamY(x){return PY+STRIP+Math.sin(x*.15)*1.5+Math.sin(x*.37)*.8;}
function traceSeam(ctx,endX){
 ctx.beginPath();ctx.moveTo(PX,seamY(PX));
 for(let x=PX+5;x<=endX;x+=5)ctx.lineTo(x,seamY(x));
 if(endX>PX)ctx.lineTo(endX,seamY(endX));
}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function backdrop(ctx,glow='#d9b66c',strength=.08){
 ctx.fillStyle='#080a14';ctx.fillRect(0,0,W,H);
 const g=ctx.createRadialGradient(W/2,H*.48,8,W/2,H*.48,190);
 g.addColorStop(0,glow+Math.round(strength*255).toString(16).padStart(2,'0'));g.addColorStop(1,'#080a1400');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function rarityGlow(r){return ({common:'#aeb6c4',epic:'#b58aff',legendary:'#f2c65f',mythic:'#f7f8ff',magic:'#63aaff'})[r]||'#d9b66c';}
function drawFront(ctx,im){
 if(!im?.complete||!im.naturalWidth)return;
 const b=bounds(im);ctx.save();ctx.shadowColor='#d8a94d77';ctx.shadowBlur=22;ctx.drawImage(im,b.x,b.y,b.w,b.h);ctx.restore();
}
function drawPackBody(ctx,im){
 if(!im?.complete||!im.naturalWidth)return;
 const b=bounds(im);
 // The top foil is removed cleanly; retain only the pack body below the torn edge.
 ctx.save();ctx.beginPath();ctx.moveTo(PX,seamY(PX));
 for(let x=PX+5;x<=PX+PW;x+=5)ctx.lineTo(x,seamY(x));
 ctx.lineTo(PX+PW,PY+PH);ctx.lineTo(PX,PY+PH);ctx.closePath();ctx.clip();
 ctx.shadowColor='#0009';ctx.shadowBlur=10;ctx.drawImage(im,b.x,b.y,b.w,b.h);ctx.restore();
 // A dark foil interior sits just behind the torn edge, without a floating diagonal strip.
 ctx.save();ctx.beginPath();traceSeam(ctx,PX+PW);ctx.lineTo(PX+PW,PY+STRIP+13);ctx.lineTo(PX,PY+STRIP+13);ctx.closePath();
 const g=ctx.createLinearGradient(0,PY+STRIP-2,0,PY+STRIP+14);g.addColorStop(0,'#b99458');g.addColorStop(.25,'#292238');g.addColorStop(1,'#090d1b');
 ctx.fillStyle=g;ctx.fill();ctx.restore();
 // Small irregular foil teeth make the opening look torn, not like a drawn slash.
 ctx.save();traceSeam(ctx,PX+PW);ctx.strokeStyle='#d5b778';ctx.lineWidth=1.2;ctx.shadowColor='#d8ad5c';ctx.shadowBlur=3;ctx.stroke();ctx.restore();
}
function drawTearPreview(ctx,im,p){
 drawFront(ctx,im);
 const q=clamp(p),end=PX+PW*q;
 if(q<=0)return;
 ctx.save();traceSeam(ctx,end);ctx.strokeStyle='#f5d58e';ctx.lineWidth=2;ctx.shadowColor='#ffc95b';ctx.shadowBlur=7;ctx.stroke();
 ctx.beginPath();ctx.arc(end,seamY(end),2.8,0,Math.PI*2);ctx.fillStyle='#fff0bd';ctx.shadowColor='#ffd36b';ctx.shadowBlur=9;ctx.fill();ctx.restore();
}
function drawTopFlap(ctx,im,p){
 if(!im?.complete||!im.naturalWidth)return;
 const b=bounds(im),q=ease(p),sourceH=im.naturalHeight*(STRIP/PH);
 const rise=q*145,alpha=1-clamp((q-.52)/.48);
 if(alpha<=0)return;
 ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor='#0009';ctx.shadowBlur=8;ctx.drawImage(im,0,0,im.naturalWidth,sourceH,b.x,b.y-rise,b.w,STRIP);ctx.restore();
}
function drawCardBack(ctx,art,cx,top,w=148,h=198){
 ctx.save();ctx.translate(cx,top);
 if(art?.complete&&art.naturalWidth){
  ctx.shadowColor='#e7bd65aa';ctx.shadowBlur=20;ctx.shadowOffsetY=8;
  ctx.drawImage(art,-w/2,0,w,h);
  ctx.restore();return;
 }
 // Temporary fallback while the generated WebP loads.
 rounded(ctx,-w/2,0,w,h,10);ctx.shadowColor='#000b';ctx.shadowBlur=18;ctx.shadowOffsetY=7;
 const g=ctx.createLinearGradient(-w/2,0,w/2,h);g.addColorStop(0,'#58467e');g.addColorStop(.48,'#25213e');g.addColorStop(1,'#111a31');
 ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#e3c47d';ctx.lineWidth=2.5;ctx.stroke();
 rounded(ctx,-w/2+8,8,w-16,h-16,6);ctx.strokeStyle='#d7b56e99';ctx.lineWidth=1;ctx.stroke();
 ctx.beginPath();ctx.moveTo(0,h*.25);ctx.lineTo(w*.2,h*.48);ctx.lineTo(0,h*.74);ctx.lineTo(-w*.2,h*.48);ctx.closePath();
 const gold=ctx.createLinearGradient(0,h*.25,0,h*.74);gold.addColorStop(0,'#fff0bd');gold.addColorStop(.5,'#d4a64e');gold.addColorStop(1,'#fff0bd');
 ctx.fillStyle=gold;ctx.shadowColor='#f2c86f';ctx.shadowBlur=12;ctx.fill();ctx.restore();
}
function drawOpened(ctx,im,back,p=0){
 drawPackBody(ctx,im);
 // During the short wait for the server, show just the top of a single card inside the opening.
 const q=ease(p),top=PY+STRIP+74-q*104;
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,PY+STRIP+3);ctx.clip();drawCardBack(ctx,back,W/2,top,148,198);ctx.restore();
}
function drawShoot(ctx,im,back,p){
 const q=ease(p);
 drawPackBody(ctx,im);
 // One aligned card rises from the pack. No fan, no staggered duplicates, no diagonal streak.
 const top=PY+STRIP+86-q*112;
 drawCardBack(ctx,back,W/2,top,154,206);
 // A soft vertical glow follows the card out of the opening.
 ctx.save();const glow=ctx.createLinearGradient(W/2,PY+STRIP-12,W/2,PY+STRIP+90);
 glow.addColorStop(0,'#f5d58e00');glow.addColorStop(.55,'#f5d58e22');glow.addColorStop(1,'#f5d58e00');
 ctx.fillStyle=glow;ctx.fillRect(W/2-34,PY+STRIP-12,68,100);ctx.restore();
}
export function packCanvas(src,kind='regular'){
 const el=document.createElement('canvas');el.width=W*DPR;el.height=H*DPR;el.className='pack-canvas176';el.setAttribute('aria-hidden','true');
 const ctx=el.getContext('2d');ctx.scale(DPR,DPR);
 const front=load(kind==='double'?doubleFrontPath:frontPath),fallback=load(src),back=load(cardBackPath);
 let last=['front',0,1,'common'];
 const current=()=>front?.complete&&front.naturalWidth?front:fallback;
 function draw(mode='front',p=0,count=1,best='common'){
  last=[mode,p,count,best];ctx.clearRect(0,0,W,H);const glow=rarityGlow(best);
  backdrop(ctx,mode==='shoot'?glow:'#d9b66c',mode==='shoot'?.16:.07);
  const im=current();
  if(mode==='front')drawFront(ctx,im);
  else if(mode==='tear-top'){
   const q=clamp(p);
   if(q<=.34)drawTearPreview(ctx,im,q/.34);
   else {drawPackBody(ctx,im);drawTopFlap(ctx,im,(q-.34)/.66);}
  }else if(mode==='open-top')drawOpened(ctx,im,back,.84);
  else if(mode==='shoot')drawShoot(ctx,im,back,p);
  else drawFront(ctx,im);
 }
 for(const im of [front,fallback,back])im.addEventListener('load',()=>draw(...last),{once:true});
 draw();return {el,draw};
}
export function animateFrames(ms,paint,done,alive=()=>true){
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduce){paint(1);if(alive())done?.();return;}
 const start=performance.now(),fps=30,total=Math.max(2,Math.round(ms*fps/1000));let previous=-1;
 function tick(now){if(!alive())return;const frame=Math.min(total,Math.floor((now-start)/ms*total));if(frame!==previous){previous=frame;paint(frame/total);}if(frame<total)requestAnimationFrame(tick);else if(alive())done?.();}
 requestAnimationFrame(tick);
}
