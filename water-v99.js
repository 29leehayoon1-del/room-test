import {airOnly} from './air-fallback-v167.mjs';
export const WATER={id:'waterqueen',name:'Tideweaver',rarity:'mythic',icon:'assets/units/v165/tideweaver-portrait.webp'};
export const WATER_NAMES={waterqueen:'Tideweaver',leopard:'Water Leopard',tiger:'Water Tiger',waterdragon:'Water Dragon'};
export const isWater=a=>!!WATER_NAMES[a?.unitId];
export const canWaterHit=(unit,enemy,defs)=>unit==='waterqueen'||unit==='waterdragon'||!defs[enemy.type]?.flying;
export const isSpirit=a=>isWater(a)&&a.unitId!=='waterqueen';
export const HYDRO_SHARD='assets/units/hydro-shard-v38.webp';
export const TIDE_HOVER='assets/units/v165/tide-hover.webp';
export const waterPath=(id,i=0)=>id==='waterqueen'?(i===4?TIDE_HOVER:`assets/units/v165/tide-${[8,9,10,11][Math.max(0,Math.min(3,i))]}.webp`):`assets/units/${id}-v40-${Math.max(0,Math.min(3,i))}.webp`;
// Select the closest drawn direction in projected arena coordinates.
const TIDE_DIRECTIONS=[['n',0],['ne',45],['e',90],['s',180],['w',270],['nw',315]];
const angleGap=(a,b)=>Math.abs(((a-b+540)%360)-180);
export function tideDirection(a,previous='n'){
 const aim=a.aim;if(!aim||!Number.isFinite(aim.x)||!Number.isFinite(aim.y))return previous;
 const dx=aim.x-a.x,dy=(aim.y-a.y)*1.157;
 if(Math.hypot(dx,dy)<.3)return previous;
 const angle=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
 const best=TIDE_DIRECTIONS.reduce((b,p)=>angleGap(angle,p[1])<angleGap(angle,b[1])?p:b);
 const old=TIDE_DIRECTIONS.find(p=>p[0]===previous);
 return old&&angleGap(angle,old[1])<=angleGap(angle,best[1])+12?previous:best[0];
}
export function tideActorPath(direction,frame=4){
 return waterPath('waterqueen',frame);
}
export const waterFxPath=(id,i)=>`assets/units/v49/fx-${id}-${String(i).padStart(2,'0')}.webp`;
export const WATER_FX_COUNTS=Object.freeze({tide:25,claw:25,hydro:25,bite:25,double:25,geyser:25,freeze:25,push:25});
export const tideWavePath=i=>waterFxPath('tide',i);
export const tideGauge=(a,t)=>{const interval=a.spinInterval??22;return Math.max(0,Math.min(1,1-((a.spinAt??t+interval)-t)/interval));};
export function waterFrame(a,t,ambient=t){
 const queen=a.unitId==='waterqueen',pose=a.pose||'idle';
 if(pose==='charge'){const elapsed=Math.max(0,t-(a.poseAt??t));return [0,1,1,2,2,2][Math.min(5,Math.floor(elapsed*12))];}
 if(pose==='attack'){const duration=queen?.34:.8;const elapsed=Math.max(0,duration-(a.attackUntil-t));const frames=queen?[2,2,3,0]:[1,1,2,2,2,3,3,0,0,0];return frames[Math.min(frames.length-1,Math.floor(elapsed*12))];}
 if(queen)return 4; // A single native animated WebP, no source swaps during hover/move.
 const seq=pose==='walk'?[0,1,2,3,2,1]:[0,3,0,0];
 return seq[Math.floor(Math.max(0,ambient)*(pose==='walk'?10:5))%seq.length];
}
export const tideFrame=waterFrame;
export const SHOP=[['summon','Creature damage',3,5],['damage','Water damage',2,5],['hp','Health',2,5],['spa','Attack speed',3,5],['chance','Wheel luck',4,5],['shield','Damage shields',5,5]];
export function wallet(s,owner){s.waterShop??={};return s.waterShop[owner]??={shards:0,levels:{}};}
export const shopCost=(key,level)=>SHOP.find(r=>r[0]===key)?.[2]*(level+1);
export function wheelOdds(level=0){const n=Math.min(5,Math.max(0,level));return [60-5*n,30+3*n,10+2*n];}
export function wheelRoll(level,rng=Math.random){const [a,b]=wheelOdds(level),r=rng()*100;return r<a?'leopard':r<a+b?'tiger':'waterdragon';}
export function queenStats(w){const l=w.levels||{};return {maxHp:Math.round(96*(1+.15*(l.hp||0))),damage:24*(1+.15*(l.damage||0)),spa:4/(1+.10*(l.spa||0)),shield:1+(l.shield||0)};}
export function waterEligible(s){return false;}
export function claimWater(s){return false;}
export function buyWater(s,owner,key){const w=wallet(s,owner),item=SHOP.find(r=>r[0]===key);if(!item||!w.unlocked)return false;const l=w.levels[key]||0,c=shopCost(key,l);if(l>=item[3]||w.shards<c)return false;w.shards-=c;w.levels[key]=l+1;const q=s.allies.find(a=>a.owner===owner&&a.unitId==='waterqueen'&&a.hp>0);if(q){const st=queenStats(w),mult=q.gradeFactor||1;if(key==='hp'){q.hp+=st.maxHp*mult-q.maxHp;q.maxHp=st.maxHp*mult;}if(key==='damage')q.damage+=24*.15*mult;if(key==='shield')q.shields=(q.shields||0)+1;}if(key==='summon')for(const spirit of s.allies.filter(a=>a.owner===owner&&isSpirit(a)))spirit.damage+=SPIRIT[spirit.unitId].damage*.2;return true;}
// Enemy movement and attack rates: distinct sources multiply, repeated same-source debuffs refresh.
export function waterRates(e,t){const hydro=e.hydroUntil>t?.9:1,chill=e.chillUntil>t?.5:1,frozen=e.freezeUntil>t;return {move:frozen?0:hydro*chill,attack:frozen?0:hydro*chill};}
export function inBlood(s,e){return (s.bloodPools||[]).some(p=>Math.abs(e.x-p.x)<=15&&Math.abs(e.y-p.y)<=13.5);}
export function waterShape(kind,origin,target,e){const dx=e.x-target.x,dy=e.y-target.y;if(kind==='leopard')return Math.abs(dx)<=6&&Math.abs(dy)<=2.7;if(kind==='tiger')return Math.abs(dx)<=6&&Math.abs(dy)<=5.4;if(kind==='waterdragon')return Math.abs(dx)<=12&&Math.abs(dy)<=5.4;const vx=target.x-origin.x,vy=(target.y-origin.y)*1.157,ex=e.x-origin.x,ey=(e.y-origin.y)*1.157,d=Math.hypot(ex,ey),len=Math.hypot(vx,vy);return d<=36&&(d<.01||len<.01||(ex*vx+ey*vy)/(d*len)>=Math.cos(Math.PI/6));}
export function spawnQueen(s,owner,p,x,y,delay){const w=wallet(s,owner);w.unlocked=true;const st=queenStats(w);return {id:owner+'-waterqueen',owner,unitId:'waterqueen',rank:1,level:1,form:'assassin',hp:st.maxHp,maxHp:st.maxHp,damage:st.damage,shields:st.shield,x,y,ready:s.t+delay,next:s.t+delay,spinAt:s.t+delay+5,spinInterval:5,attackUntil:0,pose:'idle',flying:false,stationary:false,attacks:0};}
const SPIRIT={leopard:{damage:18,spa:3.5,speed:8,range:5},tiger:{damage:30,spa:5,speed:5.6,range:6},waterdragon:{damage:48,spa:7,speed:4.4,range:18}};
export function stepWater(s,a,defs,dt,api){const {strike,emit,move,closest,dist,aliveE}=api,t=s.t,w=wallet(s,a.owner);
 function pushWave(center,tiles=1.5){for(const e of aliveE()){let dx=(e.x-center.x)/6,dy=(e.y-center.y)/5.4;let d=Math.hypot(dx,dy);if(d<.001){dx=0;dy=-1;d=1;}const x=Math.max(25,Math.min(75,e.x+6*tiles*dx/d)),y=Math.max(27,Math.min(89,e.y+5.4*tiles*dy/d));e.knockback={x:e.x,y:e.y,tx:x,ty:y,start:t,end:t+.45};}emit(s,{kind:'waterPush',x:center.x,y:center.y,tiles});}
 if(a.unitId==='waterqueen'){

  if(!a.wheelPending&&t+1e-8>=a.spinAt){const kind=wheelRoll(w.levels.chance||0);a.wheelPending={kind,at:t+1.5};a.spinAt+=22;a.spinInterval=22;pushWave(a,1.5);emit(s,{kind:'waterWheel',x:a.x,y:a.y,result:kind,odds:wheelOdds(w.levels.chance||0)});}
  if(a.wheelPending&&t>=a.wheelPending.at){const id=a.wheelPending.kind,d=SPIRIT[id];s.waterSeq=(s.waterSeq||0)+1;const x=Math.max(25,Math.min(75,a.x+((s.waterSeq%3)-1)*5)),y=Math.max(27,a.y-5);s.allies.push({id:a.id+'-spirit-'+s.waterSeq,unitId:id,owner:a.owner,parent:a.id,rank:1,level:1,form:'assassin',hp:1,maxHp:1,damage:d.damage*(1+.2*(w.levels.summon||0)),x,y,ready:t,next:t,attackUntil:0,pose:'idle',attacks:0,flying:id==='waterdragon',invulnerable:true});emit(s,{kind:'waterSpawn',x,y});a.wheelPending=null;}
  if(a.pendingWave){const live=aliveE().find(e=>e.id===a.pendingWave.id);const target=live||{x:a.pendingWave.tx,y:a.pendingWave.ty,type:a.pendingWave.type||'goblin'};a.aim={x:target.x,y:target.y,flying:!!defs[target.type]?.flying};a.pose='charge';if(t+1e-8<a.pendingWave.at)return;emit(s,{kind:'waterAttack',unit:a.unitId,x:a.x,y:a.y,tx:target.x,ty:target.y,special:true,summer:true,wave:true});for(const e of aliveE().filter(e=>waterShape(a.unitId,a,target,e)))strike(a,e,a.damage,s);a.pendingWave=null;a.attackUntil=t+.34;a.next=Math.max(t+.34,(a.poseAt??t)+queenStats(w).spa);a.pose='attack';return;}
 }else if(!s.allies.some(q=>q.id===a.parent&&q.hp>0)){a.hp=0;return;}
 if(t<a.attackUntil){a.pose='attack';return;}const target=closest(a,aliveE().filter(e=>(canWaterHit(a.unitId,e,defs)||airOnly(aliveE(),defs))));if(!target){a.pose='idle';return;}
 const q=a.unitId==='waterqueen',d=q?{range:33,spa:queenStats(w).spa,speed:5.2}:SPIRIT[a.unitId];a.aim={x:target.x,y:target.y,flying:!!defs[target.type].flying};if(dist(a,target)>d.range){move(a,target,d.speed,dt,d.range-(q?1.75:.1));a.pose='walk';if(q&&((a.wakeAt||0)<=t)){emit(s,{kind:'waterWake',x:a.x,y:a.y});a.wakeAt=t+.28;}return;}
 a.pose='idle';if(t+1e-8<a.next)return;
 if(q){a.attacks++;a.aim={x:target.x,y:target.y,flying:!!defs[target.type].flying};a.pendingWave={id:target.id,tx:target.x,ty:target.y,type:target.type,at:t+.48};a.poseAt=t;a.pose='charge';return;}
 a.attacks++;a.aim={x:target.x,y:target.y,flying:!!defs[target.type].flying};a.attackUntil=t+.8;a.next=t+d.spa;a.pose='attack';const special=a.unitId==='leopard'&&a.attacks%3===0||a.unitId==='tiger'&&a.attacks%4===0||a.unitId==='waterdragon'&&a.attacks%3===0;const damage=a.damage*(a.unitId==='tiger'&&special?2:1);
 if(a.unitId==='tiger'&&special){s.bloodPools??=[];s.bloodPools.push({id:'pool'+s.effectSeq,x:target.x,y:target.y});}
 emit(s,{kind:'waterAttack',unit:a.unitId,x:a.x,y:a.y,tx:target.x,ty:target.y,special,summer:false,wave:false});
 for(const e of aliveE().filter(e=> (canWaterHit(a.unitId,e,defs)||airOnly(aliveE(),defs))&&waterShape(a.unitId,a,target,e))){strike(a,e,damage,s);if(e.hp<=0)continue;if(a.unitId==='leopard'&&special)e.hydroUntil=t+5;if(a.unitId==='tiger'){e.bleeds??={};e.bleeds[a.id]={owner:a.owner,source:a.id,damage:e.maxHp*.006,next:t+1,left:4};}if(a.unitId==='waterdragon')e.chillUntil=t+3;}
 if(a.unitId==='waterdragon'&&special){for(const e of aliveE())e.freezeUntil=t+5;emit(s,{kind:'waterFreeze',x:50,y:58});}
}


export function spiritPath(id,direction,frame=0){return direction==='s'?waterPath(id,frame):`assets/units/${id}-v46-${Math.max(0,Math.min(3,frame))}.webp`;}
export function spiritPhase(a,t,ambient=t){if(a.pose==='attack'){const elapsed=Math.max(0,.8-(a.attackUntil-t));const u=Math.min(1,elapsed/.8);return u<.20?u/.20:u<.46?1+(u-.20)/.26:u<.78?2+(u-.46)/.32:3;}if(a.pose==='walk')return .5-.5*Math.cos(ambient*2*Math.PI/0.8);return 0;}

export const MOTION49=Object.freeze({"waterqueen-idle": 24, "waterqueen-walk": 24, "waterqueen-attack": 19, "waterqueen-charge": 13, "leopard-idle": 24, "leopard-walk": 24, "leopard-attack": 19, "tiger-idle": 24, "tiger-walk": 24, "tiger-attack": 19, "waterdragon-idle": 24, "waterdragon-walk": 24, "waterdragon-attack": 19});
export const motion49Path=(id,pose,i)=>`assets/units/v49/${id}-${pose}-${String(i).padStart(2,'0')}.webp`;
export function motion49(a,t,previous='n'){
 const direction=tideDirection(a,previous);const q=a.unitId==='waterqueen',pose=a.pose==='walk'?'walk':a.pose==='charge'&&q?'charge':a.pose==='attack'?'attack':'idle';
 if(q){const elapsed=pose==='attack'?Math.max(0,Math.min(1,1-(a.attackUntil-t)/.34)):pose==='charge'?Math.max(0,Math.min(1,(t-(a.poseAt??t))/.48)):0;const frame=pose==='attack'?[9,10,11][Math.min(2,Math.floor(elapsed*3))]:pose==='charge'?[8,9,10][Math.min(2,Math.floor(elapsed*3))]:Math.floor(Math.max(0,t)*8)%8;return {direction,pose,frame,src:`assets/units/v165/tide-${frame}.webp`,mirror:direction==='w'||direction==='nw'};}
 const n=MOTION49[a.unitId+'-'+pose];let i=0;
 if(pose==='charge')i=Math.floor(Math.max(0,Math.min(1,(t-(a.poseAt??t))/.48))*(n-1));
 else if(pose==='attack'){const d=q?.34:.8;i=Math.floor(Math.max(0,Math.min(1,1-(a.attackUntil-t)/d))*(n-1));}
 else i=Math.floor(Math.max(0,t)*24)%n;
 return {direction,pose,frame:i,src:motion49Path(a.unitId,pose,i),mirror:direction==='w'||direction==='nw'};
}
export function preloadMotion49(){for(const [k,n] of Object.entries(MOTION49)){for(let i=0;i<n;i++){const im=new Image();im.src=`assets/units/v49/${k}-${String(i).padStart(2,'0')}.webp`;}}}
