import {gradesFor} from './card-profile-v144.js';
export const LIMIT=5;
export const DEFAULT_IDS=['knight','promise2','promise3','sniper','spear'];
export const IDS=['knight','promise2','promise3','sniper','spear','sheepherder','looter','promise1'];
export function unlockedIds(access=false,allAccess=false,grades={}){return allAccess?[...IDS]:[...new Set([...DEFAULT_IDS,...IDS.filter(id=>id!=='promise1'&&grades[id]),...(access||grades.promise1?['promise1']:[])])];}
export function normalize(ids,access=false,allAccess=false,grades={}){
  const unlocked=new Set(unlockedIds(access,allAccess,grades));
  const picked=Array.isArray(ids)?[...new Set(ids.filter(id=>unlocked.has(id)))].slice(0,LIMIT):[];
  const seed=[...picked];
  for(const id of unlockedIds(access,allAccess,grades)) if(seed.length<LIMIT && !seed.includes(id)) seed.push(id);
  return seed.slice(0,LIMIT);
}
export const access=()=>document.documentElement.dataset.promiseAccess==='true';
export const allAccess=()=>document.documentElement.dataset.allUnitAccess==='true';
export const isUnlocked=id=>unlockedIds(access(),allAccess(),gradesFor()).includes(id);
const key=()=> 'sa-loadout-v123:'+(document.documentElement.dataset.loadoutUid||'guest');
const sessionLoadouts=new Map();
export function readLoadout(){const k=key();let raw=sessionLoadouts.get(k)??null;try{const saved=localStorage.getItem(k);if(saved!==null)raw=JSON.parse(saved);}catch{}return normalize(raw,access(),allAccess(),gradesFor());}
export function writeLoadout(ids){const value=normalize(ids,access(),allAccess(),gradesFor()),k=key();sessionLoadouts.set(k,value);try{localStorage.setItem(k,JSON.stringify(value));}catch{}return value;}
