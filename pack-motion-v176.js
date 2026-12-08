// Belde Tower pack renderer: one clear horizontal top-seal tear, then cards emerge.
const W=300,H=370,DPR=2;
const PX=38,PY=4,PW=224,PH=360,STRIP=PH*.17;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const imageCache=new Map();
const frontPath='assets/ui/v174/belde-pack-front.webp';
const doubleFrontPath='assets/ui/v174/belde-double-pack-front.webp';
function load(src){
 if(!imageCache.has(src)){const im=new Image();im.decoding='async';im.src=src;imageCache.set(src,im);}
 return imageCache.get(src);
}
function bounds(im){
 if(!im?.naturalWidth)return {x:PX,y:PY,w:PW,h:PH,scale:1};
 const scale=Math.min(PW/im.naturalWidth,PH/im.naturalHeight),w=im.naturalWidth*scale,h=im.naturalHeight*scale;
 return {x:PX+(PW-w)/2,y:PY+(PH-h)/2,w,h,scale};
}
function fit(ctx,im,alpha=1){
 if(!im?.complete||!im.naturalWidth)return;
 const b=bounds(im);ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,b.x,b.y,b.w,b.h);ctx.restore();
}
function backdrop(ctx,glow='#d9b66c',strength=.08){
 ctx.fillStyle='#080a14';ctx.fillRect(0,0,W,H);
 const g=ctx.createRadialGradient(W/2,H*.48,8,W/2,H*.48,190);
 g.addColorStop(0,glow+Math.round(strength*255).toString(16).padStart(2,'0'));g.addColorStop(1,'#080a1400');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function rarityGlow(r){return ({common:'#aeb6c4',epic:'#b58aff',legendary:'#f2c65f',mythic:'#f7f8ff',magic:'#63aaff'})[r]||'#d9b66c';}
function seamY(x){return PY+STRIP+Math.sin(x*.15)*1.6+Math.sin(x*.37)*.9;}
function traceSeam(ctx,endX){
 ctx.beginPath();ctx.moveTo(PX,seamY(PX));
 for(let x=PX+6;x<=endX;x+=6)ctx.lineTo(x,seamY(x));
 if(endX>PX)ctx.lineTo(endX,seamY(endX));
}
function rounded(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);
}
function cardBack(ctx,cx,top,w=76,h=112,angle=0,alpha=1){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(cx,top);ctx.rotate(angle);
 rounded(ctx,-w/2,0,w,h,8);ctx.shadowColor='#000a';ctx.shadowBlur=12;ctx.shadowOffsetY=5;
 const g=ctx.createLinearGradient(-w/2,0,w/2,h);g.addColorStop(0,'#514078');g.addColorStop(.5,'#24203d');g.addColorStop(1,'#111b35');
 ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#d7b56e';ctx.lineWidth=2;ctx.stroke();
 rounded(ctx,-w/2+6,6,w-12,h-12,5);ctx.strokeStyle='#d7b56e99';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#e9d19a';ctx.font='bold 32px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('B',0,h*.49);
 ctx.restore();
}
function drawFront(ctx,im,fallback){
 const use=im?.complete&&im.naturalWidth?im:fallback;
 ctx.save();ctx.shadowColor='#d8a94d77';ctx.shadowBlur=22;fit(ctx,use);ctx.restore();
}
function drawTearPreview(ctx,im,fallback,p){
 drawFront(ctx,im,fallback);
 const progress=clamp(p/.28),end=PX+PW*progress;
 if(progress<=0)return;
 ctx.save();traceSeam(ctx,end);ctx.strokeStyle='#fff0bf';ctx.lineWidth=2.4;ctx.shadowColor='#ffc95b';ctx.shadowBlur=9;ctx.stroke();
 ctx.save();ctx.beginPath();ctx.arc(end,seamY(end),3.2,0,Math.PI*2);ctx.fillStyle='#fff3c1';ctx.shadowColor='#ffd36b';ctx.shadowBlur=12;ctx.fill();ctx.restore();
 for(let i=0;i<3;i++){const sx=end-12+i*6,sy=seamY(end)-8-(i%2)*6;ctx.fillStyle='#fff0b0';ctx.globalAlpha=.75;ctx.fillRect(sx,sy,2,2);}
 ctx.restore();
}
function drawOpened(ctx,im,fallback,p,count){
 const q=ease(p),use=im?.complete&&im.naturalWidth?im:fallback,b= bounds(use),hinge=PY+STRIP,cx=PX+PW/2;
 // Cards sit behind the foil and gradually rise through the torn opening.
 const n=Math.max(1,Math.min(4,Number(count)||1));
 for(let i=n-1;i>=0;i--){
  const offset=i-(n-1)/2;
  cardBack(ctx,cx+offset*11,hinge+22-q*83+i*3,74,108,offset*.055,.98);
 }
 // Keep the lower pack body intact while the top strip is removed.
 ctx.save();ctx.beginPath();ctx.moveTo(PX,seamY(PX));
 for(let x=PX+6;x<=PX+PW;x+=6)ctx.lineTo(x,seamY(x));
 ctx.lineTo(PX+PW,PY+PH);ctx.lineTo(PX,PY+PH);ctx.closePath();ctx.clip();
 if(use?.complete&&use.naturalWidth)ctx.drawImage(use,b.x,b.y,b.w,b.h);
 ctx.restore();
 // Dark foil interior makes the opening easy to read.
 ctx.save();ctx.beginPath();traceSeam(ctx,PX+PW);ctx.lineTo(PX+PW,hinge+15);ctx.lineTo(PX,hinge+15);ctx.closePath();
 const inside=ctx.createLinearGradient(0,hinge-3,0,hinge+18);inside.addColorStop(0,'#f5dca4');inside.addColorStop(.2,'#2d2538');inside.addColorStop(1,'#090e20');
 ctx.fillStyle=inside;ctx.shadowColor='#e8b95d';ctx.shadowBlur=12;ctx.fill();ctx.restore();
 // Peel the top foil strip upward around the horizontal torn edge.
 ctx.save();ctx.translate(cx,hinge);ctx.rotate(-.12-q*.58);ctx.scale(1,Math.max(.12,1-q*.72));ctx.translate(-cx,-hinge);
 ctx.shadowColor='#000a';ctx.shadowBlur=10;ctx.shadowOffsetY=5;
 if(use?.complete&&use.naturalWidth){
  const sourceH=use.naturalHeight*(STRIP/PH);
  ctx.drawImage(use,0,0,use.naturalWidth,sourceH,b.x,b.y,b.w,STRIP);
 }else{
  const g=ctx.createLinearGradient(PX,PY,PX+PW,PY+STRIP);g.addColorStop(0,'#1b2743');g.addColorStop(.5,'#b49ab4');g.addColorStop(1,'#17223b');
  ctx.fillStyle=g;ctx.fillRect(PX,PY,PW,STRIP);
 }
 ctx.restore();
 // Ragged gold tear edge and foil glints.
 ctx.save();traceSeam(ctx,PX+PW);ctx.strokeStyle='#f7d58d';ctx.lineWidth=2.2;ctx.shadowColor='#ffd36b';ctx.shadowBlur=8;ctx.stroke();
 ctx.beginPath();ctx.moveTo(PX,hinge+2);ctx.lineTo(PX+PW,hinge+2);ctx.strokeStyle='#fff0c1aa';ctx.lineWidth=1;ctx.stroke();ctx.restore();
}
export function packCanvas(src,kind='regular'){
 const el=document.createElement('canvas');el.width=W*DPR;el.height=H*DPR;el.className='pack-canvas176';el.setAttribute('aria-hidden','true');
 const ctx=el.getContext('2d');ctx.scale(DPR,DPR);
 const front=load(kind==='double'?doubleFrontPath:frontPath),fallback=load(src);
 let last=['front',0,1,'common'];
 function draw(mode='front',p=0,count=1,best='common'){
  last=[mode,p,count,best];ctx.clearRect(0,0,W,H);const glow=rarityGlow(best);
  backdrop(ctx,mode==='sort'?glow:'#d9b66c',mode==='sort'?.18:.07);
  if(mode==='front')drawFront(ctx,front,fallback);
  else if(mode==='tear-top'){
   const q=clamp(p);if(q<=.28)drawTearPreview(ctx,front,fallback,q);
   else drawOpened(ctx,front,fallback,(q-.28)/.72,count);
  }else if(mode==='open-top')drawOpened(ctx,front,fallback,1,count);
  else if(mode==='sort'){
   const q=ease(p);drawOpened(ctx,front,fallback,1,count);
   const n=Math.max(1,Math.min(4,Number(count)||1));
   for(let i=n-1;i>=0;i--){const offset=i-(n-1)/2;cardBack(ctx,W/2+offset*16,PY+STRIP-65-q*30+i*4,82,118,offset*.08,(.55+q*.45));}
   const sx=-40+q*380;ctx.save();ctx.globalAlpha=.24;ctx.strokeStyle=glow;ctx.lineWidth=2;ctx.shadowColor=glow;ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(sx,75);ctx.lineTo(sx-35,290);ctx.stroke();ctx.restore();
  }else drawFront(ctx,front,fallback);
 }
 for(const im of [front,fallback])im.addEventListener('load',()=>draw(...last),{once:true});
 draw();return {el,draw};
}
export function animateFrames(ms,paint,done,alive=()=>true){
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduce){paint(1);if(alive())done?.();return;}
 const start=performance.now(),fps=30,total=Math.max(2,Math.round(ms*fps/1000));let previous=-1;
 function tick(now){if(!alive())return;const frame=Math.min(total,Math.floor((now-start)/ms*total));if(frame!==previous){previous=frame;paint(frame/total);}if(frame<total)requestAnimationFrame(tick);else if(alive())done?.();}
 requestAnimationFrame(tick);
}
