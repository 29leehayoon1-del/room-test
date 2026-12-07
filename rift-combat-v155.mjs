export const RIFT={type:'riftfiend',portalCap:5,guardCount:3,attackEvery:1.5,binderHp:900,guardHp:1700};
export const RIFT_REAR_PORTALS=Object.freeze([[50,28],[38,28],[62,28],[26,30],[74,30]].map(p=>Object.freeze(p)));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const riftGroup=(s,e)=>{const id=e?.type==='riftfiend'?e.id:e?.riftBossId;return id?s.enemies.filter(x=>x.hp>0&&(x.id===id||x.riftBossId===id)):[];};
export const riftFrenzy=e=>1+Math.min(100,e.riftStacks||0)/100;
export function riftDamageReceived(s,e,old){if(e.type==='riftfiend'&&old>e.hp)e.riftStacks=Math.min(100,(e.riftStacks||0)+1);}
export function riftDamageGroup(s,e){const group=riftGroup(s,e);if(group.length<2)return false;return true;}
export function riftSync(s,e){const id=e?.type==='riftfiend'?e.id:e?.riftBossId;if(!id)return [];const group=s.enemies.filter(x=>x!==e&&(x.id===id||x.riftBossId===id)&&x.hp>0);for(const b of group){const old=b.hp;b.hp=e.hp;b.maxHp=e.maxHp;if(b.type==='riftfiend')riftDamageReceived(s,b,old);}return group;}
function addMinion(s,b,type,x,y,defs,power,kind){const d=defs[type],n=s.enemies.length,scale=s.coop?1.125:1;const hp=(kind==='portal'?RIFT.binderHp:RIFT.guardHp)*scale;const e={id:'e'+n,type,hp,maxHp:hp,baseMaxHp:hp,x,y,postX:x,postY:y,baseX:50,baseY:85,next:s.t+.65,attackUntil:0,pose:'idle',locked:null,claws:0,chargeUntil:0,fireUntil:0,healNext:s.t+1.5,slowUntil:0,slow:0,damage:d.damage*power*(kind==='portal'?.5:.6),baseDamage:d.baseDamage*power*.5,stealBonus:0,inheritedDamage:0,distributed:false,dashReady:false,gatherReady:25,cocoonUntil:0,deadAllies:0};
 if(kind==='portal'){e.riftBossId=b.id;e.linkId=b.id; // linkId is visual; the shared pool is synchronized separately.
  const group=riftGroup(s,b);for(const a of group){a.hp+=hp;a.maxHp+=hp;}e.hp=b.hp;e.maxHp=b.maxHp;
 }else{e.riftGuard=b.id;e.riftGuardSlot=n%3;}
 s.enemies.push(e);return e;
}
export function riftGuardPosition(e,b){const i=e.riftGuardSlot||0,angle=(-Math.PI/2+i*2*Math.PI/3);return {x:clamp(b.x+Math.cos(angle)*9,25,75),y:clamp(b.y+Math.sin(angle)*8.1,27,89)};}
export function stepRift(s,e,dt,{aliveA,move,dist,closest,strike,emit,defs,power,rates,base}){
 const t=s.t;if(e.hp<=0)return;
 const pose=(name,duration)=>{e.pose=name;e.riftPoseAt=t;e.riftDuration=duration;e.attackUntil=t+duration;};
 const target=()=>closest(e,aliveA().filter(a=>!a.flying&&!a.invulnerable));
 const area=(a,p,w)=>Math.abs(a.x-p.x)<=w*3&&Math.abs(a.y-p.y)<=w*2.7;
 const spawnPortal=()=>{const i=(e.riftPortals||[]).length;if(i>=5)return;const [x,y]=RIFT_REAR_PORTALS[i];(e.riftPortals??=[]).push({x,y,at:t});addMinion(s,e,'shadowdemon',x,y,defs,power,'portal');emit(s,{kind:'riftPortal',source:e.id,x,y});};
 const summonGuards=()=>{for(let i=0;i<3;i++){const angle=-Math.PI/2+i*2*Math.PI/3;const x=clamp(e.x+9*Math.cos(angle),25,75),y=clamp(e.y+8.1*Math.sin(angle),27,89),g=addMinion(s,e,'blooddemon',x,y,defs,power,'guard');g.riftGuardSlot=i;}emit(s,{kind:'riftGuards',source:e.id,x:e.x,y:e.y});};
 if(e.riftPending&&t+1e-8>=e.riftPending.at){const p=e.riftPending;e.riftPending=null;
  if(p.kind==='claw'){let dealt=0;for(const a of aliveA())if(!a.flying&&area(a,p,2))dealt+=strike(e,a,Math.max(0,e.damage-(e.stolenByRecruit||0)),s);if(p.base)strike(e,base,e.baseDamage,s);emit(s,{kind:'riftClaw',source:e.id,x:p.x,y:p.y});if(dealt>0){e.riftHits=(e.riftHits||0)+1;if(e.riftHits%5===0&&(e.riftPortals?.length||0)<5)e.riftPortalQueued=true;if(e.riftHits%10===0)e.riftSmashQueued=true;}}
  if(p.kind==='portal')spawnPortal();
  if(p.kind==='guards')summonGuards();
  if(p.kind==='smash'){for(const a of aliveA())if(!a.flying&&area(a,e,4)){const dealt=strike(e,a,Math.max(0,e.damage-(e.stolenByRecruit||0)),s);if(dealt>0&&a.hp>0){let x=a.x-e.x,y=(a.y-e.y)*1.111,mag=Math.hypot(x,y);if(mag<.001){x=0;y=1;mag=1;}a.x=clamp(a.x+x/mag*12,25,75);a.y=clamp(a.y+y/mag*10.8,27,89);}}if(area(base,e,4))strike(e,base,e.baseDamage,s);emit(s,{kind:'riftSmash',source:e.id,x:e.x,y:e.y});}
 }
 if(e.hp<e.maxHp*.3&&!e.riftGuardsUsed){e.riftGuardsUsed=true;e.riftGuardQueued=true;}
 if(e.riftPending||t<e.attackUntil)return;
 if(e.riftGuardQueued){e.riftGuardQueued=false;pose('guards',.8);e.riftPending={kind:'guards',at:t+.48};return;}
 if(e.riftPortalQueued){e.riftPortalQueued=false;pose('portal',1);e.riftPending={kind:'portal',at:t+.98};return;}
 if(e.riftSmashQueued){e.riftSmashQueued=false;pose('smash',1);e.riftPending={kind:'smash',at:t+.48};return;}
 const a=target(),goal=a||{x:e.baseX,y:e.baseY};if(dist(e,goal)>(a?4.8:.1)){e.pose='walk';move(e,goal,3.1*(rates?.move??1)*(e.slowUntil>t?1-e.slow:1),dt,a?4.75:0);return;}
 e.pose='idle';if(t<e.next)return;const interval=RIFT.attackEvery/riftFrenzy(e),duration=Math.min(.9,interval*.8);pose('attack',duration);e.next=t+interval;e.riftPending={kind:'claw',at:t+duration*.5,x:a?.x??base.x,y:a?.y??base.y,base:!a||area(base,a,2)};
}
