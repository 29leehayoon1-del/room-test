// Entrances use original battlefield art, not concept-sheet character substitutes.
// Two new pose sheets (knight and shield master) were cleaned from generated artwork.
const ROOT='assets/units/v138/summon/';
export const FPS=10, FRAME_COUNT=10, DURATION_MS=1000;
const range=(prefix,indices,suffix='.webp')=>indices.map(i=>({url:prefix+String(i)+suffix}));
const padRange=(prefix,indices)=>indices.map(i=>({url:prefix+String(i).padStart(2,'0')+'.webp'}));
const atlas=(url,indices,cell=192,cols=8)=>indices.map(i=>({url,cell,cols,i}));
const gen=key=>atlas(ROOT+key+'-poses.webp',[0,1,2,3,4,5,6,7,8],256,5);
const p1=range('assets/units/v61/p1-stand-',[23,20,17,14,11,8,5,2,0]);
const water=(key,kind,idx)=>padRange('assets/units/v49/'+key+'-'+kind+'-',idx);
const enemy=(key,idx)=>padRange('assets/monsters/'+key+'-',idx);
const demon=key=>atlas('assets/units/v76/'+key+'-walk.webp',[29,26,23,20,17,14,10,6,0],256);
const repeat=(d,n=9)=>Array.from({length:n},()=>d);
const looterRoot='assets/units/v127/looter/';
// Looter searches facing the player in the established game model. Enter facing north,
// then turn using its original authored return animation, ending on the existing idle.
const looter=[...atlas(looterRoot+'turn-atlas.webp',[38,39,40,41],192),...atlas(looterRoot+'return-atlas.webp',[0,10,20,30,41],192)];
const profiles={
 knight:gen('knight'),promise2:gen('promise2'),promise1:p1,
 promise3:range('assets/units/v60/p3-equip-',[0,2,5,8,11,14,17,19,20]),
 sniper:padRange('assets/units/sniper-v33-',[0,1,2,3,4,4,4,4,4]),
 spear:atlas('assets/units/v121/spear/recharge-60.webp',[5,14,23,32,41,50,59,66,71]),
 looter,sheepherder:repeat({url:'assets/units/v90/sheep-human.webp'}),
 'tempest-assassin':range('assets/units/v163/assassin-',[1, 0, 2, 0, 1, 0, 2, 0, 0]),
 'tempest-ranged':range('assets/units/v163/ranged-',[1, 0, 2, 0, 1, 0, 2, 0, 0]),
 'tempest-heal':range('assets/units/v163/heal-',[1, 1, 2, 2, 3, 0, 0, 0, 0]),
 waterqueen:water('waterqueen','idle',[12,15,18,21,0,3,6,3,0]),
 leopard:water('leopard','walk',[21,18,15,12,9,6,3,1,0]),
 tiger:water('tiger','walk',[12,15,18,21,23,18,12,6,0]),
 waterdragon:water('waterdragon','idle',[20,17,14,11,8,5,2,1,0]),
 goblin:enemy('goblin',[4,5,6,7,4,5,3,1,0]),
 guard:enemy('goblin',[7,6,5,4,3,2,1,0,0]),
 warrior:enemy('goblin-warrior',[4,5,6,7,4,5,3,1,0]),
 summoner:enemy('goblin-summoner',[3,2,3,2,1,3,1,0,0]),
 greed:enemy('greed-v25',[3,2,1,0,1,2,3,1,0]),
 dragon:enemy('dragon',[3,2,1,0,1,2,3,1,0]),
 stormboss:enemy('warlord-v25',[49,50,51,53,55,57,59,60,0]),
 roarboss:atlas('assets/units/v72/ravager-motion.webp',[18,20,22,24,4,6,8,2,0],320),
 shadowdemon:demon('shadowdemon'),blooddemon:demon('blooddemon')
};
export const PROFILES=Object.freeze(profiles);
export const profileKey=a=>a?.unitId==='tempest'?'tempest-'+(['ranged','heal'].includes(a.form)?a.form:'assassin'):a?.unitId||a?.type;
export function allyKey(a,wave){
 if(!a?.unitId||a.unitId.startsWith('recruit-'))return null;
 if(['promise1','tempest','waterqueen','looter'].includes(a.unitId))return 'once:'+a.owner+':'+a.unitId;
 if(['leopard','tiger','waterdragon'].includes(a.unitId))return 'spirit:'+wave+':'+a.id;
 if(a.linkKey)return 'piece:'+a.owner+':'+a.linkKey;
 return Number.isInteger(a.cell)?'legacy:'+a.owner+':'+a.unitId+':'+a.cell:null;
}
export const enemyKey=(wave,i)=>`enemy:${wave}:${i}`;
export function createIntroLedger(){
 const seen=new Set(),active=new Map(),waiting=new Map(),skipped=new Set();
 return {
  reset(){seen.clear();active.clear();waiting.clear();skipped.clear();},
  state(key,now,{eligible=true,off=false,phase='prep',ready=true,hold=false,skip=false}={}){
   if(!key)return null;
   if(off){seen.add(key);active.delete(key);waiting.delete(key);skipped.delete(key);return null;}
   if(skip){seen.add(key);skipped.add(key);active.delete(key);waiting.delete(key);return null;}
   if(!eligible){seen.add(key);active.delete(key);waiting.delete(key);return null;}
   if(hold&&!seen.has(key))return null;
   if(!seen.has(key)){
    if(!waiting.has(key))waiting.set(key,now);
    if(!ready)return null;
    seen.add(key);waiting.delete(key);active.set(key,{start:now,phase});
   }
   const entry=active.get(key);if(!entry)return null;
   const age=Math.max(0,now-entry.start);
   if(entry.phase!==phase||age>=DURATION_MS){active.delete(key);return null;}
   return {age,phase:entry.phase};
  },
  has:key=>seen.has(key),
  skipped:key=>skipped.has(key)
 };
}
const images=new Map(), clips=new Map();
function imageFor(url){if(!images.has(url)){const im=new Image();im.decoding='async';im.src=url;images.set(url,im);}return images.get(url);}
const ready=im=>!!(im?.complete&&im.naturalWidth&&im.naturalHeight);
const settled=im=>!!im?.complete;
const pendingClips=new Map();
export function preloadIntro(key){if(!PROFILES[key])return;imageFor(ROOT+key+'-fx.webp');for(const d of PROFILES[key])imageFor(d.url);}
const SIZE=256;
const surface=(w=SIZE,h=SIZE)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function source(ctx,d,dx=0,dy=0,dw=SIZE,dh=SIZE){const im=imageFor(d.url);if(!ready(im))return false;if(d.cell){const x=d.i%d.cols*d.cell,y=Math.floor(d.i/d.cols)*d.cell;if(x+d.cell>im.naturalWidth||y+d.cell>im.naturalHeight)return false;ctx.drawImage(im,x,y,d.cell,d.cell,dx,dy,dw,dh);return true;}const f=Math.min(dw/im.naturalWidth,dh/im.naturalHeight),w=im.naturalWidth*f,h=im.naturalHeight*f;ctx.drawImage(im,dx+(dw-w)/2,dy+(dh-h)/2,w,h);return true;}
const liveArt=n=>[n.lootCanvas,n.spearCanvas,n.canvas,n.img].find(el=>el&&!el.hidden&&(el.tagName==='CANVAS'||ready(el)));
function liveDraw(ctx,el,dx=0,dy=0){const w=el.tagName==='CANVAS'?el.width:el.naturalWidth,h=el.tagName==='CANVAS'?el.height:el.naturalHeight;if(!w||!h)return;const scale=Math.min(SIZE/w,SIZE/h);ctx.drawImage(el,dx+(SIZE-w*scale)/2,dy+(SIZE-h*scale)/2,w*scale,h*scale);}
function bbox(c){const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){if(d[(y*c.width+x)*4+3]<40)continue;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return x1>=0?{x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1}:null;}
function clipFor(profile,art,now){
 if(clips.has(profile))return clips.get(profile);
 const descriptors=PROFILES[profile];if(!art||!descriptors)return null;
 // No large per-frame work: the nine authored poses + final idle are composed once.
 const fx=imageFor(ROOT+profile+'-fx.webp');const ims=descriptors.map(d=>imageFor(d.url));
 if(!pendingClips.has(profile))pendingClips.set(profile,now);
 // Give the authored frames a short loading window, not a permanent eligibility veto.
 if(!settled(fx)||ims.some(im=>!settled(im))&&now-pendingClips.get(profile)<500)return null;
 const idle=surface();liveDraw(idle.getContext('2d'),art);const actual=bbox(idle);if(!actual)return null;
 const generated=profile==='knight'||profile==='promise2';let fit=null;
 if(generated){const ref=surface();if(source(ref.getContext('2d'),{...descriptors[0],i:9})){const b=bbox(ref);if(b){const k=Math.min(1.35,Math.max(.5,actual.h/b.h));fit={k,x:(actual.x0+actual.x1)/2-k*(b.x0+b.x1)/2,y:actual.y1-k*b.y1};}}}
 const sheet=surface(SIZE*5,SIZE*2),ctx=sheet.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 for(let i=0;i<10;i++){
  const x=i%5*SIZE,y=Math.floor(i/5)*SIZE;
  ctx.save();ctx.beginPath();ctx.rect(x,y,SIZE,SIZE);ctx.clip();
  // Subtle extracted illustrated effects beneath the character; no filter or live-body scale.
  if(!generated&&ready(fx)&&i<9){const width=Math.min(SIZE,Math.max(92,actual.w*1.1)),height=width*.72,px=x+(actual.x0+actual.x1)/2-width/2,py=y+Math.min(SIZE-1,actual.y1+2)-height;ctx.drawImage(fx,(i%5)*SIZE,Math.floor(i/5)*SIZE,SIZE,SIZE,px,py,width,height);}
  let drew=false;
  if(i<9){const d=descriptors[i];if(generated&&fit&&i<8){drew=source(ctx,d,x+fit.x,y+fit.y,SIZE*fit.k,SIZE*fit.k);}else if(!generated){drew=source(ctx,d,x,y);} }
  if(!drew)ctx.drawImage(idle,x,y);
  ctx.restore();
 }
 clips.set(profile,sheet);pendingClips.delete(profile);return sheet;
}
function restore(n){const s=n.intro138;if(!s)return;for(const [art,v] of s.hidden)art.style.visibility=v;s.root.remove();n.el.classList.remove('summon-playing138');delete n.intro138;}
function ensure(n){if(n.intro138)return n.intro138;const root=document.createElement('div');root.className='summon-intro138';root.setAttribute('aria-hidden','true');const canvas=surface();root.append(canvas);n.el.append(root);return n.intro138={root,canvas,hidden:new Map(),last:-1};}
export function createSummonRenderer(){const ledger=createIntroLedger();const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');return {reset(){ledger.reset();},paint(n,actor,now,{wave,prep,enemy=false,index=0,off=false,hold=false,elapsed=0}={}){
 const key=enemy?enemyKey(wave,index):allyKey(actor,wave),profile=profileKey(actor);if(!key||!PROFILES[profile]){restore(n);return;}
 const disabled=off||!!reduced?.matches||document.hidden;
 // Deployment time controls spawn placement, never eligibility for a first entrance.
 if(disabled||enemy&&!prep){ledger.state(key,now,{eligible:!enemy||prep,off:disabled});restore(n);return;}
 const phase=prep?'prep':'combat';
 if(ledger.has(key)&&!n.intro138&&!ledger.state(key,now,{phase}))return;
 if(hold&&!ledger.has(key))return;
 const art=liveArt(n);let clip;
 try{clip=clipFor(profile,art,now);}catch(error){console.warn('Summon artwork unavailable',profile,error);ledger.state(key,now,{skip:true});restore(n);return;}
 const state=ledger.state(key,now,{eligible:!enemy||prep,phase,ready:!!clip,hold});
 if(state===null||!clip){restore(n);return;}
 const frameFloat=Math.max(0,Math.min(FRAME_COUNT-1,state.age/(1000/FPS)));
 const frame=Math.floor(frameFloat),frac=Math.min(.999,Math.max(0,frameFloat-frame));
 const s=ensure(n);n.el.classList.add('summon-playing138');
 const ctx=s.canvas.getContext('2d');
 ctx.clearRect(0,0,SIZE,SIZE);
 const drawFrame=(index,alpha=1)=>{if(alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;if(index>=9&&art)liveDraw(ctx,art);else ctx.drawImage(clip,(index%5)*SIZE,Math.floor(index/5)*SIZE,SIZE,SIZE,0,0,SIZE,SIZE);ctx.restore();};
 if(frame===9){drawFrame(9);}else if(profile==='promise2'&&frame===8&&art){drawFrame(frame,1-frac);drawFrame(9,frac);}
 else if(profile==='promise3'){drawFrame(frame,1-frac*.85);drawFrame(Math.min(9,frame+1),frac*.85);}
 else {drawFrame(frame,1-frac);drawFrame(Math.min(9,frame+1),frac);}
 s.last=frameFloat;
 for(const art of [n.img,n.canvas,n.spearCanvas,n.lootCanvas])if(art&&!s.hidden.has(art)){s.hidden.set(art,art.style.visibility);art.style.visibility='hidden';}
 },finish:restore};}
