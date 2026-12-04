export const SHEEPHERDER=Object.freeze({
 id:'sheepherder',
 name:'Sheep Herder',
 rarity:'epic',
 icon:'assets/units/v84/sheepherder-portrait.webp',
 attackEvery:1.6,
 ability:'At the start of battle she puffs into a sheep. Drag onto an ally and hold for one more second to assign. Up to five sheep can guard the same ally. Assigned sheep move out to intercept nearby enemies and each sheep heals all other allied sheep for 25% max HP when it dies.'
});
export function sheepHerderStats(rank=1,level=1){
 const mult=(1.8**Math.max(0,rank-1))*(1+.1*Math.max(0,level-1));
 const maxHp=Math.round(48*mult);
 return {maxHp,damage:Math.max(1,Math.round(7*mult*100)/100),speed:4.2,range:3.9,attackEvery:1.6,name:SHEEPHERDER.name};
}
export const sheepActorPath=()=> 'assets/units/v84/sheepherder-sheep.webp';
