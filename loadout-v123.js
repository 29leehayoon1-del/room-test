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
export function readLoadout(){let raw=null;try{raw=JSON.parse(localStorage.getItem(key())||'null');}catch{}return normalize(raw,access(),allAccess());}
export function writeLoadout(ids){const value=normalize(ids,access(),allAccess());try{localStorage.setItem(key(),JSON.stringify(value));}catch{}return value;}
