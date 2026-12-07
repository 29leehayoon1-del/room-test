import {RAVAGER_TIMING,RAVAGER_ROAR_DURATION,ravagerPunchDuration,roarFrame} from './visual-v76.js';
import {boardCapacity,boardPosition} from './board-layout-v76.js';
import {MONSTERS,WAVES,unitDamage} from './monsters-v99.js';
export const PROMISES=[
 {id:'promise1',name:'Promise 1',rarity:'common',icon:'assets/units/v61/p1-portrait.webp',ascensionOnly:true},
 {id:'promise2',name:'Shield Master',rarity:'common',icon:'assets/units/v61/p2-portrait.webp',ascensionOnly:false},
 {id:'promise3',name:'Absorber',rarity:'common',icon:'assets/units/v105/absorber-portrait.webp',ascensionOnly:false}
];
const SPEED={shadowdemon:1.45,blooddemon:6.8,goblin:3.25,guard:3.25,warrior:3.25*.85,greed:3.25,stormboss:3.25*.85,summoner:0,dragon:3.8,roarboss:3.25};
const RECRUIT_BASE=Object.freeze({goblin:[26,4],warrior:[42,8],greed:[38,0],summoner:[30,0],dragon:[95,14,38],stormboss:[105,19],roarboss:[135,24],shadowdemon:[65,16.8],blooddemon:[72,15]});
export const RECRUITS=Object.fromEntries(Object.entries(MONSTERS).map(([type,d])=>[type,{name:d.name,hp:Math.max(1,Math.round(d.hp*.2)),damage:d.damage*.2*(type==='shadowdemon'?1.2:1),spa:type==='shadowdemon'?7:type==='summoner'?1.5:d.attackEvery/1000,speed:SPEED[type],range:type==='shadowdemon'?30:type==='dragon'?10:type==='stormboss'?4.6:4.1,ability:type==='blooddemon'?{...d.ability,description:d.ability.description.replace('Restores 10%','Restores 3%').replace('restores 100%','restores 30%')}:d.ability,...(type==='dragon'?{flying:false,air:true,fireDamage:(d.fireDamage||0)*.2}:{}),...(['dragon','summoner','stormboss','roarboss'].includes(type)?{boss:true}:{} )}]));
export const canonicalRecruitType=type=>type==='guard'?'goblin':type;
export const canonicalRecruitId=id=>id==='recruit-guard'?'recruit-goblin':id;
export const isPromise=id=>/^promise[123]$/.test(id||'');
RECRUITS.guard=RECRUITS.goblin;
export const isRecruit=id=>typeof id==='string'&&id.startsWith('recruit-')&&!!RECRUITS[id.slice(8)];
export const promiseIcon=id=>PROMISES.find(p=>p.id===id)?.icon;
export const recruitIcon=type=>`assets/units/v77/icons/${type==='guard'?'goblin':canonicalRecruitType(type)}-icon.svg`;
export function recruitStats(type,rank=1,wave=1,index=-1){type=canonicalRecruitType(type);const base=RECRUITS[type];if(!base)return {hp:0,damage:0,spa:1.5,speed:0,range:4.2};const [hp,damage,fire]=RECRUIT_BASE[type]||[30,5];const mult=1.78**Math.max(0,Math.min(9,rank-1));const bonus=1+.025*Math.min(18,Math.max(0,wave-1));return {...base,hp:Math.round(hp*mult*bonus),damage:damage*mult*bonus,...(fire?{fireDamage:fire*mult*bonus}:{})};}

export function pickPromise(s,n,allowed){if(s.promisePath||![1,2,3].includes(n)||n===1&&!allowed)return false;s.promisePath=n;if(n===1){s.cells[0]={id:'promise1',rank:10};s.levels.promise1=6;}return true;}
export function recruitIndex(wave,entries,rng=Math.random){
 const eligible=entries.map((e,i)=>[e,i]).filter(([e])=>wave!==10||e[0]!=='stormboss').map(([,i])=>i);
 return eligible.length?eligible[Math.max(0,Math.min(eligible.length-1,Math.floor(rng()*eligible.length)))]:-1;
}
export function recruitReward(s,wave,entries,rng=Math.random,selectedIndex=null){
 if(s.promisePath!==1||s.recruitedWaves.includes(wave)||!entries.length)return null;
 s.recruitedWaves.push(wave);
 s.crystals=(s.crystals??0)+1;
 const i=Number.isInteger(selectedIndex)&&entries[selectedIndex]&&!(wave===10&&entries[selectedIndex][0]==='stormboss')?selectedIndex:recruitIndex(wave,entries,rng);
 if(i<0)return {destination:'crystal-only',i};
 const capturedType=entries[i][0],type=capturedType==='dragon'?'summoner':canonicalRecruitType(capturedType);if(!RECRUITS[type])return {destination:'crystal-only',i};
 const st=recruitStats(type,1,wave,i);const r={id:'recruit-'+type,rank:1,token:wave,sourceIndex:capturedType==='dragon'?entries.findIndex(e=>e[0]==='summoner'):i,dragonCell:27,base:{hp:st.hp,damage:st.damage}};
 const pocket=Array.isArray(s.inventory)?s.inventory:(s.inventory=Array(3).fill(null));
 const emptyPocket=pocket.findIndex(v=>v==null);
 let destination='pocket',slot=emptyPocket;
 if(emptyPocket>=0)pocket[emptyPocket]=r;
 else {
  const emptyBoard=Array.isArray(s.cells)?s.cells.findIndex(v=>v==null):-1;
  if(emptyBoard>=0){s.cells[emptyBoard]=r;destination='board';slot=emptyBoard;}
  else {destination='full';slot=-1;}
 }
 return {r,i,destination,slot};
}
export function promiseStats(id,rank,level,dots=rank){const k=1.78**(rank-1)*(1+.1*(level-1));return id==='promise1'?{hp:1,damage:0,spa:99,speed:4,range:0}:id==='promise2'?{hp:Math.round(20*k)+3*dots,damage:4.5*k,spa:1.6,speed:3.35,range:6.4,air:true}:{hp:Math.round(30*k),damage:10*k,spa:3.25,speed:1.45,range:4.2};}
export function spawnPromise(s,owner,cycle,p,seat,coop,plan){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=boardCapacity(coop)||!Number.isInteger(p.rank)||p.rank<1||p.rank>10||!Number.isInteger(p.level)||p.level<1||p.level>6)return;p={...p,unitId:canonicalRecruitId(p.unitId)};const recruit=isRecruit(p.unitId),type=recruit?p.unitId.slice(8):null,once=recruit||p.unitId==='promise1',token=recruit?Number(String(p.form).split(':')[0]):0,key=owner+':'+(recruit?'recruit:'+cycle+':'+token:p.unitId);if(recruit&&(!Number.isInteger(token)||token<1||token>=s.number||!WAVES[token]?.some(e=>canonicalRecruitType(e[0])===type)))return;if(once&&s.waveOnce[key])return;if(once)s.waveOnce[key]=true;const dots=plan.filter(q=>q.unitId==='promise2').reduce((a,b)=>a+Math.max(1,Math.min(10,Number(b.rank)||1)),0);const parts=String(p.form).split(':');const sourceIndex=Number(parts[2]??-1),bindCell=Number(parts[3]??-1),bindUnitId=parts[4]||'none';const st=recruit?recruitStats(type,p.rank,token,sourceIndex):promiseStats(p.unitId,p.rank,p.level,dots);const {x,y}=boardPosition(p.cell,seat,coop);const make=(unitId,st,x,y,extra={})=>({id:unitId==='promise1'?owner+'-promise1':owner+'-'+cycle+'-'+unitId+'-'+p.cell,unitId,owner,form:'assassin',rank:p.rank,level:p.level,hp:st.hp,maxHp:st.hp,damage:st.damage,x,y,ready:s.t,next:s.t,attackUntil:0,pose:'idle',attacks:0,shields:0,flying:!!st.flying,postX:x,postY:y,gatherReady:s.t+25,deadAllies:0,capturedWave:token,sourceIndex,cell:p.cell,deploymentCycle:cycle,bindCell,bindUnitId,fireDamage:st.fireDamage??0,claws:0,chargeUntil:0,fireUntil:0,healNext:s.t+1.5, ...extra});const paired=type==='summoner'||type==='dragon';const a=make(paired?'recruit-summoner':p.unitId,paired?recruitStats('summoner',p.rank,token):st,x,y);s.allies.push(a);if(paired){const pos=dragonPlacement(Number(String(p.form).split(':')[1]));const dragonStats=recruitStats('dragon',p.rank,token);const d=make('recruit-dragon',dragonStats,pos.x,pos.y,{parent:a.id});s.allies.push(d);}}
export function promiseDeath(s,b,emit,addStat){if(b.unitId==='promise2'&&b.rank>=3){for(const u of s.allies.filter(u=>u.hp>0&&!u.invulnerable)){const grant=b.maxHp*.1;if(!(u.hpShield>0))u.hpShieldMax=0;u.hpShield=(u.hpShield||0)+grant;u.hpShieldMax=(u.hpShieldMax||0)+grant;addStat?.(s,b,'healing',grant);emit(s,{kind:'promiseShield',source:b.id,target:u.id,x:u.x,y:u.y,amount:grant});}}for(const u of s.allies)if(u.hp>0&&u.unitId==='recruit-stormboss')u.deadAllies=(u.deadAllies||0)+1;const group=s.allies.filter(u=>u.hp>0&&u.owner===b.owner&&u.unitId==='promise3');if(group.length&&b.unitId!=='promise3'){const hp=b.maxHp*.06/group.length,dmg=(b.damage+(b.stolenDamage||0))*.06/group.length;for(const u of group){u.maxHp+=hp;u.hp+=hp;const partner=u.linkId?s.allies.find(v=>v.id===u.linkId&&v.hp>0):null;if(partner){partner.maxHp=u.maxHp;partner.hp=u.hp;}u.damage+=dmg;emit(s,{kind:'promiseGain',x:u.x,y:u.y,target:u.id,hpGain:hp,dmgGain:dmg});}}if(b.unitId==='recruit-greed'&&b.stealBonus){const allies=s.allies.filter(u=>u.hp>0&&!u.invulnerable);if(allies.length){const share=b.stealBonus/allies.length;for(const u of allies)u.damage+=share;emit(s,{kind:'greed',x:b.x,y:b.y,targets:allies.map(u=>({id:u.id,x:u.x,y:u.y,amount:u.unitId==='recruit-greed'?share*3:share}))});}}}
export function highestMaxHpAlly(s,keeper){return s.allies.filter(u=>u!==keeper&&u.hp>0&&!u.invulnerable&&u.ready<=s.t).sort((a,b)=>b.maxHp-a.maxHp||String(a.id).localeCompare(String(b.id)))[0]||null;}
export function stepPromise(s,a,defs,dt,api){
 const {strike,emit,move,closest,dist,aliveE,aliveA,addStat}=api,t=s.t,id=a.unitId,type=id.slice(8);
 if(id==='promise1'){a.pose='idle';return;}
 if(id==='promise3'&&t-a.ready<.55){a.pose='equip';return;}
 const recruit=isRecruit(id),st=recruit?recruitStats(type,a.rank,a.capturedWave,a.sourceIndex):promiseStats(id,a.rank,a.level);
 if(recruit&&['shadowdemon','blooddemon','roarboss'].includes(type)){
  const targets=()=>aliveE().filter(v=>!defs[v.type]?.flying),all=aliveE(),target=targets().find(v=>v.id===a.locked)||closest(a,targets());
  const face=v=>{a.aim={x:v.x,y:v.y};if(Math.abs(v.x-a.x)>.1)a.demonFacing=v.x<a.x?'left':'right';};
  const begin=(kind,v,duration,impact)=>{face(v);a.demonPoseAt=a.poseAt=t;a.demonImpactAt=t+impact;a.specialPending={kind,at:t+impact,x:v.x,y:v.y,id:v.id};a.attackUntil=t+duration;a.pose=kind==='basic'?'attack':kind==='roar'?'roar':'cast';};
  if(type==='roarboss'&&a.enraged){if(t<a.immortalUntil){a.pose='idle';return;}}
  if(a.roarLeft>0){a.pose='roar';while(a.roarLeft>0&&t+1e-8>=a.roarNext){for(const v of aliveE())if(Math.abs(v.x-a.x)<=15&&Math.abs(v.y-a.y)<=13.5)strike(a,v,3.5*1.78**(a.rank-1),s,{fixedDamage:true});emit(s,{kind:'ravagerPulse',source:a.id,x:a.x,y:a.y,pulse:21-a.roarLeft});a.roarLeft--;a.roarNext+=RAVAGER_TIMING.pulseInterval;}return;}
  if(a.specialPending&&t+1e-8>=a.specialPending.at){const p=a.specialPending;a.specialPending=null;const area=(v,w,h)=>Math.abs(v.x-p.x)<=w*3&&Math.abs(v.y-p.y)<=h*2.7;
   if(p.kind==='basic'){let dealt=0;const feast=type==='blooddemon'&&(a.bloodHits||0)>0&&a.bloodHits%3===0;
    if(type==='blooddemon'){emit(s,{kind:'bloodBasic',source:a.id,x:p.x,y:p.y,sx:a.x,sy:a.y});for(const v of targets())if(area(v,3,2))dealt+=strike(a,v,a.damage,s,{feast});if(dealt>0)a.bloodHits=(a.bloodHits||0)+1;}
    else{const v=targets().find(v=>v.id===p.id);if(v&&dist(a,v)<=5.5)strike(a,v,a.damage,s);emit(s,{kind:type==='roarboss'?'ravagerPunch':'shadowBasic',source:a.id,x:p.x,y:p.y,sx:a.x,sy:a.y,tx:p.x,ty:p.y});if(type==='shadowdemon'&&a.attacks%3===0)a.shadowQueued={x:p.x,y:p.y};if(type==='roarboss'&&a.attacks%6===0)a.roarQueued=true;}
   }else if(p.kind==='shadow'){emit(s,{kind:'shadowSpear',source:a.id,x:p.x,y:p.y});for(const v of aliveE())if(area(v,2,2)&&strike(a,v,a.damage,s)>0&&v.hp>0)v.horrorUntil=t+5;}
   else if(p.kind==='blood'){a.bloodStacks=Math.max(0,(a.bloodStacks||0)-3);emit(s,{kind:'bloodScythe',source:a.id,x:p.x,y:p.y,sx:a.x,sy:a.y});for(const v of aliveE())if(area(v,3,3)&&strike(a,v,27*1.78**(a.rank-1),s)>0&&v.hp>0&&!v.recruitBlood)v.recruitBlood={source:a.id,left:5,next:t+1,bleed:2*1.78**(a.rank-1),scorch:3*1.78**(a.rank-1)};}
  }
  if(t<a.attackUntil||a.specialPending)return;
  if(type==='shadowdemon'&&a.shadowQueued){const q=a.shadowQueued;a.shadowQueued=null;begin('shadow',q,3,2.1);emit(s,{kind:'shadowWarning',source:a.id,x:q.x,y:q.y,sx:a.x,sy:a.y});return;}
  if(type==='blooddemon'&&(a.bloodStacks||0)>=3&&target){begin('blood',target,3,2);emit(s,{kind:'bloodWarning',source:a.id,x:target.x,y:target.y,sx:a.x,sy:a.y});return;}
  if(type==='roarboss'&&a.roarQueued){a.roarQueued=false;a.roarLeft=20;a.roarNext=t+RAVAGER_TIMING.windup;a.poseAt=t;a.attackUntil=t+RAVAGER_ROAR_DURATION;a.pose='roar';emit(s,{kind:'ravagerRoar',source:a.id,x:a.x,y:a.y});return;}
  if(!target){a.pose='idle';return;}face(target);if(dist(a,target)>st.range){if(a.pose!=='walk'){a.walkAt=a.demonPoseAt=t;}move(a,target,st.speed,dt,st.range-.05);a.pose='walk';return;}
  a.pose='idle';if(t<a.next)return;a.attacks++;a.locked=target.id;if(type==='shadowdemon'){begin('shadow',target,3,2.1);a.next=t+7;emit(s,{kind:'shadowWarning',source:a.id,x:target.x,y:target.y,sx:a.x,sy:a.y});return;}const duration=type==='roarboss'?ravagerPunchDuration(a.enraged,a.attacks):3;begin('basic',target,duration,type==='roarboss'?0.17:1.45);a.next=t+(type==='roarboss'&&a.enraged?st.spa*.5:st.spa);return;
 }
 if(type==='stormboss'){
  if(a.cocoonUntil>0){a.pose='charge';if(t<a.cocoonUntil)return;const n=a.deadAllies||0,gain=a.maxHp*.10*n;a.maxHp+=gain;a.hp+=gain;a.damage*=1+.05*n;a.cocoonUntil=0;a.pose='idle';emit(s,{kind:'hatch',x:a.x,y:a.y,target:a.id,hpPct:10*n,dmgPct:5*n});return;}
  if(t>=a.gatherReady&&t>=a.attackUntil&&!a.dashReady){a.gatherReady=t+25;a.cocoonUntil=t+10;a.attackUntil=a.cocoonUntil;a.pose='charge';return;}
  if(a.dashReady&&t>=a.attackUntil){a.dashReady=false;const victim=closest(a,aliveE().filter(e=>!defs[e.type]?.flying));if(victim){a.x=Math.max(25,Math.min(75,victim.x));a.y=Math.max(27,Math.min(89,victim.y+1.2));a.aim={x:victim.x,y:victim.y};strike(a,victim,a.damage*.5,s);a.locked=victim.hp>0?victim.id:null;a.attackUntil=t+.35;a.pose='attack';a.poseAt=t;return;}}
 }
 if(type==='summoner'){
  const dragon=aliveA().find(d=>d.parent===a.id&&d.unitId==='recruit-dragon');const healTarget=dragon||highestMaxHpAlly(s,a);
  a.pose='idle';if(healTarget&&t+1e-8>=a.healNext-.9&&a.healCastFor!==a.healNext){a.healCastFor=a.healNext;emit(s,{kind:'dragonHealCharge',source:a.id,target:healTarget.id,x:a.x,y:a.y,tx:healTarget.x,ty:healTarget.y,duration:Math.max(.05,a.healNext-t)});}
  if(t+1e-8>=a.healNext){a.healNext+=1.5;if(healTarget){const old=healTarget.hp;healTarget.hp=Math.min(healTarget.maxHp,healTarget.hp+10);const partner=healTarget.linkId?s.allies.find(v=>v.id===healTarget.linkId&&v.hp>0):null;if(partner)partner.hp=healTarget.hp;addStat?.(s,a,'healing',healTarget.hp-old);emit(s,{kind:'dragonHeal',source:a.id,target:healTarget.id,x:a.x,y:a.y,tx:healTarget.x,ty:healTarget.y,amount:healTarget.hp-old});a.attackUntil=t+.5;}}
  if(healTarget&&t<a.attackUntil)a.pose='attack';else if(healTarget&&a.healCastFor===a.healNext)a.pose='charge';return;
 }
 // Dragon's original three claws, then 3-second locked area fire; no retargeting mid-charge.
 if(type==='dragon'){
  if(a.chargeUntil>0){a.pose='charge';if(t+1e-8>=a.chargeUntil){a.chargeUntil=0;a.claws=0;a.fireUntil=t+.85;a.attackUntil=a.fireUntil;a.next=t+1.1;const q=a.aim;emit(s,{kind:'dragonFire',friendly:true,source:a.id,x:a.x,y:a.y,tx:q.x,ty:q.y,targetAir:q.flying});for(const e of aliveE())if(Math.abs(e.x-q.x)<=12&&Math.abs(e.y-q.y)<=5.4)strike(a,e,a.fireDamage,s);a.pose='fire';}return;}
  if(t<a.attackUntil){a.pose=a.fireUntil>t?'fire':'attack';return;}
  const candidates=aliveE(),e=candidates.find(e=>e.id===a.locked)||closest(a,candidates);if(!e){a.pose='idle';return;}
  a.aim={x:e.x,y:e.y,flying:!!defs[e.type]?.flying};if(dist(a,e)>st.range){move(a,e,st.speed,dt,st.range-.35);if(dist(a,e)>st.range){a.pose='walk';return;}}a.pose='idle';if(t+1e-8<a.next)return;a.locked=e.id;
  if(a.claws>=3){a.chargeUntil=t+3;a.pose='charge';return;}a.claws++;a.attacks++;emit(s,{kind:'dragonClaw',friendly:true,source:a.id,target:e.id,x:a.x,y:a.y,tx:e.x,ty:e.y});for(const v of aliveE())if(Math.abs(v.x-e.x)<=6&&Math.abs(v.y-e.y)<=5.4)strike(a,v,a.damage,s);a.attackUntil=t+.65;a.next=t+2;a.pose='attack';a.poseAt=t;return;
 }
 if(a.pending){if(t>=a.pending.at){const e=aliveE().find(e=>e.id===a.pending.id);if(e){if(['goblin','warrior'].includes(type))emit(s,{kind:'recruitMelee',source:a.id,target:e.id,x:a.x,y:a.y,tx:e.x,ty:e.y,style:type});strike(a,e,a.pending.damage,s);if(type==='stormboss'&&e.hp<=0)a.dashReady=true;}a.pending=null;}a.pose='attack';return;}
 if(t<a.attackUntil){a.pose='attack';return;}
 let eligible=aliveE().filter(e=>(st.air||!defs[e.type]?.flying)&&(type!=='guard'||dist(e,{x:a.postX,y:a.postY})<=18));const e=eligible.find(e=>recruit&&e.id===a.locked)||closest(a,eligible);
 if(!e){a.locked=null;a.pose=type==='guard'?(move(a,{x:a.postX,y:a.postY},st.speed,dt)?'idle':'walk'):'idle';return;}
 a.aim={x:e.x,y:e.y,flying:!!defs[e.type]?.flying};if(dist(a,e)>st.range){move(a,e,st.speed,dt,st.range-.35);if(dist(a,e)>st.range){if(a.pose!=='walk'){a.walkAt=t;a.walkFacing=e.x<a.x?'left':'right';}a.pose='walk';return;}}
 a.pose='idle';if(t+1e-8<a.next)return;a.attacks++;a.locked=e.id;const damage=type==='warrior'?a.damage*1.01**Math.max(0,Math.floor(t-a.ready+1e-8)):type==='greed'?3*a.damage:a.damage;
 if(recruit){if(['goblin','warrior'].includes(type)){a.pending={id:e.id,at:t+.30,damage};a.attackUntil=t+.64;a.next=t+st.spa;a.pose='attack';a.poseAt=t;return;}strike(a,e,damage,s);if(type==='stormboss'&&e.hp<=0)a.dashReady=true;a.attackUntil=t+(type==='stormboss'?.65:.45);a.next=t+st.spa;a.pose='attack';a.poseAt=t;return;}
 a.pending={id:e.id,at:t+.32,damage};a.attackUntil=t+.67;a.poseAt=t;a.next=t+st.spa;a.pose='attack';
 // Absorber's sword trail is part of its generated sprite frames: no duplicate target overlay.
 if(id==='promise2')emit(s,{kind:'promiseShot',x:a.x,y:a.y,tx:e.x,ty:e.y,target:e.id,targetAir:!!defs[e.type]?.flying,faceLeft:e.x<a.x});
}
export const FRAME_COUNTS={"p1-idle":24,"p1-walk":24,"p1-attack":25,"p1-point":13,"p1-stand":24,"p1-look":16,"p2-idle":24,"p2-walk":48,"p2-attack":33,"p3-idle":24,"p3-walk":56,"p3-attack":33,"p3-equip":21,"rear-goblin-idle":24,"rear-goblin-walk":40,"rear-goblin-attack":32,"rear-goblin-charge":24,"rear-goblin-fire":22,"rear-warrior-idle":24,"rear-warrior-walk":40,"rear-warrior-attack":32,"rear-warrior-charge":24,"rear-warrior-fire":22,"rear-greed-idle":24,"rear-greed-walk":24,"rear-greed-attack":19,"rear-greed-charge":24,"rear-stormboss-idle":24,"rear-stormboss-walk":24,"rear-stormboss-attack":19,"rear-stormboss-charge":24,"rear-summoner-idle":24,"rear-summoner-walk":24,"rear-summoner-attack":22,"rear-summoner-charge":24,"rear-summoner-fire":22,"rear-dragon-idle":24,"rear-dragon-walk":24,"rear-dragon-attack":22,"rear-dragon-charge":24,"rear-dragon-fire":22};
export const framePath=(key,i)=>`assets/units/${/^rear-(goblin|warrior)-(idle|walk|attack)$/.test(key)?'v71':/^p[23]-(idle|walk|attack)$/.test(key)?'v63':/^rear-(warrior|dragon)-/.test(key)?'v62':/^p[12]-/.test(key)?'v61':/^(p3-|rear-warrior-(idle|walk|attack)|rear-goblin-attack)/.test(key)?'v60':'v57'}/${key}-${i}.webp`;
const clip=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
export function promiseFrame(a,t){
 const n=Number(a.unitId.slice(-1));const pose=a.pose==='look'&&n===1?'look':a.pose==='stand'&&n===1?'stand':a.pose==='point'?'point':a.pose==='equip'&&n===3?'equip':a.pose==='attack'?'attack':a.pose==='walk'?'walk':'idle';const key=`p${n}-${pose}`,count=FRAME_COUNTS[key];
 const duration=pose==='stand'?1.2:pose==='look'?.65:pose==='equip'?.55:pose==='point'?.48:Math.max(.32,(a.attackUntil||t)-(a.poseAt??((a.attackUntil||t)-.67)));
 // These two characters use 48Hz pre-interpolated animation frames, independently of network snapshot rate.
 const idx=n>1&&pose==='walk'?Math.floor(Math.max(0,t-(a.walkAt??a.ready??0))*48+1e-8)%count:n>1&&pose==='attack'?Math.min(count-1,Math.floor(Math.max(0,t-(a.poseAt??a.ready??t))*48+1e-8)):['stand','look','point','equip','attack'].includes(pose)?Math.floor(clip((t-(a.poseAt??a.ready??t))/duration,0,1)*(count-1)):Math.floor(t*24)%count;
 return framePath(key,idx);
}
export function recruitFrame(a,t){const type=a.unitId.slice(8);
 if(type.endsWith('demon'))return `assets/units/v76/rear-${type}-idle.webp`;
 if(type==='roarboss'){const age=Math.max(0,t-(a.poseAt??t)),i=a.pose==='roar'?roarFrame(age):a.pose==='walk'?1+Math.floor(t*24)%24:a.pose==='attack'?25+Math.min(23,Math.floor(age*36)):0;return `assets/units/v70/roarboss-${String(i).padStart(2,'0')}.webp`;}
 const key=type==='guard'?'goblin':type;let pose=['walk','attack','charge','fire'].includes(a.pose)?a.pose:'idle';if(!FRAME_COUNTS[`rear-${key}-${pose}`])pose='idle';const k=`rear-${key}-${pose}`,count=FRAME_COUNTS[k];if(['goblin','warrior'].includes(key)){if(pose==='walk')return framePath(k,Math.floor(Math.max(0,t-(a.walkAt??a.ready??0))*40+1e-8)%count);if(pose==='attack')return framePath(k,Math.min(count-1,Math.floor(Math.max(0,t-(a.poseAt??(a.attackUntil-.64)))*50+1e-8)));}const dur=pose==='fire'?.85:type==='dragon'||type==='stormboss'?.65:.45;const idx=pose==='charge'&&type==='dragon'?Math.min(count-1,Math.floor(clip(1-((a.chargeUntil||t)-t)/3,0,1)*(count-1))):['attack','fire'].includes(pose)?Math.floor(clip(1-((a.attackUntil||t)-t)/dur,0,1)*(count-1)):Math.floor(t*24)%count;return framePath(k,idx);}
export function recruitmentRoute(formation,selected,start={x:50,y:81},side=-1){
 const target={x:formation.spawn[selected],y:formation.spawnY?.[selected]??31,i:selected};
 const from={x:start.x,y:start.y},to={x:target.x+side*3,y:target.y+5.5};
 const standDuration=1.2,lookDuration=.65,pointDuration=.48,holdDuration=.65;
 const duration=Math.max(.45,Math.hypot(to.x-from.x,(to.y-from.y)*1.157)/18),end=standDuration+duration;
 return {segments:[{from,to,target,start:standDuration,end,hold:lookDuration+pointDuration+holdDuration,last:true}],duration:end+lookDuration+pointDuration+holdDuration,selected,start:from,standDuration,lookDuration,pointDuration};
}
export function recruitmentPose(route,elapsed){
 if(elapsed<0)return {...route.start,pose:'idle',poseAt:0,chosen:false,mirror:false};
 if(elapsed<route.standDuration)return {...route.start,pose:'stand',poseAt:0,chosen:false,mirror:false};
 const s=route.segments[0],moving=elapsed<s.end,p=clip((elapsed-s.start)/(s.end-s.start),0,1);
 const pointAt=s.end+route.lookDuration;
 return {x:s.from.x+(s.to.x-s.from.x)*p,y:s.from.y+(s.to.y-s.from.y)*p,pose:moving?'walk':elapsed<pointAt?'look':'point',poseAt:moving?s.start:elapsed<pointAt?s.end:pointAt,chosen:elapsed>=pointAt+route.pointDuration,mirror:moving?s.to.x<s.from.x:s.to.x>s.target.x};
}

// The playable arena spans x=25..75, y=27..89. Its friendly half starts at y=58.
// A packed coordinate uses the existing numeric form field, leaving old 0..39 slots readable.
export const DRAGON_HALF=Object.freeze({minX:25,maxX:75,minY:58,maxY:89});
const DRAGON_OFFSET=100000,DRAGON_Y_COUNT=311,DRAGON_MAX=DRAGON_OFFSET+500*DRAGON_Y_COUNT+310;
export function dragonPlacement(cell=27){
 if(Number.isSafeInteger(cell)&&cell>=DRAGON_OFFSET&&cell<=DRAGON_MAX){const n=cell-DRAGON_OFFSET;return {cell,x:25+Math.floor(n/DRAGON_Y_COUNT)/10,y:58+(n%DRAGON_Y_COUNT)/10};}
 const i=Number.isInteger(cell)&&cell>=0&&cell<40?cell:27;return {cell:i,x:28+(i%8)*6,y:60+Math.floor(i/8)*5};
}
export function dragonCellAt(x,y){if(!Number.isFinite(x)||!Number.isFinite(y)||x<25||x>75||y<58||y>89)return null;return DRAGON_OFFSET+Math.round((x-25)*10)*DRAGON_Y_COUNT+Math.round((y-58)*10);}
export function legacyDragonCell(cell){const {x,y}=dragonPlacement(cell);return Math.min(7,Math.max(0,Math.round((x-28)/6)))+8*Math.min(4,Math.max(0,Math.round((y-60)/5)));}
