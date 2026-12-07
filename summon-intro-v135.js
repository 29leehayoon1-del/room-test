// Image-sequence renderer, isolated from combat logic. Ten displayed images at 10 Hz.
const ROOT='assets/units/v135/summon/';
export const FPS=10, FRAME_COUNT=10, DURATION_MS=1000;
const seq=(count,fn)=>Array.from({length:count},(_,i)=>fn(i));
const pick=(path,indices)=>indices.map(path);
const p1=i=>`assets/units/v61/p1-stand-${i}.webp`;
const p2=i=>`assets/units/v63/p2-walk-${i}.webp`;
const p3=i=>`assets/units/v60/p3-equip-${i}.webp`;
const sni=i=>`assets/units/sniper-v33-${String(i).padStart(2,'0')}.webp`;
const north=i=>`assets/units/knight-north-${String(i).padStart(2,'0')}.webp`;
const tempest=i=>`assets/units/rimuru-${String(i).padStart(2,'0')}.webp`;
const sheep=i=>`assets/units/v90/sheep-transform-${String(i).padStart(2,'0')}.webp`;
const atlas=(url,i,w=192,h=w,cols=8)=>({url,i,w,h,cols});
const looter=i=>atlas('assets/units/v128/looter/kneel-atlas.webp',i);
const spear=i=>atlas('assets/units/v121/spear/recharge-60.webp',i);
const epath=(type,i)=>{const prefix={goblin:'goblin',guard:'goblin',warrior:'goblin-warrior',summoner:'goblin-summoner',greed:'greed-v25',dragon:'dragon',stormboss:'warlord-v25'}[type];return type.endsWith('demon')?`assets/units/v76/${type}-${String(i).padStart(2,'0')}.webp`:type==='roarboss'?`assets/units/v70/roarboss-${String(i).padStart(2,'0')}.webp`:`assets/monsters/${prefix}-${String(i).padStart(2,'0')}.webp${type==='dragon'?'?v=13':type==='warrior'&&(i===6||i===7)?'?v=11':''}`;};
const water=(type,i)=>`assets/units/${type}-v40-${i}.webp`;
// The last frame always comes from the real idle renderer, not a guessed or restyled character.
// For the earlier nine frames, use new drawn Knight poses and established character artwork.
export const PROFILES=Object.freeze({
 knight:seq(9,i=>ROOT+'knight-pose-'+i+'.webp'),
 promise1:pick(p1,[23,21,18,15,12,9,6,3,0]),
 promise2:pick(p2,[4,9,14,19,24,29,34,39,44]),
 promise3:pick(p3,[0,2,5,7,10,12,15,17,20]),
 sniper:pick(sni,[0,0,1,1,2,2,3,3,4]),
 spear:pick(spear,[0,9,18,27,36,45,54,63,71]),
 looter:pick(looter,[55,49,42,35,28,21,14,7,0]),
 sheepherder:pick(sheep,[8,7,6,5,4,3,2,1,0]),
 'tempest-assassin':pick(tempest,[0,1,2,3,0,1,2,3,0]),
 'tempest-ranged':pick(tempest,[16,17,18,19,16,17,18,19,20]),
 'tempest-heal':pick(tempest,[12,13,14,15,14,13,12,13,12]),
 waterqueen:pick(i=>`assets/units/tideweaver-v43-n-${i===4?'hover':i}.webp`,[0,1,2,3,2,1,0,4,4]),
 leopard:pick(i=>water('leopard',i),[0,1,2,3,2,1,2,1,0]),
 tiger:pick(i=>water('tiger',i),[1,2,3,2,1,0,3,1,0]),
 waterdragon:pick(i=>water('waterdragon',i),[0,1,2,3,0,1,2,3,0]),
 goblin:pick(i=>epath('goblin',i),[4,5,6,7,4,5,6,7,0]),
 guard:pick(i=>epath('guard',i),[7,6,5,4,3,2,1,2,0]),
 warrior:pick(i=>epath('warrior',i),[4,5,6,7,4,5,6,7,0]),
 summoner:pick(i=>epath('summoner',i),[0,1,2,3,2,3,2,1,0]),
 greed:pick(i=>epath('greed',i),[0,1,2,3,2,3,2,1,0]),
 dragon:pick(i=>epath('dragon',i),[0,1,2,3,2,1,0,1,0]),
 stormboss:pick(i=>epath('stormboss',i),[73,77,81,85,89,93,97,101,0]),
 roarboss:pick(i=>epath('roarboss',i),[1,4,7,10,13,16,19,22,0]),
 shadowdemon:pick(i=>epath('shadowdemon',i),[0,1,2,3,0,1,2,3,0]),
 blooddemon:pick(i=>epath('blooddemon',i),[4,5,6,7,6,5,4,1,0])
});
export const profileKey=a=>a?.unitId==='tempest'?'tempest-'+(['ranged','heal'].includes(a.form)?a.form:'assassin'):a?.unitId||a?.type;
export function allyKey(a,wave){
 if(!a?.unitId||a.unitId.startsWith('recruit-'))return null;
 if(['promise1','tempest','waterqueen','looter'].includes(a.unitId))return 'once:'+a.owner+':'+a.unitId;
 if(['leopard','tiger','waterdragon'].includes(a.unitId))return 'spirit:'+wave+':'+a.id;
 if(a.linkKey)return 'piece:'+a.owner+':'+a.linkKey;
 // Compatibility with old clients lacking a stable board key: no repeated cycles by cell.
 return Number.isInteger(a.cell)?'legacy:'+a.owner+':'+a.unitId+':'+a.cell:null;
}
export const enemyKey=(wave,i)=>`enemy:${wave}:${i}`;
export function createIntroLedger(){
 const seen=new Set(),active=new Map();
 return {reset(){seen.clear();active.clear();},frame(key,now,{eligible=true,off=false,phase='prep',ready=true,hold=false}={}){
  if(!key)return null;
  if(!eligible||off){seen.add(key);active.delete(key);return null;}
  if(hold&&!seen.has(key))return null;
  if(!seen.has(key)&&ready){seen.add(key);active.set(key,{start:now,phase});}
  const entry=active.get(key);if(!entry)return null;
  const age=Math.max(0,now-entry.start);
  if(entry.phase!==phase||age>=DURATION_MS){active.delete(key);return null;}
  return Math.min(FRAME_COUNT-1,Math.floor(age/(1000/FPS)));
 },has:key=>seen.has(key)};
}
const urlOf=src=>typeof src==='string'?src:src?.url;
const imageCache=new Map();
function imageFor(url){if(!url)return null;let im=imageCache.get(url);if(!im){im=new Image();im.decoding='async';im.src=url;imageCache.set(url,im);}return im;}
const loaded=im=>!!(im?.complete&&im.naturalWidth);
export function preloadIntro(key){if(!PROFILES[key])return;imageFor(ROOT+key+'-fx.webp');for(const src of PROFILES[key])imageFor(urlOf(src));}
function drawContained(ctx,src,w,h){const scale=Math.min(w/src.width,h/src.height),dw=src.width*scale,dh=src.height*scale;ctx.drawImage(src,(w-dw)/2,(h-dh)/2,dw,dh);}
function drawPose(ctx,desc,w,h){const im=imageFor(urlOf(desc));if(!loaded(im))return false;
 if(typeof desc==='string'){drawContained(ctx,im,w,h);return true;}
 const {i,w:sw,h:sh,cols}=desc;ctx.drawImage(im,(i%cols)*sw,Math.floor(i/cols)*sh,sw,sh,0,0,w,h);return true;
}
const liveArt=n=>[n.lootCanvas,n.spearCanvas,n.canvas,n.img].find(el=>el&&!el.hidden&&(el.tagName==='CANVAS'||loaded(el)));
function restore(n){if(!n.intro135)return;for(const [art,visibility] of n.intro135.hidden)art.style.visibility=visibility;n.intro135.root.remove();delete n.intro135;}
function ensure(n){if(n.intro135)return n.intro135;const root=document.createElement('div');root.className='summon-intro135';root.setAttribute('aria-hidden','true');const body=document.createElement('canvas'),fx=document.createElement('canvas');body.width=body.height=fx.width=fx.height=192;body.className='summon-body135';fx.className='summon-effect135';root.append(body,fx);n.el.append(root);return n.intro135={root,body,fx,hidden:new Map(),last:-1};}
export function createSummonRenderer(){const ledger=createIntroLedger();const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 return {reset(){ledger.reset();},paint(n,actor,now,{wave,prep,enemy=false,index=0,off=false,hold=false}={}){
  const key=enemy?enemyKey(wave,index):allyKey(actor,wave),profile=profileKey(actor);if(!key||!PROFILES[profile]){restore(n);return;}
  const disabled=off||!!reduced?.matches||document.hidden;const fxImage=imageFor(ROOT+profile+'-fx.webp');
  if(!disabled&&!ledger.has(key))preloadIntro(profile);
  // Effects off consumes the birth rather than delaying it until effects are enabled.
  const frame=ledger.frame(key,now,{eligible:!enemy||prep,off:disabled,phase:prep?'prep':'combat',ready:loaded(fxImage),hold});
  if(frame===null||frame===FRAME_COUNT-1){restore(n);return;}
  const live=liveArt(n);if(!live){restore(n);return;}
  const state=ensure(n);if(state.last!==frame){const ctx=state.body.getContext('2d'),ef=state.fx.getContext('2d');ctx.clearRect(0,0,192,192);ef.clearRect(0,0,192,192);ctx.imageSmoothingQuality='high';
   if(!drawPose(ctx,PROFILES[profile][frame],192,192))drawContained(ctx,live,192,192);
   ef.drawImage(fxImage,(frame%5)*192,Math.floor(frame/5)*192,192,192,0,0,192,192);state.last=frame;
  }
  for(const art of [n.img,n.canvas,n.spearCanvas,n.lootCanvas])if(art&&!state.hidden.has(art)){state.hidden.set(art,art.style.visibility);art.style.visibility='hidden';}
 },finish:restore};
}
