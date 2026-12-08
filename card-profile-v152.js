import {factor,validGrades,UNITS} from './grade-v152.mjs?v=153';
const profiles=new Map(),owned=new Map();
export function setOwnedCards(uid,cards){if(!uid)return;owned.set(uid,new Set(Object.values(cards||{}).filter(c=>c&&validGrades(c.grades)).map(c=>c.unit)));if(typeof document!=='undefined')document.dispatchEvent(new Event('card-grades-change'));}
export const ownedFor=(uid=ownUid())=>owned.get(uid)||new Set();
export function cleanGrades(raw){const out={};for(const [id,g] of Object.entries(raw||{}))if((UNITS.includes(id)||id==='promise1')&&validGrades(g))out[id]=g;return out;}
export function setCardGrades(uid,raw){if(!uid)return;profiles.set(uid,cleanGrades(raw));if(typeof document!=='undefined')document.dispatchEvent(new Event('card-grades-change'));}
export function ownUid(){return typeof document==='undefined'?'':document.documentElement.dataset.loadoutUid||'';}
export function gradesFor(uid=ownUid()){return profiles.get(uid)||{};}
export const gradeFactor=(map,id)=>factor(map?.[id]);
