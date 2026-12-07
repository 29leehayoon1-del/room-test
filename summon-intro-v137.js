// Approved production-art bitmap atlases: ten distinct source images, no live sprite transforms.
const ROOT='assets/units/v137/summon/';
export const FPS=10, FRAME_COUNT=10, DURATION_MS=1000;
export const PROFILES=Object.freeze(Object.fromEntries(['blooddemon', 'dragon', 'goblin', 'greed', 'guard', 'knight', 'leopard', 'looter', 'promise1', 'promise2', 'promise3', 'roarboss', 'shadowdemon', 'sheepherder', 'sniper', 'spear', 'stormboss', 'summoner', 'tempest-assassin', 'tempest-heal', 'tempest-ranged', 'tiger', 'warrior', 'waterdragon', 'waterqueen'].map(key=>[key,ROOT+key+'.webp'])));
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

const cache=new Map();
function imageFor(profile){const path=PROFILES[profile];if(!path)return null;let im=cache.get(path);if(!im){im=new Image();im.decoding='async';im.src=path;cache.set(path,im);}return im;}
const loaded=im=>!!(im?.complete&&im.naturalWidth===960&&im.naturalHeight===384);
export function preloadIntro(key){if(PROFILES[key])imageFor(key);}
function restore(n){if(!n.intro137)return;for(const [art,v] of n.intro137.hidden)art.style.visibility=v;n.intro137.root.remove();n.el.classList.remove('summon-playing137');delete n.intro137;}
function ensure(n){if(n.intro137)return n.intro137;const root=document.createElement('div');root.className='summon-intro137';root.setAttribute('aria-hidden','true');const canvas=document.createElement('canvas');canvas.width=canvas.height=192;root.append(canvas);n.el.append(root);n.el.classList.add('summon-playing137');return n.intro137={root,canvas,hidden:new Map(),last:-1};}
export function createSummonRenderer(){const ledger=createIntroLedger();const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');return {reset(){ledger.reset();},paint(n,actor,now,{wave,prep,enemy=false,index=0,off=false,hold=false}={}){
 const key=enemy?enemyKey(wave,index):allyKey(actor,wave),profile=profileKey(actor);if(!key||!PROFILES[profile]){restore(n);return;}
 const disabled=off||!!reduced?.matches||document.hidden,im=imageFor(profile);
 const frame=ledger.frame(key,now,{eligible:!enemy||prep,off:disabled,phase:prep?'prep':'combat',ready:loaded(im),hold});
 if(frame===null||!loaded(im)){restore(n);return;}
 const s=ensure(n);if(s.last!==frame){const ctx=s.canvas.getContext('2d');ctx.clearRect(0,0,192,192);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im,(frame%5)*192,Math.floor(frame/5)*192,192,192,0,0,192,192);s.last=frame;}
 for(const art of [n.img,n.canvas,n.spearCanvas,n.lootCanvas])if(art&&!s.hidden.has(art)){s.hidden.set(art,art.style.visibility);art.style.visibility='hidden';}
 },finish:restore};}
