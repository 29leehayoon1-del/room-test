export const FORMS=Object.freeze({
 assassin:{name:'Triplets (Assassin)',short:'Assassin',hp:88,damage:11,attackEvery:0.8,speed:6.8,range:4.1},
 ranged:{name:'Triplets (Ranged)',short:'Ranged',hp:64,damage:34,attackEvery:5,speed:4.2,range:30},
 heal:{name:'Triplets (Support)',short:'Support',hp:65,damage:0,attackEvery:1,speed:0,range:0}
});
export const TEMPEST=Object.freeze({id:'tempest',name:'Triplets',rarity:'mythic',icon:'assets/units/v165/triplets-portrait.webp'});
export const formOf=f=>Object.hasOwn(FORMS,f)?f:'assassin';
const levels=[0,1,1.1,1.2,1.3,1.4,1.5];
export const tripletWaveFactor=n=>1.1**Math.max(0,n||0);
export const supportRates=n=>({heal:.01+.001*Math.max(0,n||0),damage:.10+.01*Math.max(0,n||0)});
export function tempestStats(rank,level,form,waves=0){const f=FORMS[formOf(form)];const k=Math.pow(1.78,Math.max(0,Math.min(9,rank-1)))*levels[Math.max(1,Math.min(6,level))]*(formOf(form)==='heal'?1:tripletWaveFactor(waves));return {maxHp:Math.round(f.hp*k),damage:f.damage*k};}
export function perks(rank){return {teleportEvery:rank>=6?2:3,splash:rank>=6?.8:.5,slow:rank>=6?.15:.1,heal:rank>=6?.09:.07};}
export const ASSASSIN_TIMING=Object.freeze({impact:.3,end:.6});
export const TRIPLET_WALK_FPS=12;
export const TRIPLET_WALK_FRAMES=12;
export const tripletWalkPose=(form,elapsed)=>`assets/units/v167/${formOf(form)}-walk-${Math.floor(Math.max(0,Number.isFinite(elapsed)?elapsed:0)*TRIPLET_WALK_FPS+1e-6)%TRIPLET_WALK_FRAMES}.webp`;
export const tripletAttackPose=(form,elapsed)=>`assets/units/v165/${formOf(form)}-attack-${Math.max(0,Math.min(5,Math.floor(Math.max(0,elapsed)*10+1e-6)))}.webp`;
export const RANGED_TIMING=Object.freeze({charge:0.36,impact:0.85,end:1.65});
// Arena tile seams measured against the 800×926 reference projection.
const ROWS=Object.freeze([237,269,300,332,365,400,435,471,507,543,579,615,652,690,729,769,811,852].map(y=>100*y/926));
const stepAt=y=>(38+10*Math.max(0,Math.min(1,(y*926/100-237)/(852-237))))/8;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function splashFootprint(center){
 let row=ROWS.findIndex((v,i)=>i<ROWS.length-1&&center.y>=v&&center.y<ROWS[i+1]);if(row<0)row=center.y<ROWS[0]?0:ROWS.length-2;
 const col=clamp(Math.floor((center.x-50)/stepAt(center.y)),-5,4),r0=clamp(row-1,0,ROWS.length-4),c0=clamp(col-1,-5,2),tiles=[];
 for(let r=r0;r<r0+3;r++){const y0=ROWS[r],y1=ROWS[r+1];for(let c=c0;c<c0+3;c++)tiles.push([[50+c*stepAt(y0),y0],[50+(c+1)*stepAt(y0),y0],[50+(c+1)*stepAt(y1),y1],[50+c*stepAt(y1),y1]]);}
 const points=tiles.flat(),minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0]));return {r0,c0,tiles,minX,maxX,minY:ROWS[r0],maxY:ROWS[r0+3]};
}
export function splashContains(center,target){const a=splashFootprint(center);return target.y>=a.minY&&target.y<=a.maxY&&target.x>=50+a.c0*stepAt(target.y)&&target.x<=50+(a.c0+3)*stepAt(target.y);}
export const tripletPose=(form,i)=>`assets/units/v165/${formOf(form)}-${Math.max(0,Math.min(5,i))}.webp`;
export const tempestPath=i=>i>=16?tripletPose('ranged',i===16?0:i===17?1:i===18?0:i===19?5:i===20?0:i===21?1:i===22?3:5):i>=12?tripletPose('heal',i-12):tripletPose('assassin',[0,1,0,5,2,4,4,5][i]??0);
export const northPath=i=>`assets/units/knight-north-${String(i).padStart(2,'0')}.webp`;
export const formIcon=f=>`assets/units/v165/${formOf(f)}-portrait.webp`;
