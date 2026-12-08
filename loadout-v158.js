import {gradesFor,ownedFor} from './card-profile-v152.js';
import {COMMON_IDS,EPIC_IDS,MIN_COMMON,MIN_EPIC,commonCount,epicCount,validDeck,withStarterCommons,repairDeck} from './deck-rule-v170.mjs';
export {COMMON_IDS,EPIC_IDS,MIN_COMMON,MIN_EPIC,commonCount,epicCount,validDeck};
export const LIMIT=5;
export const strictAccount=()=>typeof document!=='undefined'&&document.documentElement.dataset.starterEmpty158==='true';
export const DEFAULT_IDS=['knight','promise2','promise3','sniper','spear'];
export const IDS=['knight','promise2','promise3','sniper','spear','sheepherder','looter','tempest','waterqueen','promise1'];
export function unlockedIds(access=false,allAccess=false,grades={},owned=ownedFor()){return withStarterCommons(allAccess?[...IDS]:[...new Set([...(strictAccount()?[]:DEFAULT_IDS),...IDS.filter(id=>id!=='promise1'&&(grades[id]||owned.has(id)&&(!strictAccount()||!['knight','promise2','spear'].includes(id))||id==='waterqueen'&&typeof document!=='undefined'&&document.documentElement.dataset.spiritAccess==='true')),...(access||grades.promise1||owned.has('promise1')?['promise1']:[])])]);}
export function normalize(ids,access=false,allAccess=false,grades={}){
  return repairDeck(ids,unlockedIds(access,allAccess,grades),!strictAccount());
}
export const access=()=>document.documentElement.dataset.promiseAccess==='true';
export const allAccess=()=>document.documentElement.dataset.allUnitAccess==='true';
export const isUnlocked=id=>unlockedIds(access(),allAccess(),gradesFor()).includes(id);
const uid=()=>document.documentElement.dataset.loadoutUid||'guest';
const key=()=> 'sa-loadout-presets-v145:'+uid();
const sessions=new Map();
export function validPreset(n){return Number.isInteger(n)&&n>=1&&n<=5;}
function load(){const k=key();let raw=sessions.get(k);try{const saved=localStorage.getItem(k);if(saved!==null)raw=JSON.parse(saved);}catch{}if(!raw||!Array.isArray(raw.slots)){let old=null;try{old=JSON.parse(localStorage.getItem('sa-loadout-v123:'+uid())||'null');}catch{}raw={active:1,slots:[old,null,null,null,null]};}return {active:validPreset(raw.active)?raw.active:1,slots:Array.from({length:5},(_,i)=>Array.isArray(raw.slots[i])?[...raw.slots[i]]:null)};}
function save(v){const k=key();sessions.set(k,v);try{localStorage.setItem(k,JSON.stringify(v));}catch{}}
export function activePreset(){return load().active;}
export function selectPreset(n){if(!validPreset(n))return false;const v=load();v.active=n;save(v);document.dispatchEvent(new Event('loadout-preset-change'));return true;}
export function readLoadout(){const v=load();return normalize(v.slots[v.active-1],access(),allAccess(),gradesFor());}
export function writeLoadout(ids){if(!validDeck(ids)||!ids.every(isUnlocked))return readLoadout();const v=load(),value=normalize(ids,access(),allAccess(),gradesFor());v.slots[v.active-1]=value;save(v);document.dispatchEvent(new Event('loadout-content-change'));return value;}
