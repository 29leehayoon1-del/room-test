export const LIMIT=5;
export const DEFAULT_IDS=['knight','promise2','promise3','sniper','spear'];
export const IDS=['knight','promise2','promise3','sniper','spear','sheepherder','looter','promise1'];
export function unlockedIds(access=false,allAccess=false){return allAccess?[...IDS]:[...DEFAULT_IDS,...(access?['promise1']:[])];}
export function normalize(ids,access=false,allAccess=false){
  const unlocked=new Set(unlockedIds(access,allAccess));
  const picked=Array.isArray(ids)?[...new Set(ids.filter(id=>unlocked.has(id)))].slice(0,LIMIT):[];
  const seed=[...picked];
  for(const id of unlockedIds(access,allAccess)) if(seed.length<LIMIT && !seed.includes(id)) seed.push(id);
  return seed.slice(0,LIMIT);
}
export const access=()=>document.documentElement.dataset.promiseAccess==='true';
export const allAccess=()=>document.documentElement.dataset.allUnitAccess==='true';
export const isUnlocked=id=>unlockedIds(access(),allAccess()).includes(id);
const key=()=> 'sa-loadout-v123:'+(document.documentElement.dataset.loadoutUid||'guest');
const sessionLoadouts=new Map();
export function readLoadout(){const k=key();let raw=sessionLoadouts.get(k)??null;try{const saved=localStorage.getItem(k);if(saved!==null)raw=JSON.parse(saved);}catch{}return normalize(raw,access(),allAccess());}
export function writeLoadout(ids){const value=normalize(ids,access(),allAccess()),k=key();sessionLoadouts.set(k,value);try{localStorage.setItem(k,JSON.stringify(value));}catch{}return value;}
