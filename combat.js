import {KNIGHT,knightStats,resolve} from './knight.js?v=18';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.157);
function closest(a,arr){return arr.filter(b=>b.hp>0).sort((b,c)=>dist(a,b)-dist(a,c)||String(b.id).localeCompare(String(c.id)))[0]||null;}
export function facing(a,b){const dx=b.x-a.x,dy=(b.y-a.y)*1.157;if(Math.hypot(dx,dy)<.001)return a.dir??4;return (Math.round(Math.atan2(dx,-dy)/(Math.PI/4))+8)%8;}
function face(a,b){if(b)a.dir=facing(a,b);return a.dir;}
function move(a,b,speed,dt,range=0){face(a,b);let d=dist(a,b);if(d<=range)return true;let k=Math.min(1,(d-range)/d,speed*dt/d);a.x+= (b.x-a.x)*k;a.y+=(b.y-a.y)*k;return dist(a,b)<=range+.02;}
const base={id:'base',x:50,y:87,flying:false};
// The exact same rectangle drives damage, tile warnings and impact VFX.
export function dragonImpactBounds(aim,fire=false){const columns=fire?4:2;return {x:aim.x-columns*3,y:aim.y-5.4,w:columns*6,h:10.8,columns,rows:2};}
export function inDragonImpact(target,aim,fire=false){const r=dragonImpactBounds(aim,fire);return target.x>=r.x&&target.x<=r.x+r.w&&target.y>=r.y&&target.y<=r.y+r.h;}

export function createCombat(number,formation,entries,defs,hp=500){return {number,t:0,hp,enemies:entries.map(([type,maxHp],i)=>({id:'e'+i,type,maxHp,hp:maxHp,x:formation.spawn[i],y:formation.spawnY?.[i]??31,postX:formation.spawn[i],postY:formation.spawnY?.[i]??31,baseX:formation.target[i],baseY:formation.y[i],next:0,attackUntil:0,pose:'idle',dir:4,locked:null,claws:0,chargeUntil:0,fireUntil:0,healNext:1.5})),allies:[],kills:[],deployed:{},done:false};}
export function addDeployment(sim,owner,cycle,plan){const key=owner+':'+cycle;if(sim.deployed[key]||sim.done)return;sim.deployed[key]=true;const seen=new Set();for(const p of plan||[]){if(p.unitId!=='knight'||!Number.isInteger(p.cell)||p.cell<0||p.cell>=15||seen.has(p.cell)||!Number.isInteger(p.rank)||p.rank<1||p.rank>10||!Number.isInteger(p.level)||p.level<1||p.level>6)continue;seen.add(p.cell);const st=knightStats(p.rank,p.level);sim.allies.push({id:owner+'-'+cycle+'-'+p.cell,owner,rank:p.rank,level:p.level,hp:st.maxHp,maxHp:st.maxHp,damage:st.damage,x:30+(p.cell%5)*10,y:86+Math.floor(p.cell/5)*1.5,next:sim.t,attackUntil:0,pose:'idle',dir:0,flying:false,ready:sim.t+Math.floor(p.cell/5)*.26});}}
function strike(a,b,damage,sim){if(b.id==='base'){sim.hp=Math.max(0,sim.hp-damage);return;}const old=b.hp;b.hp=Math.max(0,b.hp-damage);if(old>0&&b.hp<=0&&b.type)sim.kills.push({id:b.id,x:b.x,y:b.y});}
export function stepCombat(s,dt,defs,unitDamage){if(s.done)return;s.t+=dt;const t=s.t,aliveE=()=>s.enemies.filter(e=>e.hp>0),aliveA=()=>s.allies.filter(a=>a.hp>0&&a.ready<=t);for(const a of aliveA()){
 const e=closest(a,aliveE().filter(e=>!defs[e.type].flying));if(t<a.attackUntil){a.pose='attack';face(a,aliveE().find(e=>e.id===a.pending?.id)||aliveE().find(e=>e.id===a.attackTarget));if(a.pending&&t>=a.pending.at){const victim=aliveE().find(e=>e.id===a.pending.id);if(victim&&dist(a,victim)<=5.2)strike(a,victim,a.pending.damage,s);a.pending=null;}continue;}if(!e){a.pose='idle';continue;}face(a,e);if(dist(a,e)>4.2){move(a,e,KNIGHT.speed,dt,4.1);a.pose='walk';continue;}a.pose='idle';if(t>=a.next){const buff=resolve(a.hp,a.maxHp);a.attackTarget=e.id;a.pending={id:e.id,at:t+.21,damage:a.damage*buff.damage};a.attackUntil=t+.42;a.next=t+KNIGHT.attackEvery/1000/buff.speed;a.pose='attack';}}
 for(const e of aliveE()){
 const d=defs[e.type];if(e.pendingClaw&&t>=e.pendingClaw){e.pendingClaw=0;for(const a of aliveA())if(inDragonImpact(a,e.aim))strike(e,a,12,s);if(inDragonImpact(base,e.aim))strike(e,base,3,s);}if(e.type==='summoner'){e.pose='idle';if(t>=e.healNext){e.healNext+=1.5;const dragon=aliveE().find(x=>x.type==='dragon');if(dragon){face(e,dragon);dragon.hp=Math.min(dragon.maxHp,dragon.hp+10);}e.attackUntil=t+.28;}continue;}
 const post={x:e.postX,y:e.postY};let candidates=aliveA().filter(a=>e.type!=='guard'||dist(a,post)<=18);let target=candidates.find(a=>a.id===e.locked)||closest(e,candidates);if(!target)e.locked=null;
 if(e.type==='guard'&&!target){e.pose=move(e,post,3.25,dt)?'idle':'walk';continue;}
 const b=target||base,goal=target||{x:e.baseX,y:e.baseY};const speed=e.type==='warrior'?3.25*.85:e.type==='dragon'?3.8:3.25,range=e.type==='dragon'?10:4.1;
 if(e.type==='dragon'&&e.chargeUntil){face(e,e.aim);e.pose='charge';if(t>=e.chargeUntil){e.chargeUntil=0;e.claws=0;e.fireUntil=t+.85;e.attackUntil=e.fireUntil;e.next=t+1.1;const p=e.aim;for(const a of aliveA())if(inDragonImpact(a,p,true))strike(e,a,45,s);if(inDragonImpact(base,p,true))strike(e,base,10,s);e.pose='fire';}continue;}
 if(t<e.attackUntil){if(e.type==='dragon')face(e,e.aim||b);else if(e.locked&&target?.id===e.locked)face(e,target);e.pose=e.fireUntil>t?'fire':'attack';continue;}
 if(dist(e,goal)>(target?range:.1)){move(e,goal,speed,dt,target?range-.05:0);e.pose=e.type==='dragon'?'hover':'walk';continue;}
 face(e,b);e.pose='idle';if(t<e.next)continue;if(target)e.locked=target.id;
 if(e.type==='dragon'){e.aim={x:b.x,y:b.y};if(e.claws>=3){e.chargeUntil=t+3;e.pose='charge';continue;}e.claws++;e.pendingClaw=t+.30;e.attackUntil=t+.65;e.next=t+2;}
 else{strike(e,b,target?unitDamage(e.type,t*1000,s.number):d.baseDamage,s);e.attackUntil=t+.45;e.next=t+d.attackEvery/1000;}
 e.pose='attack';}
 s.allies=s.allies.filter(a=>a.hp>0);if(!aliveE().length||s.hp<=0)s.done=true;
}
export function snapshot(s){return {number:s.number,t:s.t,hp:s.hp,done:s.done,enemies:s.enemies.map(({id,type,hp,maxHp,x,y,pose,dir,attackUntil,chargeUntil,fireUntil,aim})=>({id,type,hp,maxHp,x,y,pose,dir,attackUntil,chargeUntil,fireUntil,...(aim?{aim}:{})})),allies:s.allies.map(({id,owner,hp,maxHp,x,y,pose,dir,attackUntil,ready,rank,level,damage})=>({id,owner,hp,maxHp,x,y,pose,dir,attackUntil,ready,rank,level,damage})),kills:s.kills};}
