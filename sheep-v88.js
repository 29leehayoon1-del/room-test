export const SHEEPHERDER=Object.freeze({
 id:'sheepherder',
 name:'Sheep Herder',
 rarity:'epic',
 icon:'assets/units/v84/sheepherder-portrait.webp',
 attackEvery:1.6,
 ability:'At the start of battle she puffs into a sheep. Drag onto an ally and hold for one more second to assign. Up to five sheep can guard the same ally. Assigned sheep move out to intercept nearby enemies and each sheep heals all other allied sheep for 25% max HP when it dies.'
});
export const SHEEP_TRANSFORM_DURATION=0.9;
export function sheepHerderStats(rank=1,level=1){
 const mult=(1.8**Math.max(0,rank-1))*(1+.1*Math.max(0,level-1));
 const maxHp=Math.round(48*mult);
 return {maxHp,damage:Math.max(1,Math.round(7*mult*100)/100),speed:4.2,range:3.9,attackEvery:1.6,name:SHEEPHERDER.name};
}
export const sheepActorPath=()=> 'assets/units/v84/sheepherder-sheep.webp';
export function sheepFrame(pose='idle',t=0,startAt=0){
 const elapsed=Math.max(0,t-startAt);
 const transformFrames=6,idleFrames=4,walkFrames=4,attackFrames=4;
 if(pose==='transform'){
  const frame=Math.min(transformFrames-1,Math.floor(Math.min(0.999,elapsed/Math.max(0.001,SHEEP_TRANSFORM_DURATION))*transformFrames));
  return `assets/units/v84/sheepherder-transform-${frame}.webp`;
 }
 if(pose==='walk')return `assets/units/v84/sheepherder-sheep-walk-${Math.floor(elapsed*8)%walkFrames}.webp`;
 if(pose==='attack')return `assets/units/v84/sheepherder-sheep-attack-${Math.floor(elapsed*10)%attackFrames}.webp`;
 return `assets/units/v84/sheepherder-sheep-idle-${Math.floor(elapsed*6)%idleFrames}.webp`;
}
