import {FORMS} from './tempest-v99.js';
export const SPEAR=Object.freeze({id:'spear',name:'Spear Thrower',rarity:'common',icon:'assets/units/v117/spear/portrait.webp',hp:12,damage:7,attackEvery:4.5,speed:4.2,range:FORMS.ranged.range+12,ability:'Will to Fight: +10% base damage per consecutive damaging hit on the same target. Ready for Combat: opening strike at wave start deals 3× damage to the lowest current HP enemy, regardless of range.'});
export function spearStats(rank=1,level=1){const k=1.78**(Math.max(1,Math.min(10,rank))-1)*(1+.1*(Math.max(1,Math.min(6,level))-1));return {maxHp:Math.round(SPEAR.hp*k),damage:SPEAR.damage*k,attackEvery:SPEAR.attackEvery,range:SPEAR.range,speed:SPEAR.speed};}
export const SPEAR_ROOT='assets/units/v117/spear/';
export const SPEAR_TIMING={release:.48,flight:.52,end:.96,recharge:1.2};
export const spearPath=(kind='recharge',frame=5)=>SPEAR_ROOT+kind+'-'+frame+'.webp';
export function spearFrame(a,t,prep=false){if(prep)return spearPath();const age=Math.max(0,t-(a.poseAt??t));if(a.pose==='walk')return spearPath('walk',Math.floor(age*10)%8);if(a.pose==='attack'||a.pose==='special')return spearPath(a.pose==='special'?'special':'throw',Math.min(5,Math.floor(age/.16)));if(a.pose==='reload')return spearPath('recharge',Math.min(5,Math.floor(age/.2)));return spearPath();}
export function spearTarget(enemies){return enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp||String(a.id).localeCompare(String(b.id)))[0];}
export function spearDamage(a,target,opening=false){return a.damage*(opening?3:1+.1*(a.spearTarget===target.id?(a.spearHits||0):0));}
export function recordSpearHit(a,target){if(a.spearTarget!==target.id){a.spearTarget=target.id;a.spearHits=0;}a.spearHits=(a.spearHits||0)+1;}

let spriteCache;
export function preloadSpear(){if(spriteCache||typeof Image==='undefined')return;spriteCache=[];for(const [kind,count] of [['walk',8],['throw',6],['recharge',6],['special',6]])for(let i=0;i<count;i++){const im=new Image();im.src=spearPath(kind,i);spriteCache.push(im);}const im=new Image();im.src=SPEAR_ROOT+'projectile.webp';spriteCache.push(im);}
