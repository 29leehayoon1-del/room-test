export const SNIPER=Object.freeze({
  id:'sniper',
  name:'Sniper',
  rarity:'legendary',
  icon:'assets/units/sniper-portrait.webp?v=31',
  hp:14,
  damage:42,
  attackEvery:6,
  speed:0,
  range:64,
  flying:false,
  ability:'Stationary sniper. Can hit air. One deployment per copy each wave. Every third shot hits a second enemy for full damage.'
});

const levelScale=[0,1,1.1,1.2,1.3,1.4,1.5];
export function sniperStats(rank=1,level=1){
  const k=Math.pow(1.8,Math.max(0,Math.min(9,rank-1)))*levelScale[Math.max(1,Math.min(6,level))];
  return {maxHp:Math.round(SNIPER.hp*k),damage:SNIPER.damage*k};
}

export const sniperPath=()=>`assets/units/sniper-prone.webp?v=31`;
export const sniperIcon=()=>`assets/units/sniper-portrait.webp?v=31`;

export const SHOT_TIMING=Object.freeze({first:.30,bounce:.40,end:.90});
