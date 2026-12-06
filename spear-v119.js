import {FORMS} from './tempest-v99.js';
export const SPEAR=Object.freeze({id:'spear',name:'Spear Thrower',rarity:'common',icon:'assets/units/v119/spear/portrait.webp',hp:12,damage:7,attackEvery:4.5,speed:4.2,range:FORMS.ranged.range+12,ability:'Will to Fight: +10% base damage per consecutive damaging hit on the same target. Ready for Combat: opening strike at wave start deals 3× damage to the lowest current HP enemy, regardless of range.'});
export function spearStats(rank=1,level=1){const k=1.78**(Math.max(1,Math.min(10,rank))-1)*(1+.1*(Math.max(1,Math.min(6,level))-1));return {maxHp:Math.round(SPEAR.hp*k),damage:SPEAR.damage*k,attackEvery:SPEAR.attackEvery,range:SPEAR.range,speed:SPEAR.speed};}
export const SPEAR_ROOT='assets/units/v119/spear/';
export const SPEAR_TIMING={release:.48,flight:.52,end:.96,recharge:1.2};
export const spearPath=(kind='recharge',frame=3)=>SPEAR_ROOT+kind+'-'+frame+'.webp';
export function spearFrame(a,t,prep=false){if(prep)return spearPath();const age=Math.max(0,t-(a.poseAt??t));if(a.pose==='walk')return spearPath('walk',Math.floor(age*8)%4);if(a.pose==='attack'||a.pose==='special')return spearPath(a.pose==='special'?'special':'throw',Math.min(3,Math.floor(age/.24)));if(a.pose==='reload')return spearPath('recharge',Math.min(3,Math.floor(age/.3)));return spearPath();}
export function spearTarget(enemies){return enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp||String(a.id).localeCompare(String(b.id)))[0];}
export function spearDamage(a,target,opening=false){return a.damage*(opening?3:1+.1*(a.spearTarget===target.id?(a.spearHits||0):0));}
export function recordSpearHit(a,target){if(a.spearTarget!==target.id){a.spearTarget=target.id;a.spearHits=0;}a.spearHits=(a.spearHits||0)+1;}

// All actors share five decoded atlases, not hundreds of individual image requests.
export const SPEAR_FPS=48;
export const SPEAR_ATLASES=Object.freeze({walk:{count:24,w:192,h:192},throw:{count:47,w:192,h:192},special:{count:47,w:192,h:192},recharge:{count:58,w:192,h:192},projectile:{count:25,w:192,h:84},impact:{count:15,w:192,h:192}});
let spriteCache;
const painted=new WeakMap();
export function preloadSpear(){if(spriteCache||typeof Image==='undefined')return;spriteCache={};for(const kind of Object.keys(SPEAR_ATLASES)){const im=new Image();const entry={im,ready:false};spriteCache[kind]=entry;im.onload=()=>{entry.ready=true;};im.src=SPEAR_ROOT+kind+'-48.webp';if(im.complete&&im.naturalWidth)entry.ready=true;}}
export function spearSample(a,t,prep=false){if(prep)return {kind:'recharge',index:57};const age=Math.max(0,t-(a.poseAt??t));const frame=Math.floor(age*SPEAR_FPS);if(a.pose==='walk')return {kind:'walk',index:frame%24};if(a.pose==='attack'||a.pose==='special'){const kind=a.pose==='attack'?'throw':'special';return {kind,index:Math.min(SPEAR_ATLASES[kind].count-1,frame)};}if(a.pose==='reload')return {kind:'recharge',index:Math.min(57,frame)};return {kind:'recharge',index:57};}
export function paintSpearAtlas(canvas,kind,index){preloadSpear();const entry=spriteCache?.[kind],a=SPEAR_ATLASES[kind];if(!entry?.ready||!a)return false;index=Math.max(0,Math.min(a.count-1,Math.floor(index)));const key=kind+':'+index;if(painted.get(canvas)===key)return true;const ctx=canvas.getContext('2d');if(!ctx)return false;if(canvas.width!==a.w)canvas.width=a.w;if(canvas.height!==a.h)canvas.height=a.h;ctx.clearRect(0,0,a.w,a.h);ctx.drawImage(entry.im,(index%8)*a.w,Math.floor(index/8)*a.h,a.w,a.h,0,0,a.w,a.h);painted.set(canvas,key);return true;}
export function paintSpearActor(n,a,t,prep){if(!n.spearCanvas){const canvas=document.createElement('canvas');canvas.className='spear-canvas118';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');n.img.after(canvas);n.spearCanvas=canvas;}const {kind,index}=spearSample(a,t,prep),ready=paintSpearAtlas(n.spearCanvas,kind,index);n.spearCanvas.hidden=!ready;n.img.hidden=ready;if(!ready){const src=spearFrame(a,t,prep);if(n.last!==src){n.img.src=src;n.last=src;}}}
