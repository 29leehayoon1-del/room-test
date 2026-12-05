export const SNIPER=Object.freeze({
  id:'sniper',
  name:'Sniper',
  rarity:'legendary',
  icon:'assets/units/sniper-v45-front.webp',
  hp:20,
  damage:35,
  attackEvery:6,
  speed:0,
  range:64,
  flying:false,
  ability:'Stationary sniper. Can hit air. One deployment per copy each wave. Every third shot hits a second enemy for full damage.'
});

const levelScale=[0,1,1.1,1.2,1.3,1.4,1.5];
export function sniperStats(rank=1,level=1){
  const k=Math.pow(1.78,Math.max(0,Math.min(9,rank-1)))*levelScale[Math.max(1,Math.min(6,level))];
  return {maxHp:Math.round(SNIPER.hp*k),damage:SNIPER.damage*k};
}

export const sniperPath=(i=4)=>`assets/units/sniper-v33-${String(i).padStart(2,"0")}.webp`;
export const sniperIcon=(cell)=>`assets/units/sniper-v45-${!Number.isInteger(cell)?"front":cell%5<2?"right":cell%5>2?"left":"front"}.webp`;

export const SHOT_TIMING=Object.freeze({windup:.24,first:.30,bounce:.40,end:1.12});

// Actual generated frames, anchored on a shared canvas. Time is host simulation time.
export function sniperFrame(a,time){
 const age=time-(a.shotAt??-100);
 if(age>=0&&age<.95){return age<.10?4:age<.24?5:age<.40?6:age<.66?7:age<.80?5:4;}
 if(age>=.95&&age<2.30){return age<1.13?0:age<1.40?1:age<1.72?2:age<2.03?3:4;}
 return 4;
}
