import {crystalDrop} from './crystal-rewards-v157.mjs';
import {riftGroup,riftSync,riftDamageReceived,riftDamageGroup,stepRift,riftGuardPosition} from './rift-combat-v155.mjs';
import {gradeFactor} from './card-profile-v152.js?v=153';
import {canDeployPiece,initialPosition} from './deployment-v143.js';
import {MAX_GUARDS} from './partner-links-v133.js';
import {looterStats,stepLooter,applyLuckyCooldown,LOOTER_TIMING} from './looter-v144.js';
import {SPEAR,spearStats,spearTarget,spearDamage,recordSpearHit,SPEAR_TIMING} from './spear-v129.js';
import {enemyPower,ENEMY_SKILL,coopScale,MONSTERS as AIR_DEFS} from './monsters-v155.js';
import {airOnly,airDamageFactor} from './air-fallback-v167.mjs';
import {DEMON_TIMING,isDemon} from './demon-motion-v76.js';
import {RAVAGER_TIMING,RAVAGER_ROAR_DURATION,ravagerPunchDuration} from './visual-v76.js';
import {boardCapacity,boardPosition} from './board-layout-v122.js';
import {eligibleBindTarget} from './board-gesture-v122.js';
import {sheepHerderStats,SHEEP_TRANSFORM_DURATION,SHEEP_ATTACK_DURATION} from './sheep-v133.js';
import {isPromise,isRecruit,spawnPromise,stepPromise,promiseDeath,promiseStats,RECRUITS} from './promise-combat-v116.js';
import {isWater,isSpirit,wallet,buyWater,spawnQueen,stepWater,waterRates,inBlood} from './water-v99.js';
import {KNIGHT,knightStats} from './knight-v99.js';
import {FORMS,formOf,tempestStats,perks,supportRates,ASSASSIN_TIMING,RANGED_TIMING,splashContains} from './tempest-v99.js';
import {SNIPER,sniperStats,SHOT_TIMING} from './sniper-v99.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.157);
function closest(a,arr){let best=null,d=Infinity;for(const b of arr){if(b.hp<=0)continue;const n=dist(a,b);if(n<d||(n===d&&String(b.id)<String(best?.id))){best=b;d=n;}}return best;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function move(a,b,speed,dt,range=0){let d=dist(a,b);if(d<=range)return true;let k=Math.min(1,(d-range)/d,speed*dt/d);a.x=clamp(a.x+(b.x-a.x)*k,25,75);a.y=clamp(a.y+(b.y-a.y)*k,27,89);return dist(a,b)<=range+.02;}
const base={id:'base',x:50,y:87,flying:false};
// Frenzy is per wave, starts when combat (not preparation) reaches 60 seconds.
export function frenzyMultiplier(seconds){
 if(!Number.isFinite(seconds)||seconds<60-1e-8)return 1;
 return (20+Math.floor((Math.max(60,seconds)-60+1e-8)/10))/10;
}
const meleeGround=a=>!a.flying&&(a.unitId==='knight'||a.unitId==='tempest'&&formOf(a.form)==='assassin');
const byId=(a,b)=>String(a.id).localeCompare(String(b.id));
const inside=p=>p.x>=25&&p.x<=75&&p.y>=27&&p.y<=89;
// Elliptical in percentage coordinates, circular in the arena's projected pixel plane.
// A 20-unit minimum ring radius exceeds both the dragon fire splash and the 3x3 spell footprint.
export function airScreenSlots(units,air){
 const result=new Map();if(!units.length||!air)return result;
 const ordered=[...units].sort((a,b)=>Number(b.unitId==='knight')-Number(a.unitId==='knight')||b.hp-a.hp||byId(a,b));
 const decoys=Math.min(3,Math.max(1,Math.floor(ordered.length/4)));
 const inner=[{x:0,y:2.1},{x:-3.9,y:0},{x:3.9,y:0}];
 for(let i=0;i<decoys;i++){
  const p=inner[i];result.set(ordered[i].id,{x:clamp(air.x+p.x,25,75),y:clamp(air.y+p.y,27,89),role:'stall'});
 }
 const outer=ordered.slice(decoys).sort(byId),chosen=[];
 const pool=[];for(const radius of [20,26,32,38,44])for(let k=0;k<32;k++){
  const angle=Math.PI/2+k*Math.PI/16;
  const p={x:air.x+radius*Math.cos(angle),y:air.y+radius*Math.sin(angle)/1.157,radius,angle};
  if(inside(p))pool.push(p);
 }
 // Spread the first ring evenly, then use wider rings only if required.
 for(let i=0;i<outer.length;i++){
  const available=pool.filter(p=>chosen.every(q=>dist(p,q)>=5.6));
  if(!available.length)break;
  const radius=Math.min(...available.map(p=>p.radius));
  const candidates=available.filter(p=>p.radius===radius);
  const score=p=>chosen.length?Math.min(...chosen.map(q=>dist(p,q))):p.y;
  const p=candidates.reduce((best,q)=>score(q)>score(best)?q:best);
  chosen.push(p);pool.splice(pool.indexOf(p),1);
 }
 // Assign the nearest available position to each remaining actor, not a shared destination.
 for(const a of outer){
  if(!chosen.length)break;
  const p=chosen.reduce((best,q)=>dist(a,q)<dist(a,best)?q:best);
  chosen.splice(chosen.indexOf(p),1);result.set(a.id,{x:p.x,y:p.y,role:'screen'});
 }
 return result;
}
function airScreen(s,allies,enemies,defs){
 // Melee units resume normal targeting immediately if a ground enemy is alive.
 if(enemies.some(e=>!defs[e.type].flying)){s.airScreen=null;return new Map();}
 const air=enemies.filter(e=>defs[e.type].flying).sort(byId);
 const melee=allies.filter(meleeGround).sort(byId);
 if(!air.length||!melee.length){s.airScreen=null;return new Map();}
 const key=melee.map(a=>a.id).join('|')+';'+air.map(e=>e.id).join('|');
 const old=s.airScreen;
 if(old&&old.key===key&&air.every((e,i)=>dist(e,old.centers[i])<1.5))return old.slots;
 const slots=new Map();for(const target of air){
  const group=melee.filter(a=>closest(a,air)?.id===target.id);
  for(const [id,p] of airScreenSlots(group,target))slots.set(id,p);
 }
 s.airScreen={key,centers:air.map(({x,y})=>({x,y})),slots};return slots;
}



// Same target selection for threat prediction and enemy AI. A locked enemy does
// not magically change targets just because Rimuru moves behind a Knight.
function enemyTarget(e,allies){
 const post={x:e.postX,y:e.postY};
 const candidates=allies.filter(a=>a.hp>0&&!a.invulnerable&&!a.tripletUntargetable&&(e.type==='dragon'||!a.flying)&&(e.type!=='guard'||dist(a,post)<=18));
 const target=candidates.find(a=>a.id===e.locked)||closest(e,candidates);if(!target||target.unitId==='sheepherder')return target;const guard=closest(e,candidates.filter(a=>a.unitId==='sheepherder'&&a.guardIntercept===e.id&&a.guardProtected===target.id&&dist(a,e)<=6&&dist(a,e)<dist(target,e)));return guard||target;
}
const atWall=a=>a.x<=25.03||a.x>=74.97||a.y<=27.03||a.y>=88.97;
function retreatThreat(a,allies,enemies,t){
 return closest(a,enemies.filter(e=>{
  if(e.type==='summoner'||e.cocoonUntil>t)return false;
  const pursuing=enemyTarget(e,allies)?.id===a.id;
  const recent=a.lastHitBy===e.id&&t-(a.lastHitAt??-Infinity)<1.0;
  return recent||(pursuing&&dist(a,e)<=(e.type==='dragon'?17:11));
 }));
}
function segmentDistance(p,a,b){
 const dx=b.x-a.x,dy=(b.y-a.y)*1.157;
 const px=p.x-a.x,py=(p.y-a.y)*1.157;
 const k=clamp((px*dx+py*dy)/Math.max(.00001,dx*dx+dy*dy),0,1);
 return Math.hypot(px-k*dx,py-k*dy);
}
export function tankCover(a,threat,allies){
 let best=null,bestScore=Infinity;
 for(const tank of allies){
  // Knight is the current tank; neither ranged nor slime nor assassin is a tank.
  if(tank===a||tank.unitId!=='knight'||tank.hp<=0||tank.flying)continue;
  const d=dist(tank,threat);if(d<.01)continue;
  const ux=(tank.x-threat.x)/d,uy=(tank.y-threat.y)/d;
  const point={x:tank.x+ux*5,y:tank.y+uy*5};
  if(!inside(point))continue;
  // Avoid retreat paths that run through the attacker, or cover closer to it.
  if(segmentDistance(threat,a,point)<Math.min(4.5,dist(a,threat)-.1)||dist(point,threat)<dist(a,threat)-1)continue;
  const score=dist(a,point)-Math.min(3,tank.hp/Math.max(1,tank.maxHp)*3);
  if(score<bestScore){bestScore=score;best={...point,tankId:tank.id};}
 }
 return best;
}
// A retreat is bounded by the wall and by reaching a useful position behind a tank.
// Return false to let the ordinary cooldown/range/target-lock attack logic run.
function rangedRetreat(a,allies,enemies,t,dt,speed){
 const threat=retreatThreat(a,allies,enemies,t);
 if(!threat){a.wallFight=false;return false;}
 if(a.wallFight||atWall(a)){a.wallFight=true;return false;}
 // A Knight already between Rimuru and the attacker is sufficient cover.
 if(allies.some(tank=>tank.unitId==='knight'&&!tank.flying&&tank.hp>0&&dist(tank,threat)<dist(a,threat)-3&&segmentDistance(tank,threat,a)<2.5))return false;
 const cover=tankCover(a,threat,allies);
 if(cover){
  if(dist(a,cover)<=1.1)return false;
  move(a,cover,speed,dt,.8);
 }else{
  const d=dist(a,threat),dx=d>.01?(a.x-threat.x)/d:0,dy=d>.01?(a.y-threat.y)/d:1/1.157;
  a.x=clamp(a.x+dx*speed*dt,25,75);a.y=clamp(a.y+dy*speed*dt,27,89);
 }
 if(atWall(a)){a.wallFight=true;return false;}
 a.pose='walk';return true;
}


function unitMoveSpeed(a){
 if(!a)return 3.25;
 if(a.unitId==='knight')return KNIGHT.speed*(1+.25*(1-a.hp/a.maxHp));
 if(a.unitId==='tempest')return FORMS[formOf(a.form)].speed;
 if(a.unitId==='sniper'||a.unitId==='looter')return 0;
 if(a.unitId==='spear')return SPEAR.speed;
 if(a.unitId==='sheepherder')return a.baseSpeed||4.2;
 if(isRecruit(a.unitId))return RECRUITS[a.unitId.slice(8)]?.speed??3.25;
 if(isPromise(a.unitId))return promiseStats(a.unitId,a.rank,a.level).speed;
 return 3.25;
}
function healAlly(s,e,amount){if(!e||e.hp<=0||!(amount>0))return 0;const old=e.hp;e.hp=Math.min(e.maxHp,e.hp+amount);const p=linkedPartner(s,e);if(p&&p.hp>0)p.hp=e.hp;if(e.type==='riftfiend'||e.riftBossId)riftSync(s,e);return e.hp-old;}
// Three battlefield tiles: each tile is 6 x 5.4 board-coordinate units.
export const sheepGuardDistance=(a,b)=>Math.hypot((a.x-b.x)/6,(a.y-b.y)/5.4);
const GUARD_RADIUS=3;
function guardTargetAlly(s,a){
 const cross=a.partnerAbility,owner=cross?.owner??a.owner,cell=cross?.cell??a.guardCell,unit=cross?.unit??a.guardUnitId;
 if(!Number.isInteger(cell)||cell<0)return null;
 // Promise 1 is a singleton, seated before cycle zero. Its board slot can
 // change while the original combat actor remains alive. Never require the
 // singleton to match a stale slot or a normal reinforcement cycle.
 if(unit==='promise1')return s.allies.find(b=>b.owner===owner&&b.unitId==='promise1'&&b.id===owner+'-promise1'&&b.hp>0&&(!cross||b.linkKey===cross.key))||null;
 const options=s.allies.filter(b=>b!==a&&b.owner===owner&&b.cell===cell&&b.unitId===unit&&b.hp>0&&(!cross||b.linkKey===cross.key));return options.find(b=>b.deploymentCycle===a.deploymentCycle)||closest(a,options);
}
function insideGuard(point,guard,r=GUARD_RADIUS){if(!guard)return point;const d=sheepGuardDistance(point,guard);if(d<=r)return point;const k=r/d;return {x:guard.x+(point.x-guard.x)*k,y:guard.y+(point.y-guard.y)*k};}
function guardAssignments(target,sheep,enemies){const assigned=new Map(),remaining=[...enemies].filter(e=>sheepGuardDistance(e,target)<=GUARD_RADIUS+.65).sort((u,v)=>dist(u,target)-dist(v,target)||String(u.id).localeCompare(String(v.id)));const ordered=[...sheep].sort((a,b)=>String(a.id).localeCompare(String(b.id)));for(const e of remaining){if(!ordered.length)break;const unit=closest(e,ordered);assigned.set(unit,e);ordered.splice(ordered.indexOf(unit),1);}return assigned;}


export function createCombat(number,formation,entries,defs,hp=500,rewardLedger={},runStats={},waterShop={},coop=false){
 const sim={number,coop,t:0,hp,enemies:entries.map(([type,maxHp],i)=>({
  id:'e'+i,type,maxHp,hp:maxHp,baseMaxHp:maxHp,x:formation.spawn[i],y:formation.spawnY?.[i]??31,postX:formation.spawn[i],postY:formation.spawnY?.[i]??31,baseX:formation.target[i],baseY:formation.y[i],next:0,attackUntil:0,pose:'idle',locked:null,claws:0,chargeUntil:0,fireUntil:0,healNext:1.5,slowUntil:0,slow:0,damage:(defs[type]?.damage??0)*enemyPower(number,coop),baseDamage:(defs[type]?.baseDamage??0)*enemyPower(number,coop),stealBonus:0,inheritedDamage:0,distributed:false,dashReady:false,gatherReady:25,cocoonUntil:0,deadAllies:0
 })),allies:[],kills:[],rewardLedger:{...rewardLedger},runStats:consolidateStats(runStats),waterShop:structuredClone(waterShop),bloodPools:[],waterSeq:0,deployed:{},secretRanks:{},enemyDeaths:0,effects:[],effectSeq:0,done:false};
 linkShadowPairs(sim);return sim;
}
export function addDeployment(sim,owner,cycle,plan,seat=0,coop=false){
 const old=sim.allies.length, allowed=(plan||[]).filter(p=>p&&canDeployPiece(sim.allies,owner,p));
 addDeploymentInternal(sim,owner,cycle,allowed,seat,coop);
 for(const a of sim.allies.slice(old)){
  const mult=gradeFactor(sim.gradeMaps?.[owner],a.unitId);if(mult!==1){a.gradeFactor=mult;a.maxHp*=mult;a.hp*=mult;a.damage*=mult;if(Number.isFinite(a.fireDamage))a.fireDamage*=mult;}

  const p=allowed.find(p=>p.cell===a.cell&&(p.unitId===a.unitId||a.unitId==='recruit-dragon'&&p.unitId==='recruit-summoner'));
  if(typeof p?.linkKey==='string')a.linkKey=p.linkKey;
  if((cycle===0||cycle==='p0')&&Number.isInteger(a.cell)&&a.unitId!=='recruit-dragon'){
   const {x,y}=initialPosition(a.cell,seat,coop);a.x=x;a.y=y;if(a.postX!=null){a.postX=x;a.postY=y;}
  }
 }
 // Promise 1 is created during preparation. Align her final committed position as well.
 if(cycle===0){const p=allowed.find(p=>p.unitId==='promise1');const a=sim.allies.find(a=>a.owner===owner&&a.unitId==='promise1'&&a.hp>0);if(a&&p&&Number.isInteger(p.cell)){const {x,y}=initialPosition(p.cell,seat,coop);Object.assign(a,{cell:p.cell,x,y,postX:x,postY:y});}}
}
function addDeploymentInternal(sim,owner,cycle,plan,seat=0,coop=false){const key=owner+':'+cycle;if(sim.deployed[key]||sim.done)return;sim.deployed[key]=true;sim.waveOnce??={};const seen=new Set();for(const original of plan){const p={...original};if(p.unitId==='looter'){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=boardCapacity(coop)||!Number.isInteger(p.rank)||p.rank<1||p.rank>10||p.level!==1)continue;const parts=String(p.form||'').split(':');const key=owner+':looter';const rank=Math.min(10,Math.max(1,p.rank+(parts[3]==='1'?.5:0)));const existing=sim.allies.find(a=>a.unitId==='looter'&&a.owner===owner);if(sim.waveOnce[key]){if(existing){existing.lootCell=Number(parts[1]);existing.lootUnit=parts[2]||'none';}continue;}sim.waveOnce[key]=true;sim.looterRanks??={};const earned=Math.max(rank,sim.looterRanks[owner]||1);sim.looterRanks[owner]=earned;const st=looterStats(earned),{row,x,y}=boardPosition(p.cell,seat,coop);sim.allies.push({id:owner+'-'+cycle+'-'+p.cell,unitId:'looter',owner,cell:p.cell,rank:earned,level:1,form:p.form||'loot:-1:none:0',hp:st.maxHp,maxHp:st.maxHp,damage:st.damage,x,y:cycle===0?65+row*8:y,ready:sim.t,next:sim.t+LOOTER_TIMING.opening,pose:'kneel',poseAt:sim.t,attackUntil:0,attacks:0,stationary:true,flying:false,lootCell:Number(parts[1]),lootUnit:parts[2]||'none',lootPhase:'wait'});continue;}if(isPromise(p.unitId)||isRecruit(p.unitId)){
 // Commit Promise 1's final preparation placement at the first normal
 // deployment, without spawning a second copy or reviving a dead Promise.
 if(p.unitId==='promise1'&&cycle===0&&sim.t===0&&Number.isInteger(p.cell)&&p.cell>=0&&p.cell<boardCapacity(coop)){
  const seated=sim.allies.find(a=>a.id===owner+'-promise1'&&a.owner===owner&&a.unitId==='promise1'&&a.hp>0);
  if(seated){const {x,y}=boardPosition(p.cell,seat,coop);Object.assign(seated,{cell:p.cell,x,y,postX:x,postY:y});}
 }
 spawnPromise(sim,owner,cycle,p,seat,coop,plan);continue;}if(p.unitId==='waterbuy'){buyWater(sim,owner,p.form);continue;}if(p.unitId==='waterqueen'){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=boardCapacity(coop)||sim.waveOnce[owner+':waterqueen'])continue;sim.waveOnce[owner+':waterqueen']=true;sim.allies.push({...spawnQueen(sim,owner,p,boardPosition(p.cell,seat,coop).x,boardPosition(p.cell,seat,coop).y,0),cell:p.cell,deploymentCycle:cycle});continue;}if(!['knight','tempest','sniper','sheepherder','spear'].includes(p.unitId)||!Number.isInteger(p.rank)||p.rank<1||p.rank>10||!Number.isInteger(p.level)||p.level<1||p.level>6||p.unitId==='tempest'&&p.rank<1)continue;const special=p.unitId==='tempest',stationary=p.unitId==='sniper',sheep=p.unitId==='sheepherder';if(special){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=boardCapacity(coop)||p.level!==1)continue;sim.secretRanks??={};sim.tripletFirstWave??={}; if(!Number.isInteger(sim.tripletFirstWave[owner])&&!p.upgradeOnly)sim.tripletFirstWave[owner]=sim.number;const rank=Math.max(sim.secretRanks[owner]||1,p.rank);sim.secretRanks[owner]=rank;const living=sim.allies.find(a=>a.owner===owner&&a.unitId==='tempest'&&a.hp>0);if(living&&rank>living.rank){const fraction=living.hp/living.maxHp,stats=tempestStats(rank,1,living.form,living.tripletWaves||0);living.rank=rank;living.maxHp=stats.maxHp*(living.gradeFactor||1);living.hp=fraction*living.maxHp;living.damage=Math.max(0,stats.damage*(living.gradeFactor||1)-(living.stolenDamage||0));}if(living||p.upgradeOnly===true)continue;p.rank=rank;}else if(p.upgradeOnly)continue;if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=boardCapacity(coop)||seen.has(p.cell))continue;seen.add(p.cell);if(stationary){const copies=p.copies;if(!Array.isArray(copies)||!copies.length||copies.length>1024||copies.some(n=>!Number.isSafeInteger(n)||n<1))continue;const keys=copies.map(n=>owner+':sniper:'+n);if(keys.some(k=>sim.waveOnce[k])){for(const k of keys)sim.waveOnce[k]=true;continue;}for(const k of keys)sim.waveOnce[k]=true;}const form=sheep?String(p.form||'assassin'):formOf(p.form),st=p.unitId==='knight'?knightStats(p.rank,p.level):p.unitId==='sniper'?sniperStats(p.rank,p.level):sheep?sheepHerderStats(p.rank,p.level):p.unitId==='spear'?spearStats(p.rank,p.level):tempestStats(p.rank,p.level,form,Math.max(0,sim.number-(sim.tripletFirstWave?.[owner]??sim.number))),{row,x,y}=boardPosition(p.cell,seat,coop),delay=cycle===0?0:row*0.26+(coop?seat*0.18:0);const guardParts=sheep?String(p.form||'').split(':'):[];sim.allies.push({id:owner+'-'+cycle+'-'+(special?'rimuru':stationary?'sniper-'+p.cell:sheep?'sheep-'+p.cell:p.cell),unitId:p.unitId,form,owner,cell:p.cell,deploymentCycle:cycle,rank:p.rank,level:p.level,...(special?{tripletWaves:Math.max(0,sim.number-(sim.tripletFirstWave?.[owner]??sim.number))}:{}),hp:st.maxHp,maxHp:st.maxHp,damage:st.damage,x,y:p.unitId==='spear'&&cycle===0?65+row*8:y,next:sim.t+(p.unitId==='tempest'&&form==='heal'?1+delay:sheep?delay+SHEEP_TRANSFORM_DURATION:0),attackUntil:0,pose:sheep?'transform':'idle',poseAt:sheep?sim.t+delay:undefined,transformAt:sheep?sim.t+delay:undefined,transformUntil:sheep?sim.t+delay+SHEEP_TRANSFORM_DURATION:undefined,flying:false,ready:sim.t+delay,attacks:0,stationary,baseSpeed:st.speed,range:st.range,spa:st.attackEvery,guardCell:sheep?Number(guardParts[1]??-1):undefined,guardUnitId:sheep?guardParts[2]||'none':undefined});}}

function emitEffect(s,e){s.effects??=[];s.effectSeq=(s.effectSeq||0)+1;s.effects.push({...e,id:'fx'+s.effectSeq,at:s.t});if(s.effects.length>120)s.effects.splice(0,s.effects.length-120);return s.effects.at(-1);}
// Aggregate actual effective HP changes, not attempted damage or overheal.
export function consolidateStats(input={}){const result={};for(const [owner,rows] of Object.entries(input||{})){const dst=result[owner]={};for(const [key,row] of Object.entries(rows||{})){const unit=key==='tempest'||key.startsWith('rimuru_')?'rimuru':['leopard','tiger','waterdragon'].includes(key)?'waterqueen':key;const total=dst[unit]??={damage:0,healing:0,taken:0};for(const m of ['damage','healing','taken'])total[m]+=Number.isFinite(row?.[m])?row[m]:0;}}return result;}
export function statKey(a){return a.unitId==='tempest'?'rimuru':isWater(a)?'waterqueen':isRecruit(a.unitId)?'promise1':a.unitId;}
function statRow(s,a){
 if(!a?.owner||!a.unitId)return null;
 s.runStats??={};const player=s.runStats[a.owner]??=( {} );
 return player[statKey(a)]??={damage:0,healing:0,taken:0};
}
function addStat(s,a,key,amount){const row=statRow(s,a);if(row&&Number.isFinite(amount)&&amount>0)row[key]+=amount;}
// A chain has one real HP pool, mirrored on both actors for snapshots and rendering.
export function linkShadowPairs(s){
 for(const e of s.enemies.filter(e=>e.type==='shadowdemon')){
  if(e.linkId)continue;
  const candidates=s.enemies.filter(b=>b!==e&&b.hp>0&&!b.linkId&&!['roarboss','stormboss','dragon','summoner'].includes(b.type));
  const partner=closest(e,candidates.filter(b=>b.type!=='shadowdemon'))||closest(e,candidates);
  if(!partner)continue;
  const hp=e.hp+partner.hp,max=e.maxHp+partner.maxHp;
  e.linkId=partner.id;partner.linkId=e.id;e.hp=partner.hp=hp;e.maxHp=partner.maxHp=max;
 }
}
function linkedPartner(s,e){if(e?.riftBossId||e?.type==='riftfiend')return null;return e?.linkId?(e.unitId?s.allies:s.enemies).find(b=>b.id===e.linkId):null;}
export function linkRecruitPairs(s){for(const a of s.allies){if(a.unitId!=='recruit-shadowdemon'||a.linkId||a.hp<=0||a.ready>s.t||!Number.isInteger(a.partnerAbility?.cell??a.bindCell)||(a.partnerAbility?.cell??a.bindCell)<0)continue;const candidates=s.allies.filter(b=>b!==a&&b.owner===(a.partnerAbility?.owner??a.owner)&&b.cell===(a.partnerAbility?.cell??a.bindCell)&&b.unitId===(a.partnerAbility?.unit??a.bindUnitId)&&(!a.partnerAbility||b.linkKey===a.partnerAbility.key)&&b.hp>0&&!b.linkId&&!b.invulnerable&&eligibleBindTarget(b.unitId));const b=candidates.find(b=>b.deploymentCycle===a.deploymentCycle)||candidates.at(-1);if(!b||b.ready>s.t)continue;const hp=a.hp+b.hp,max=a.maxHp+b.maxHp;a.linkId=b.id;b.linkId=a.id;a.hp=b.hp=hp;a.maxHp=b.maxHp=max;}}


function healEnemy(s,e,amount){if(!e||e.hp<=0||!(amount>0))return 0;const old=e.hp;e.hp=Math.min(e.maxHp,e.hp+amount);const p=linkedPartner(s,e);if(p&&p.hp>0)p.hp=e.hp;return e.hp-old;}
export function enemyLifesteal(e,options={}){const type=e.type||e.unitId?.replace('recruit-','');if(type==='roarboss')return .35;if(type==='shadowdemon')return .10;if(type==='blooddemon')return options.feast?.30:.03;return 0;}
function stealHealth(s,a,amount,b,options){const rate=enemyLifesteal(a,options);if(!rate||amount<=0)return;const restored=healEnemy(s,a,amount*rate);if(restored>0&&a.unitId)addStat(s,a,'healing',restored);if(restored>0&&(a.type==='roarboss'||a.unitId==='recruit-roarboss')&&options.fixedDamage)emitEffect(s,{kind:'ravagerDrain',source:a.id,x:b.x,y:b.y,tx:a.x,ty:a.y,amount:restored});}
export function strike(a,b,damage,sim,options={}){
 if(b.hp<=0&&b.id!=='base'||b.invulnerable||b.immortalUntil>sim.t||b.unitId==='tempest'&&b.form==='assassin'&&b.teleportUntil>sim.t)return 0;
 const airFactor=airDamageFactor(a,b,sim.enemies||[],AIR_DEFS);if(!airFactor)return 0;damage*=airFactor;
 // Damage aura is evaluated at impact, not stored in a.damage, so it expires immediately on death.
 if(a.unitId&&b.type){let bonus=0;for(const u of sim.allies||[])if(u.unitId==='tempest'&&u.form==='heal'&&u.hp>0&&u.ready<=sim.t)bonus+=supportRates(u.tripletWaves).damage;damage*=1+bonus;}
 const dot=!!a.dot;if(a.unitId&&!dot&&a.luckyUntil>sim.t)damage*=1+(a.luckyDamage||0); if(b.unitId&&b.shields>0&&damage>0){b.shields--;emitEffect(sim,{kind:'waterShield',x:b.x,y:b.y});return 0;}
 if(b.type&&inBlood(sim,b))damage*=1.2;
 if(b.horrorUntil>sim.t)damage*=1.1;
 if(b.riftBossId||b.type==='riftfiend'?riftDamageGroup(sim,b):b.linkId)damage*=.7;
 if(!dot&&!options.fixedDamage)damage*=frenzyMultiplier(sim.t);
 if(b.id==='base'){const old=sim.hp;sim.hp=Math.max(0,sim.hp-damage);stealHealth(sim,a,old-sim.hp,b,options);return old-sim.hp;}
 if((b.type==='stormboss'||b.unitId==='recruit-stormboss')&&b.cocoonUntil>sim.t)return 0;
 if(!options.fixedDamage&&b.unitId==='knight'&&!b.pending&&!(b.attackUntil>sim.t)&&!b.meleeContact&&b.pose!=='attack')damage*=0.85;
 let absorbedHp=0;if(b.unitId&&b.hpShield>0&&damage>0){const absorbed=Math.min(b.hpShield,damage);b.hpShield=Math.max(0,b.hpShield-absorbed);absorbedHp=absorbed;damage-=absorbed;if(b.hpShield<1e-8){b.hpShield=0;b.hpShieldMax=0;emitEffect(sim,{kind:'waterShield',x:b.x,y:b.y});}}
 const old=b.hp;
 b.hp=Math.max(0,b.hp-damage);riftDamageReceived(sim,b,old);const riftDead=riftSync(sim,b);const partner=linkedPartner(sim,b),partnerOld=partner?.hp??0;if(partner)partner.hp=b.hp;
 if((b.type==='roarboss'||b.unitId==='recruit-roarboss')&&!b.enraged&&b.hp<=b.maxHp*.5){b.enraged=true;b.hp=Math.max(1,b.hp);b.immortalUntil=sim.t+3;b.next=sim.t+Math.max(0,b.next-sim.t)*.5;emitEffect(sim,{kind:'ravagerRage',source:b.id,x:b.x,y:b.y});}const actual=old-b.hp;stealHealth(sim,a,actual+absorbedHp,b,options);if(b.type)addStat(sim,a,'damage',actual);if(b.unitId)addStat(sim,b,'taken',actual);
 if(b.unitId&&a?.type&&damage>0){b.lastHitAt=sim.t;b.lastHitBy=a.id;}
 if(a?.type==='greed'&&b.unitId){a.damage=(a.damage||0)+coopScale(sim.coop);a.baseDamage=Math.max(a.baseDamage||0,(a.damage||0)*3);a.stealBonus=(a.stealBonus||0)+coopScale(sim.coop);b.damage=Math.max(0,b.damage-1);b.stolenDamage=(b.stolenDamage||0)+1;}
 if(!dot&&b?.type==='greed'&&a?.unitId){b.damage=(b.damage||0)+coopScale(sim.coop);b.baseDamage=Math.max(b.baseDamage||0,(b.damage||0)*3);b.stealBonus=(b.stealBonus||0)+coopScale(sim.coop);a.damage=Math.max(0,a.damage-1);a.stolenDamage=(a.stolenDamage||0)+1;}
 if(!dot){const steal=(thief,victim)=>{thief.damage=(thief.damage||0)+1;thief.stealBonus=(thief.stealBonus||0)+1;victim.stolenByRecruit=(victim.stolenByRecruit||0)+1;};if(b.unitId==='recruit-greed'&&a?.type)steal(b,a);if(a.unitId==='recruit-greed'&&b?.type)steal(a,b);}if(old>0&&b.hp<=0&&b.unitId)promiseDeath(sim,b,emitEffect,addStat);
 if(old>0&&b.hp<=0&&b.unitId&&a?.type==='stormboss')a.dashReady=true;
 if(old>0&&b.hp<=0&&b.unitId==='waterqueen'){for(const spirit of sim.allies.filter(u=>u.parent===b.id)){spirit.hp=0;emitEffect(sim,{kind:'waterSpawn',x:spirit.x,y:spirit.y});}}
 if(old>0&&b.hp<=0&&b.unitId==='sheepherder'){for(const ally of sim.allies.filter(u=>u.hp>0&&u.owner===b.owner&&u.unitId==='sheepherder'&&u!==b)){const healed=healAlly(sim,ally,ally.maxHp*.25);if(healed>0){addStat(sim,b,'healing',healed);emitEffect(sim,{kind:'sheepHeal',source:b.id,target:ally.id,x:ally.x,y:ally.y,amount:healed});}}}
 if(old>0&&b.hp<=0&&b.type){if(b.type==='riftfiend')b.riftDeathAt=sim.t;enemyDeath(sim,b,a);}for(const member of riftDead)if(member.hp<=0){if(member.type==='riftfiend')member.riftDeathAt=sim.t;enemyDeath(sim,member,a);}
 if(partner&&partnerOld>0&&partner.hp<=0){if(partner.unitId){promiseDeath(sim,partner,emitEffect,addStat);if(partner.unitId==='sheepherder')for(const ally of sim.allies.filter(u=>u.hp>0&&u.owner===partner.owner&&u.unitId==='sheepherder')){const healed=healAlly(sim,ally,ally.maxHp*.25);if(healed>0){addStat(sim,partner,'healing',healed);emitEffect(sim,{kind:'sheepHeal',source:partner.id,target:ally.id,x:ally.x,y:ally.y,amount:healed});}}}else enemyDeath(sim,partner,a);}
 return actual+absorbedHp;
}
function enemyDeath(sim,b,a){if(b.deathHandled)return;b.deathHandled=true;
  if(isSpirit(a)){wallet(sim,a.owner).shards++;emitEffect(sim,{kind:'waterShard',x:b.x,y:b.y});}
  sim.enemyDeaths=(sim.enemyDeaths||0)+1;
  for(const enemy of sim.enemies)if(enemy.hp>0&&enemy.id!==b.id){enemy.deadAllies=(enemy.deadAllies||0)+1;}
  if(b.type==='greed'&&!b.distributed){
   b.distributed=true;
   const allies=sim.enemies.filter(e=>e.hp>0&&e.id!==b.id);
   if(allies.length&&b.stealBonus>0){
    const share=b.stealBonus/allies.length;
    for(const ally of allies){ally.damage=(ally.damage||0)+share;ally.baseDamage=Math.max(ally.baseDamage||0,(ally.damage||0)*3);ally.inheritedDamage=(ally.inheritedDamage||0)+share;}
    emitEffect(sim,{kind:'greed',x:b.x,y:b.y,targets:allies.map(a=>({id:a.id,x:a.x,y:a.y,amount:a.type==='greed'?share*3:share}))});
   }
  }
  const reward={id:b.id,wave:sim.number,x:b.x,y:b.y,crystals:crystalDrop(b.type)};sim.kills.push(reward);sim.rewardLedger??={};sim.rewardLedger['w'+sim.number+'_'+b.id]=reward;
}
// Deterministic, local spatial buckets prevent overlapping co-op sprites without pairwise O(n²) collision scans.
export function separate(allies,dt){const buckets=new Map(),size=4.2,offsets=new Map();for(const a of allies){if(a.unitId==='recruit-dragon')continue;const ix=Math.floor(a.x/size),iy=Math.floor(a.y/size);for(let x=ix-1;x<=ix+1;x++)for(let y=iy-1;y<=iy+1;y++)for(const b of buckets.get(x+','+y)||[]){let u=a.x-b.x,v=(a.y-b.y)*1.157,d=Math.hypot(u,v);if(d<.001){u=1;v=.2;d=1;}if(d>=3.8)continue;const n=Math.min(2.1*dt,(3.8-d)*.15),dx=u/d*n,dy=v/d*n/1.157;for(const [c,sign] of [[a,1],[b,-1]]){if(c.unitId==='looter'||c.unitId==='sniper'||c.unitId==='promise1'||c.unitId==='recruit-summoner'||c.unitId==='recruit-guard'&&c.pose==='idle'||c.unitId==='recruit-dragon'||c.unitId==='tempest'&&c.form==='heal'||c.pose==='attack'||c.pose==='transform'||c.meleeContact)continue;const q=offsets.get(c)||[0,0];q[0]+=dx*sign;q[1]+=dy*sign;offsets.set(c,q);}}const k=ix+','+iy;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(a);}for(const [a,[dx,dy]] of offsets){a.x=clamp(a.x+clamp(dx,-2.1*dt,2.1*dt),25,75);a.y=clamp(a.y+clamp(dy,-2.1*dt,2.1*dt),27,89);}}
export function stepCombat(s,dt,defs,unitDamage){if(s.done)return;s.t+=dt;const t=s.t;s.effects=(s.effects||[]).filter(f=>t-f.at<(f.kind==='ravagerRoar'?4.6:3));const aliveE=()=>s.enemies.filter(e=>e.hp>0),aliveA=()=>s.allies.filter(a=>a.hp>0&&a.ready<=t);for(const a of s.allies)if(a.unitId==='tempest'&&a.form==='assassin')a.tripletUntargetable=a.teleportUntil>t;const targetableA=()=>aliveA().filter(a=>!a.tripletUntargetable);
 for(const e of aliveE()){for(const [id,b] of Object.entries(e.bleeds||{})){while(b.left>0&&t+1e-8>=b.next&&e.hp>0){strike({unitId:'tiger',owner:b.owner,dot:true},e,(b.damage??e.maxHp*.006),s);b.left--;b.next+=1;}if(!b.left)delete e.bleeds[id];}}
 for(const a of aliveA())if(a.bloodAffliction){const b=a.bloodAffliction;while(b.left>0&&a.hp>0&&t+1e-8>=b.next){const source=s.enemies.find(e=>e.id===b.source);const attacker=source||{type:'blooddemon',hp:0};strike(attacker,a,ENEMY_SKILL.bleed*enemyPower(s.number,s.coop),s,{fixedDamage:true});if(a.hp>0)strike(attacker,a,ENEMY_SKILL.scorch*enemyPower(s.number,s.coop),s,{fixedDamage:true});b.left--;b.next+=1;}if(!b.left||a.hp<=0)delete a.bloodAffliction;}
 linkRecruitPairs(s);
 for(const e of aliveE())if(e.recruitBlood){const b=e.recruitBlood;while(b.left>0&&e.hp>0&&t+1e-8>=b.next){const source=s.allies.find(a=>a.id===b.source)||{unitId:'recruit-blooddemon',hp:0};if(source.owner){strike(source,e,b.bleed??2.625,s,{fixedDamage:true});if(e.hp>0)strike(source,e,b.scorch??3.5,s,{fixedDamage:true});}else{strike({dot:true},e,b.bleed??2.625,s,{fixedDamage:true});if(e.hp>0)strike({dot:true},e,b.scorch??3.5,s,{fixedDamage:true});}b.left--;b.next+=1;}if(!b.left||e.hp<=0)delete e.recruitBlood;}
 const screen=airScreen(s,aliveA(),aliveE(),defs);
 // Compute the flock assignments once per simulation step, not once for each sheep.
 const guardGroups=new Map(),sheepTargets=new Map(),guardedBy=new Map();
 for(const sheep of aliveA())if(sheep.unitId==='sheepherder'&&(sheep.transformUntil??0)<=t){const g=guardTargetAlly(s,sheep);if(g){guardedBy.set(sheep,g);if(!guardGroups.has(g))guardGroups.set(g,[]);guardGroups.get(g).push(sheep);}}
 for(const [g,flock] of guardGroups){flock.sort((u,v)=>String(u.id).localeCompare(String(v.id)));for(const excess of flock.splice(MAX_GUARDS))guardedBy.delete(excess);for(const [a,e] of guardAssignments(g,flock,aliveE().filter(e=>!defs[e.type]?.flying||airOnly(aliveE(),defs))))sheepTargets.set(a,e);}

 for(const a of aliveA()){
  if(a.hp<=0)continue;
  statRow(s,a);a.meleeContact=false;applyLuckyCooldown(a,t,dt);if(a.unitId==='looter'){stepLooter(s,a,{strike,emit:emitEffect,aliveE,aliveA,dist});continue;}if(isPromise(a.unitId)||isRecruit(a.unitId)){stepPromise(s,a,defs,dt,{strike,emit:emitEffect,move,closest,dist,aliveE,aliveA,addStat});continue;} if(isWater(a)){stepWater(s,a,defs,dt,{strike,emit:emitEffect,move,closest,dist,aliveE});continue;}
  if(a.unitId==='spear'){
   const change=pose=>{if(a.pose!==pose){a.pose=pose;a.poseAt=t;}};
   const aim=e=>{a.aim={x:e.x,y:e.y,flying:!!defs[e.type]?.flying};};
   const launch=(e,opening)=>{aim(e);const damage=spearDamage(a,e,opening);const fx=emitEffect(s,{kind:'spearThrow',source:a.id,target:e.id,x:a.x,y:a.y,tx:e.x,ty:e.y,toAir:!!defs[e.type]?.flying,special:opening,duration:SPEAR_TIMING.flight,hit:false});fx.at=t+SPEAR_TIMING.release;a.pending={id:e.id,at:fx.at+SPEAR_TIMING.flight,damage,fx};a.attackUntil=t+SPEAR_TIMING.end;a.next=t+SPEAR.attackEvery;a.attacks++;a.poseAt=t;a.pose=opening?'special':'attack';};
   if(a.pending){const shot=a.pending,victim=aliveE().find(e=>e.id===shot.id);if(victim){aim(victim);shot.fx.tx=victim.x;shot.fx.ty=victim.y;}if(t+1e-8>=shot.at){if(victim){shot.fx.hit=true;if(strike(a,victim,shot.damage,s)>0)recordSpearHit(a,victim);}a.pending=null;}continue;}
   if(!a.spearOpeningChecked){a.spearOpeningChecked=true;if(a.deploymentCycle===0){const e=spearTarget(aliveE());if(e){launch(e,true);continue;}}}
   if(t<a.attackUntil)continue;
   const eligible=aliveE(),e=eligible.find(b=>b.id===a.spearTarget&&dist(a,b)<=a.range)||closest(a,eligible);
   if(e)aim(e);
   if(t<a.attackUntil+SPEAR_TIMING.recharge&&a.attacks){change('reload');continue;}
   if(!e){change('idle');continue;}
   if(dist(a,e)>a.range){change('walk');move(a,e,SPEAR.speed,dt,a.range-.1);continue;}
   change('idle');if(t+1e-8>=a.next)launch(e,false);continue;
  }
  if(a.unitId==='sheepherder'){
   if((a.transformUntil??0)>t){a.pose='transform';continue;}
   const guarded=guardedBy.get(a),ground=aliveE().filter(e=>!defs[e.type]?.flying||airOnly(aliveE(),defs));
   const speed=guarded?unitMoveSpeed(guarded):0,guardSpeed=speed>0?speed*1.5:a.baseSpeed||4.2,range=a.range||3.9;
   if(a.pending||t<a.attackUntil){a.pose='attack';if(a.pending&&t>=a.pending.at){const victim=aliveE().find(e=>e.id===a.pending.id);if(victim&&dist(a,victim)<=5.2&&(!guarded||sheepGuardDistance(victim,guarded)<=GUARD_RADIUS+.65))strike(a,victim,a.pending.damage,s);a.pending=null;}continue;}
   let target=null;
   if(guarded){target=sheepTargets.get(a)||null;if(target?.hp<=0)target=null;}
   else target=closest(a,ground);
   a.guardIntercept=target?.id??null;a.guardProtected=guarded?.id??null;
   if(!target){if(guarded){const flock=guardGroups.get(guarded)||[a];const i=flock.indexOf(a),angle=-Math.PI/2+2*Math.PI*Math.max(0,i)/Math.max(1,flock.length);const p={x:guarded.x+Math.cos(angle)*4.2,y:guarded.y+Math.sin(angle)*3.8};const settled=move(a,p,guardSpeed,dt,.7);if(!settled&&a.pose!=='walk')a.walkAt=t;a.pose=settled?'idle':'walk';}else a.pose='idle';continue;}
   a.aim={x:target.x,y:target.y,flying:false};
   if(dist(a,target)>range){const p=insideGuard(target,guarded,GUARD_RADIUS-.12);if(a.pose!=='walk')a.walkAt=t;const settled=move(a,p,guardSpeed,dt,guarded&&sheepGuardDistance(target,guarded)>GUARD_RADIUS?.15:range-.15);a.pose=settled?'idle':'walk';continue;}
   a.meleeContact=true;a.pose='idle';if(t<a.next)continue;a.attacks++;a.pending={id:target.id,at:t+.27,damage:a.damage};a.attackUntil=t+SHEEP_ATTACK_DURATION;a.next=t+(a.spa||1.6);a.pose='attack';a.poseAt=t;continue;
  }
  const special=a.unitId==='tempest',sniper=a.unitId==='sniper',form=formOf(a.form),f=FORMS[form],p=perks(a.rank),sameOwnerTempests=special?s.allies.filter(u=>u.hp>0&&u.unitId==='tempest'&&u.owner===a.owner):[],eligible=aliveE().filter(e=>sniper||special&&form==='ranged'||!defs[e.type].flying||airOnly(aliveE(),defs));let e=special&&form!=='heal'?(eligible.find(b=>b.id===a.targetId)||closest(a,eligible)):closest(a,eligible);
  if(meleeGround(a)&&e&&dist(a,e)<=(special?f.range:4.2)+.25)a.meleeContact=true;
  if(special&&form!=='heal'&&a.targetId!==e?.id){a.targetId=e?.id??null;a.engaged=false;}
  if(special&&sameOwnerTempests.length>1){a.pose='idle';continue;}
  if(sniper){
   if(a.pending){
    const shot=a.pending, victim=aliveE().find(e=>e.id===shot.id);
    if(victim){if(shot.stage===1)a.aim={x:victim.x,y:victim.y,flying:!!defs[victim.type].flying};if(shot.fx){shot.fx.tx=victim.x;shot.fx.ty=victim.y;}}
    if(t+1e-8>=shot.at){
     if(victim){
      if(shot.fx)shot.fx.hit=true;
      strike(a,victim,shot.damage,s);
      if(shot.hyper&&shot.stage===1){
       const second=closest(victim,aliveE().filter(b=>b.id!==victim.id));
       if(second){const fx=emitEffect(s,{kind:'sniperShot',x:victim.x,y:victim.y,fromAir:!!defs[victim.type].flying,tx:second.x,ty:second.y,toAir:!!defs[second.type].flying,hyper:true,bounce:true,duration:SHOT_TIMING.bounce,hit:false});a.pending={id:second.id,at:t+SHOT_TIMING.bounce,damage:shot.damage,hyper:true,stage:2,fx};a.attackUntil=t+SHOT_TIMING.bounce+.20;a.pose='attack';continue;}
      }
     }
     a.pending=null;
    }
    a.pose='attack';continue;
   }
   if(t<a.attackUntil){a.pose='attack';continue;}
   if(t+1e-8<a.next){a.pose=t-(a.shotAt??-100)<2.30?'reload':'idle';if(e)a.aim={x:e.x,y:e.y,flying:!!defs[e.type].flying};continue;}
   if(e)a.aim={x:e.x,y:e.y,flying:!!defs[e.type].flying};if(!e||dist(a,e)>SNIPER.range){a.pose='idle';continue;}
   a.attacks++;a.shotAt=t;const hyper=a.attacks%3===0;a.aim={x:e.x,y:e.y,flying:!!defs[e.type].flying};
   const fx=emitEffect(s,{kind:'sniperShot',x:a.x+(e.x<a.x?-3.4:3.4),y:a.y-3.0,fromAir:false,tx:e.x,ty:e.y,toAir:!!defs[e.type].flying,hyper,bounce:false,duration:SHOT_TIMING.first,hit:false});
   fx.at=t+SHOT_TIMING.windup;a.pending={id:e.id,at:fx.at+SHOT_TIMING.first,damage:a.damage,hyper,stage:1,fx};a.attackUntil=t+SHOT_TIMING.end;a.next=t+SNIPER.attackEvery;a.pose='attack';continue;
  }
  if(special&&form==='heal'){a.stationary=true;a.pose='idle';const rate=supportRates(a.tripletWaves);while(t+1e-8>=a.next){for(const ally of aliveA())addStat(s,a,'healing',healEnemy(s,ally,ally.maxHp*rate.heal));a.next+=1;}continue;}
  if(a.pending?.ranged){const tracking=aliveE().find(e=>e.id===a.pending.id);if(tracking)a.aim={x:tracking.x,y:tracking.y,flying:!!defs[tracking.type].flying};}
  if(t<a.attackUntil||a.pending){a.pose=t<a.attackUntil?'attack':'idle';if(a.pending&&t>=a.pending.at){const victim=aliveE().find(e=>e.id===a.pending.id);const projected=a.pending.ranged===true||a.pending.ranged==='sniper';if(victim&&(projected||dist(a,victim)<=5.2)){if(projected)a.aim={x:victim.x,y:victim.y,flying:!!defs[victim.type].flying};strike(a,victim,a.pending.damage,s);if(a.pending.ranged===true)for(const other of aliveE())if(other!==victim&&splashContains(victim,other))strike(a,other,a.pending.damage*p.splash,s);}a.pending=null;}continue;}
  if(!e){const slot=screen.get(a.id);if(slot){const speed=special?f.speed:KNIGHT.speed;a.pose=move(a,slot,speed,dt,.25)?'idle':'walk';}else a.pose='idle';continue;}
  const range=special?f.range:4.2,speed=special?f.speed:KNIGHT.speed;
  if(special&&form==='ranged'&&rangedRetreat(a,aliveA(),aliveE(),t,dt,speed*1.25))continue;
  if(dist(a,e)>range){move(a,e,speed,dt,range-.1);a.pose='walk';continue;}
  a.meleeContact=meleeGround(a);a.pose='idle';if(t<a.next)continue;const buff={damage:1,speed:1};a.attacks++;let damage=a.damage;
  if(special&&form==='assassin'&&a.attacks%p.teleportEvery===0){const others=eligible.filter(b=>b.id!==e.id);e=others.reduce((best,b)=>!best||b.hp<best.hp||b.hp===best.hp&&dist(a,b)<dist(a,best)?b:best,null)||e;a.targetId=e.id;a.x=clamp(e.x,25,75);a.y=clamp(e.y+3.3,27,89);damage*=2;a.teleportUntil=t+.5;a.tripletUntargetable=true;}
  const ranged=special&&form==='ranged';if(ranged)a.engaged=true;a.pending={id:e.id,at:t+(ranged?RANGED_TIMING.impact:special?ASSASSIN_TIMING.impact:.21),damage,ranged};a.aim={x:e.x,y:e.y,flying:!!defs[e.type].flying};a.attackUntil=t+(ranged?RANGED_TIMING.end:special?ASSASSIN_TIMING.end:.42);a.next=t+(special?f.attackEvery:KNIGHT.attackEvery/1000);a.pose='attack';
 }

for(const e of aliveE()){
if(e.hp<=0)continue;
if(e.type==='shadowdemon'||e.type==='blooddemon'){
 if(e.demonPending&&t+1e-8>=e.demonPending.at){const p=e.demonPending;e.demonPending=null;
  const area=(a,w,h)=>Math.abs(a.x-p.x)<=w*3&&Math.abs(a.y-p.y)<=h*2.7;
  if(p.kind==='shadowSpear'){emitEffect(s,{kind:'shadowSpear',source:e.id,x:p.x,y:p.y});for(const a of aliveA())if(area(a,2,2)){const dealt=strike(e,a,p.damage??e.damage,s);if(dealt>0&&a.hp>0)a.horrorUntil=t+5;}if(p.target==='base')strike(e,base,e.baseDamage,s);}
  else if(p.kind==='bloodScythe'){e.bloodStacks=Math.max(0,(e.bloodStacks||0)-3);emitEffect(s,{kind:'bloodScythe',source:e.id,x:p.x,y:p.y,sx:e.x,sy:e.y});for(const a of aliveA())if(area(a,3,3)){const dealt=strike(e,a,ENEMY_SKILL.bloodScythe*enemyPower(s.number,s.coop),s);if(dealt>0&&a.hp>0&&!a.bloodAffliction)a.bloodAffliction={source:e.id,left:5,next:t+1};}}
  else if(p.kind==='bloodBasic'){const feast=(e.bloodHits||0)>0&&e.bloodHits%3===0;let dealt=0;emitEffect(s,{kind:'bloodBasic',source:e.id,x:p.x,y:p.y,sx:e.x,sy:e.y});for(const a of aliveA())if(area(a,3,2)&&!a.flying)dealt+=strike(e,a,p.damage,s,{feast});if(area(base,3,2))dealt+=strike(e,base,e.baseDamage,s,{feast});if(dealt>0)e.bloodHits=(e.bloodHits||0)+1;}
  else if(p.kind==='shadowBasic'){const victim=aliveA().find(a=>a.id===p.target);if(victim&&dist(e,victim)<=6.5)strike(e,victim,p.damage,s);else if(p.target==='base')strike(e,base,e.baseDamage,s);emitEffect(s,{kind:'shadowBasic',source:e.id,x:p.x,y:p.y,sx:e.x,sy:e.y});}
  
 }
 if(e.demonPending||t<e.attackUntil){if(e.demonPending)e.pose=['shadowSpear','bloodScythe'].includes(e.demonPending.kind)?'cast':'attack';continue;}
 if(e.shadowQueued){const p=e.shadowQueued;e.shadowQueued=null;e.aim={x:p.x,y:p.y};e.demonFacing=p.x<e.x?'left':p.x>e.x?'right':(e.demonFacing||'right');e.demonPoseAt=t;e.demonImpactAt=t+DEMON_TIMING.shadowImpact;e.demonPending={kind:'shadowSpear',x:p.x,y:p.y,at:e.demonImpactAt};e.attackUntil=t+DEMON_TIMING.shadowCast;e.pose='cast';emitEffect(s,{kind:'shadowWarning',source:e.id,x:p.x,y:p.y,sx:e.x,sy:e.y});continue;}
 if(e.type==='blooddemon'&&(e.bloodStacks||0)>=3){const victim=enemyTarget(e,aliveA());if(victim){e.aim={x:victim.x,y:victim.y};e.demonFacing=victim.x<e.x?'left':victim.x>e.x?'right':(e.demonFacing||'right');e.demonPoseAt=t;e.demonImpactAt=t+DEMON_TIMING.bloodCharge;e.demonPending={kind:'bloodScythe',x:victim.x,y:victim.y,at:e.demonImpactAt};e.attackUntil=e.demonImpactAt+DEMON_TIMING.bloodRecovery;e.pose='cast';emitEffect(s,{kind:'bloodWarning',source:e.id,x:victim.x,y:victim.y,sx:e.x,sy:e.y});continue;}}
}
if(e.type==='roarboss'&&e.roarLeft>0){e.pose='roar';while(e.roarLeft>0&&t+1e-8>=e.roarNext){const i=21-e.roarLeft;emitEffect(s,{kind:'ravagerPulse',source:e.id,x:e.roarX,y:e.roarY,pulse:i});for(const a of aliveA())if(Math.abs(a.x-e.roarX)<=15&&Math.abs(a.y-e.roarY)<=13.5)strike(e,a,ENEMY_SKILL.roar*enemyPower(s.number,s.coop),s,{fixedDamage:true});e.roarLeft--;e.roarNext+=RAVAGER_TIMING.pulseInterval;}if(e.roarLeft===0){e.attackUntil=e.roarEnd;e.next=e.roarEnd;}continue;}
if(e.type==='roarboss'&&e.roarEnd>t){e.pose='roar';continue;}
if(e.knockback){const k=e.knockback,f=Math.min(1,Math.max(0,(t-k.start)/(k.end-k.start))),ease=1-(1-f)**2;e.x=k.x+(k.tx-k.x)*ease;e.y=k.y+(k.ty-k.y)*ease;if(f>=1)e.knockback=null;else continue;}
const rates=waterRates(e,t);if(rates.attack<1&&e.next>t-dt)e.next+=dt*(1-rates.attack);if(!rates.attack&&!(e.cocoonUntil>0)){if(e.chargeUntil>0)e.chargeUntil+=dt;if(e.attackUntil>t-dt)e.attackUntil+=dt;e.pose='idle';continue;}
const d=defs[e.type];if(e.type==='riftfiend'){stepRift(s,e,dt,{aliveA:targetableA,move,dist,closest,strike,emit:emitEffect,defs,power:enemyPower(s.number,s.coop),rates,base});continue;}if(e.type==='summoner'){
 const dragon=aliveE().find(x=>x.type==='dragon');e.pose='idle';
 if(dragon&&t+1e-8>=e.healNext-.9&&e.healCastFor!==e.healNext){e.healCastFor=e.healNext;e.castAt=t;emitEffect(s,{kind:'dragonHealCharge',source:e.id,target:dragon.id,x:e.x,y:e.y,tx:dragon.x,ty:dragon.y,duration:Math.max(.05,e.healNext-t)});}
 if(t+1e-8>=e.healNext){e.healNext+=1.5;if(dragon){const oldHp=dragon.hp;dragon.hp=Math.min(dragon.maxHp,dragon.hp+10*coopScale(s.coop));emitEffect(s,{kind:'dragonHeal',source:e.id,target:dragon.id,x:e.x,y:e.y,tx:dragon.x,ty:dragon.y,amount:dragon.hp-oldHp});e.attackUntil=t+.5;}}
 if(dragon&&t<e.attackUntil)e.pose='heal';else if(dragon&&e.healCastFor===e.healNext)e.pose='charge';continue;}
const post={x:e.postX,y:e.postY};let target=enemyTarget(e,aliveA());if(e.riftGuard){const boss=s.enemies.find(b=>b.id===e.riftGuard&&b.hp>0);if(boss){target=closest(e,targetableA().filter(a=>!a.flying&&!a.invulnerable&&dist(a,boss)<=17));if(!target){e.pose=move(e,riftGuardPosition(e,boss),4,dt)?'idle':'walk';continue;}}}if(!target)e.locked=null;
const slow=(e.slowUntil>t?1-e.slow:1)*rates.move;
if(e.type==='guard'&&!target){e.pose=move(e,post,3.25*slow,dt)?'idle':'walk';continue;}
if(e.type==='stormboss'&&e.cocoonUntil){e.pose='cocoon';if(t>=e.cocoonUntil){e.cocoonUntil=0;e.pose='idle';const count=e.deadAllies||0,hpPct=count*10,dmgPct=count*5;const gain=e.maxHp*hpPct/100;if(gain>0){e.maxHp+=gain;e.hp+=gain;e.damage*=1+dmgPct/100;e.baseDamage*=1+dmgPct/100;}emitEffect(s,{kind:'hatch',x:e.x,y:e.y,target:e.id,hpPct,dmgPct});}continue;}
if(e.type==='stormboss'&&t>=e.gatherReady&&t>=e.attackUntil&&!e.dashReady){e.gatherReady=t+25;e.cocoonUntil=t+10;e.attackUntil=e.cocoonUntil;e.pose='cocoon';continue;}
if(e.type==='stormboss'&&e.dashReady&&t>=e.attackUntil){e.dashReady=false;const victim=closest(e,targetableA().filter(a=>!a.invulnerable));if(victim){const ox=e.x,oy=e.y;e.x=clamp(victim.x,25,75);e.y=clamp(victim.y-1.2,27,89);strike(e,victim,(e.damage||d.damage)*0.5,s);e.locked=victim.hp>0?victim.id:null;e.attackUntil=t+.35;e.pose='dash';emitEffect(s,{kind:'warlordDash',source:e.id,x:ox,y:oy,tx:e.x,ty:e.y});continue;}}
const b=target||base,goal=target||{x:e.baseX,y:e.baseY};const speed=(e.type==='shadowdemon'?promiseStats('promise3',1,1).speed:e.type==='blooddemon'?FORMS.assassin.speed:e.type==='warrior'?3.25*.85:e.type==='dragon'?3.8:e.type==='stormboss'?3.25*.85:3.25)*slow,range=e.type==='dragon'?10:e.type==='shadowdemon'?30:e.type==='stormboss'?4.6:4.1;
if(e.type==='roarboss'&&e.roarQueued&&t>=e.attackUntil){e.roarQueued=false;e.roarX=e.x;e.roarY=e.y;e.roarLeft=RAVAGER_TIMING.pulses;e.roarNext=t+RAVAGER_TIMING.windup;e.roarStart=t;e.roarEnd=t+RAVAGER_ROAR_DURATION;e.pose='roar';emitEffect(s,{kind:'ravagerRoar',source:e.id,x:e.x,y:e.y});continue;}
if(e.type==='dragon'&&e.chargeUntil){e.pose='charge';if(t>=e.chargeUntil){e.chargeUntil=0;e.claws=0;e.fireUntil=t+.85;e.attackUntil=e.fireUntil;e.next=t+1.1;const p=e.aim;emitEffect(s,{kind:'dragonFire',source:e.id,x:e.x,y:e.y,tx:p.x,ty:p.y});for(const a of aliveA())if(Math.abs(a.x-p.x)<=12&&Math.abs(a.y-p.y)<=5.4)strike(e,a,Math.max(0,d.fireDamage*enemyPower(s.number,s.coop)-(e.stolenByRecruit||0)),s);if(Math.abs(base.x-p.x)<=12&&Math.abs(base.y-p.y)<=5.4)strike(e,base,d.fireBaseDamage*enemyPower(s.number,s.coop),s);e.pose='fire';}continue;}
if(t<e.attackUntil){e.pose=e.fireUntil>t?'fire':e.pose==='dash'?'dash':'attack';continue;}
if(dist(e,goal)>(target?range:.1)){if(e.type==='roarboss'&&e.pose!=='walk')e.walkAt=t;if(isDemon(e.type)){if(e.pose!=='walk')e.demonPoseAt=t;e.aim={x:goal.x,y:goal.y};if(Math.abs(goal.x-e.x)>.12)e.demonFacing=goal.x<e.x?'left':'right';}move(e,goal,speed,dt,target?range-.05:0);e.pose=e.type==='dragon'?'hover':'walk';continue;}
e.pose='idle';if(t<e.next)continue;if(target)e.locked=target.id;
if(e.type==='shadowdemon'||e.type==='blooddemon'){
 e.demonAttacks=(e.demonAttacks||0)+1;
 if(e.type==='shadowdemon'){e.aim={x:b.x,y:b.y};e.demonFacing=b.x<e.x?'left':'right';e.demonPoseAt=t;e.demonImpactAt=t+DEMON_TIMING.shadowImpact;e.demonPending={kind:'shadowSpear',target:b.id,x:b.x,y:b.y,at:e.demonImpactAt,damage:Math.max(0,unitDamage(e,t*1000,s.number)-(e.stolenByRecruit||0))};e.attackUntil=t+DEMON_TIMING.shadowCast;e.next=t+7;e.pose='cast';emitEffect(s,{kind:'shadowWarning',source:e.id,x:b.x,y:b.y,sx:e.x,sy:e.y});continue;}
 e.aim={x:b.x,y:b.y};if(Math.abs(b.x-e.x)>.1)e.demonFacing=b.x<e.x?'left':'right';e.demonPoseAt=t;e.demonImpactAt=t+DEMON_TIMING.impact;e.demonPending={kind:e.type==='blooddemon'?'bloodBasic':'shadowBasic',target:b.id,x:b.x,y:b.y,at:e.demonImpactAt,damage:Math.max(0,unitDamage(e,t*1000,s.number)-(e.stolenByRecruit||0))};e.attackUntil=t+DEMON_TIMING.attack;e.next=t+d.attackEvery/1000;e.pose='attack';continue;
}
if(e.type==='dragon'){e.aim={x:b.x,y:b.y};if(e.claws>=3){e.chargeUntil=t+3;e.pose='charge';continue;}e.claws++;emitEffect(s,{kind:'dragonClaw',source:e.id,target:target?.id||'base',x:e.x,y:e.y,tx:b.x,ty:b.y});for(const a of aliveA())if(Math.abs(a.x-b.x)<=6&&Math.abs(a.y-b.y)<=5.4)strike(e,a,Math.max(0,e.damage-(e.stolenByRecruit||0)),s);if(Math.abs(base.x-b.x)<=6&&Math.abs(base.y-b.y)<=5.4)strike(e,base,e.baseDamage,s);e.attackUntil=t+.65;e.next=t+2;}
else{if(e.type==='roarboss'||e.type==='stormboss'){e.aim={x:b.x,y:b.y};emitEffect(s,{kind:e.type==='roarboss'?'ravagerPunch':'warlordSlash',source:e.id,x:e.x,y:e.y,tx:b.x,ty:b.y});}strike(e,b,target?Math.max(0,unitDamage(e,t*1000,s.number)-(e.stolenByRecruit||0)):e.type==='greed'?unitDamage(e,t*1000,s.number):e.baseDamage,s);e.attackUntil=t+(e.type==='roarboss'?ravagerPunchDuration(e.enraged,(e.punches||0)+1):e.type==='stormboss'?.65:.45);e.next=t+d.attackEvery/1000/(e.type==='roarboss'&&e.enraged?2:1);if(e.type==='roarboss'){e.punchAt=t;e.punchDuration=e.attackUntil-t;e.punches=(e.punches||0)+1;if(e.punches%6===0)e.roarQueued=true;}}
e.pose='attack';}
 for(const dead of [...s.allies,...s.enemies])if(dead.hp<=0&&!dead.gemCounted164){dead.gemCounted164=true;for(const living of [...s.allies,...s.enemies])if(living.hp>0&&(living.type==='blooddemon'||living.unitId==='recruit-blooddemon'))living.bloodStacks=(living.bloodStacks||0)+1;}s.allies=s.allies.filter(a=>a.hp>0);separate(aliveA(),dt);for(const a of aliveA())if(a.unitId==='sheepherder'&&(a.transformUntil??0)<=t){const g=guardedBy.get(a);if(g){const p=insideGuard(a,g);a.x=p.x;a.y=p.y;}}if(!aliveE().length||s.hp<=0)s.done=true;
}

export function snapshot(s){return {number:s.number,t:s.t,hp:s.hp,done:s.done,...(s.waveFinish?{waveFinish:s.waveFinish}:{}),...(s.waveFinishes?{waveFinishes:s.waveFinishes}:{}),enemies:s.enemies.map(({id,type,hp,maxHp,x,y,pose,attackUntil,chargeUntil,fireUntil,aim,damage,deadAllies,cocoonUntil,inheritedDamage,stealBonus,baseDamage,hydroUntil,chillUntil,freezeUntil,castAt,healNext,enraged,immortalUntil,roarStart,roarEnd,roarLeft,punches,walkAt,punchAt,punchDuration,linkId,bloodStacks,demonAttacks,bloodHits,demonPoseAt,demonImpactAt,demonFacing,riftBossId,riftGuard,riftStacks,riftHits,riftPortals,riftPoseAt,riftDuration,riftDeathAt})=>({id,type,hp,maxHp,x,y,pose,attackUntil,chargeUntil,fireUntil,damage,deadAllies,cocoonUntil,inheritedDamage,stealBonus,baseDamage,...(linkId?{linkId}:{}),...(riftBossId?{riftBossId}:{}),...(riftGuard?{riftGuard}:{}),...(riftStacks!=null?{riftStacks}:{}),...(riftHits!=null?{riftHits}:{}),...(riftPortals?.length?{riftPortals}:{}),...(riftPoseAt!=null?{riftPoseAt,riftDuration}:{}),...(riftDeathAt!=null?{riftDeathAt}:{}),...(bloodStacks!=null?{bloodStacks}:{}),...(demonAttacks!=null?{demonAttacks}:{}),...(bloodHits!=null?{bloodHits}:{}),...(Number.isFinite(demonPoseAt)?{demonPoseAt}:{}),...(Number.isFinite(demonImpactAt)?{demonImpactAt}:{}),...(demonFacing?{demonFacing}:{}),...(enraged?{enraged:true}:{}),...(immortalUntil?{immortalUntil}:{}),...(roarStart!=null?{roarStart,roarEnd,roarLeft}:{}),...(punches?{punches}:{}),...(Number.isFinite(walkAt)?{walkAt}:{}),...(Number.isFinite(punchAt)?{punchAt,punchDuration}:{}),...(Number.isFinite(castAt)?{castAt}:{}),...(Number.isFinite(healNext)?{healNext}:{}),...(hydroUntil?{hydroUntil}:{}),...(chillUntil?{chillUntil}:{}),...(freezeUntil?{freezeUntil}:{}),...(aim?{aim}:{})})),allies:s.allies.map(({id,owner,unitId,cell,linkKey,form,hp,maxHp,x,y,pose,attackUntil,ready,rank,level,damage,aim,teleportUntil,tripletWaves,shotAt,shields,hpShield,hpShieldMax,spinAt,spinInterval,poseAt,walkAt,walkFacing,transformAt,transformUntil,fireUntil,chargeUntil,cocoonUntil,fireDamage,capturedWave,sourceIndex,flying,stealBonus,deadAllies,horrorUntil,bloodAffliction,linkId,bloodStacks,demonPoseAt,demonImpactAt,demonFacing,enraged,immortalUntil,guardCell,guardUnitId,spa,range,baseSpeed,luckyUntil,luckyDamage,luckySpeed,lootPhase,lootCell,lootUnit})=>({id,owner,unitId,...(Number.isInteger(cell)?{cell}:{}),...(typeof linkKey==='string'?{linkKey}:{}),form,hp,maxHp,x,y,pose,attackUntil,ready,rank,level,damage,...(linkId?{linkId}:{}),...(bloodStacks!=null?{bloodStacks}:{}),...(Number.isFinite(demonPoseAt)?{demonPoseAt}:{}),...(Number.isFinite(demonImpactAt)?{demonImpactAt}:{}),...(demonFacing?{demonFacing}:{}),...(enraged?{enraged:true}:{}),...(immortalUntil?{immortalUntil}:{}),...(horrorUntil?{horrorUntil}:{}),...(bloodAffliction?{bloodAffliction}:{}),...(chargeUntil!=null?{chargeUntil}:{}),...(cocoonUntil!=null?{cocoonUntil}:{}),...(fireDamage!=null?{fireDamage}:{}),...(capturedWave!=null?{capturedWave}:{}),...(sourceIndex!=null?{sourceIndex}:{}),...(flying!=null?{flying}:{}),...(stealBonus!=null?{stealBonus}:{}),...(deadAllies!=null?{deadAllies}:{}),...(shields!=null?{shields}:{}),...(hpShield!=null?{hpShield,hpShieldMax:hpShieldMax??hpShield}:{}),...(Number.isFinite(poseAt)?{poseAt}:{}),...(Number.isFinite(walkAt)?{walkAt}:{}),...(walkFacing?{walkFacing}:{}),...(Number.isFinite(transformAt)?{transformAt}:{}),...(Number.isFinite(transformUntil)?{transformUntil}:{}),...(Number.isFinite(fireUntil)?{fireUntil}:{}),...(Number.isFinite(spinAt)?{spinAt,spinInterval:spinInterval??22}:{}),...(aim?{aim}:{}),...(teleportUntil?{teleportUntil}:{}),...(Number.isInteger(tripletWaves)?{tripletWaves}:{}),...(Number.isFinite(shotAt)?{shotAt}:{}),...(guardCell!=null?{guardCell}:{}),...(guardUnitId?{guardUnitId}:{}),...(spa!=null?{spa}:{}),...(range!=null?{range}:{}),...(baseSpeed!=null?{baseSpeed}:{}),...(luckyUntil?{luckyUntil,luckyDamage,luckySpeed}:{}),...(lootPhase?{lootPhase,lootCell,lootUnit}:{})})),looterRanks:s.looterRanks||{},tripletFirstWave:s.tripletFirstWave||{},kills:s.kills,rewardLedger:s.rewardLedger||{},effects:s.effects||[],runStats:s.runStats||{},waterShop:s.waterShop||{},bloodPools:s.bloodPools||[]};}
