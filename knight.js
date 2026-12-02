export const KNIGHT=Object.freeze({id:'knight',name:'Knight',rarity:'epic',icon:'assets/units/knight-portrait.webp',hp:18,damage:3,attackEvery:1100,speed:2.8,flying:false,ability:'Resolve'});
const levelScale=[0,1,1.8,2.35,2.85,3.3,3.7];
export function knightStats(rank=1,level=1){const k=Math.pow(1.8,Math.max(0,Math.min(9,rank-1)))*levelScale[Math.max(1,Math.min(6,level))];return {maxHp:Math.round(KNIGHT.hp*k),damage:KNIGHT.damage*k};}
export function resolve(hp,maxHp){const missing=Math.max(0,Math.min(1,1-hp/maxHp));return {damage:1+.30*missing,speed:1+.25*missing};}
export const knightPath=i=>`assets/units/knight-${String(i).padStart(2,'0')}.webp`;
