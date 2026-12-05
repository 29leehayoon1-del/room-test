export const SHEEPHERDER=Object.freeze({
 id:'sheepherder',
 name:'Sheep Herder',
 rarity:'epic',
 icon:'assets/units/v89/sheep-portrait.webp',
 attackEvery:1.6,
 ability:'At the start of battle she puffs into a sheep. Drag onto an ally and hold for one more second to assign. Up to five sheep can guard the same ally. Assigned sheep move out to intercept nearby enemies and each sheep heals all other allied sheep for 25% max HP when it dies.'
});
export const SHEEP_TRANSFORM_DURATION=0.9;
export function sheepHerderStats(rank=1,level=1){
 const mult=(1.8**Math.max(0,rank-1))*(1+.1*Math.max(0,level-1));
 const maxHp=Math.round(48*mult);
 return {maxHp,damage:Math.max(1,Math.round(7*mult*100)/100),speed:4.2,range:3.9,attackEvery:1.6,name:SHEEPHERDER.name};
}
const root='assets/units/v89/sheep-';
export const sheepActorPath=()=>root+'idle.webp';
export const SHEEP_ATTACK_DURATION=16/30;
export function sheepFrame(pose='idle',t=0,startAt=0){const age=Math.max(0,t-startAt),n=Math.floor(age*30+1e-8);const index=pose==='transform'?Math.min(26,n):pose==='attack'?Math.min(15,n):pose==='walk'?n%24:null;return index===null?sheepActorPath():root+pose+'-'+String(index).padStart(2,'0')+'.webp';}
export function preloadSheep(){for(const [pose,count] of [['transform',27],['walk',24],['attack',16]])for(let i=0;i<count;i++)new Image().src=root+pose+'-'+String(i).padStart(2,'0')+'.webp';new Image().src=sheepActorPath();}
