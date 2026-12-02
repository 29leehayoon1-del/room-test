export const FORMS=Object.freeze({
 assassin:{name:'Rimuru (Assassin)',short:'Assassin',hp:100,damage:8,attackEvery:0.8,speed:6.8,range:4.1},
 ranged:{name:'Rimuru (Ranged)',short:'Ranged',hp:80,damage:18,attackEvery:5,speed:4.2,range:30},
 heal:{name:'Rimuru (Slime)',short:'Slime',hp:50,damage:0,attackEvery:3,speed:0,range:0}
});
export const TEMPEST=Object.freeze({id:'tempest',name:'Rimuru',rarity:'secret',icon:'assets/units/tempest-assassin-portrait.webp',ascensionOnly:true});
export const formOf=f=>Object.hasOwn(FORMS,f)?f:'assassin';
const levels=[0,1,1.8,2.35,2.85,3.3,3.7];
export function tempestStats(rank,level,form){const f=FORMS[formOf(form)];const k=Math.pow(1.8,Math.max(0,Math.min(9,rank-1)))*levels[Math.max(1,Math.min(6,level))];return {maxHp:Math.round(f.hp*k),damage:f.damage*k};}
export function perks(rank){return {teleportEvery:rank>=6?2:3,splash:rank>=6?.8:.5,slow:rank>=6?.15:.1,heal:rank>=6?.07:.05};}
export const tempestPath=i=>`assets/units/tempest-${String(i).padStart(2,'0')}.webp`;
export const northPath=i=>`assets/units/knight-north-${String(i).padStart(2,'0')}.webp`;
export const formIcon=f=>`assets/units/tempest-${formOf(f)}-portrait.webp`;
