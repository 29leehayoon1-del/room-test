export const LIMIT=5;
export const IDS=['knight','sniper','promise2','promise3','sheepherder','promise1','spear','looter'];
export function normalize(ids,access=false){const valid=IDS.filter(id=>id!=='promise1'||access);const result=Array.isArray(ids)?[...new Set(ids.filter(id=>valid.includes(id)))].slice(0,LIMIT):valid.slice(0,LIMIT);if(!result.some(id=>id!=='promise1'))return valid.slice(0,LIMIT);return result;}
export const access=()=>document.documentElement.dataset.promiseAccess==='true';
const key=()=> 'sa-loadout-v108:'+ (document.documentElement.dataset.loadoutUid||'guest');
export function readLoadout(){let raw=null;try{raw=JSON.parse(localStorage.getItem(key())||'null');}catch{}return normalize(raw,access());}
export function writeLoadout(ids){const value=normalize(ids,access());try{localStorage.setItem(key(),JSON.stringify(value));}catch{}return value;}
