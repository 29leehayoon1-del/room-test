import {KNIGHT,knightStats,resolve} from './knight.js?v=19';
import {FORMS,formOf,tempestStats,perks} from './tempest.js?v=20fix';
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.157);
function closest(a,arr){let best=null,d=Infinity;for(const b of arr){if(b.hp<=0)continue;const n=dist(a,b);if(n<d||(n===d&&String(b.id)<String(best?.id))){best=b;d=n;}}return best;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function move(a,b,speed,dt,range=0){let d=dist(a,b);if(d<=range)return true;let k=Math.min(1,(d-range)/d,speed*dt/d);a.x=clamp(a.x+(b.x-a.x)*k,25,75);a.y=clamp(a.y+(b.y-a.y)*k,27,89);return dist(a,b)<=range+.02;}
const base={id:'base',x:50,y:87,flying:false};
export function createCombat(number,formation,entries,defs,hp=500){return {number,t:0,hp,enemies:entries.map(([type,maxHp],i)=>({id:'e'+i,type,maxHp,hp:maxHp,x:formation.spawn[i],y:formation.spawnY?.[i]??31,postX:formation.spawn[i],postY:formation.spawnY?.[i]??31,baseX:formation.target[i],baseY:formation.y[i],next:0,attackUntil:0,pose:'idle',locked:null,claws:0,chargeUntil:0,fireUntil:0,healNext:1.5,slowUntil:0,slow:0})),allies:[],kills:[],deployed:{},done:false};}
export function addDeployment(sim,owner,cycle,plan,seat=0,coop=false){const key=owner+':'+cycle;if(sim.deployed[key]||sim.done)return;sim.deployed[key]=true;const seen=new Set();for(const p of plan||[]){if(!['knight','tempest'].includes(p.unitId)||!Number.isInteger(p.rank)||p.rank<1||p.rank>10||!Number.isInteger(p.level)||p.level<1||p.level>6||p.unitId==='tempest'&&p.rank<1)continue;const special=p.unitId==='tempest';if(special&&(p.cell!==-1||p.level!==1||sim.allies.some(a=>a.owner===owner&&a.unitId==='tempest'&&a.hp>0)))continue;if(!special&&(!Number.isInteger(p.cell)||p.cell<0||p.cell>=15||seen.has(p.cell)))continue;if(!special)seen.add(p.cell);const form=formOf(p.form),st=p.unitId==='knight'?knightStats(p.rank,p.level):tempestStats(p.rank,p.level,form),row=special?0:Math.floor(p.cell/5),x=special?(Number.isFinite(p.x)?p.x:50):30+(p.cell%5)*10+(coop?(seat===0?-1.9:1.9):0),y=special?(Number.isFinite(p.y)?p.y:88):86+row*1.05,delay=(special?0.12:row*0.26)+(coop?seat*0.18:0);sim.allies.push({id:owner+'-'+cycle+'-'+(special?'rimuru':p.cell),unitId:p.unitId,form,owner,rank:p.rank,level:p.level,hp:st.maxHp,maxHp:st.maxHp,damage:st.damage,x,y,next:sim.t+(p.unitId==='tempest'&&form==='heal'?3+delay:0),attackUntil:0,pose:'idle',flying:false,ready:sim.t+delay,attacks:0});}}
function strike(a,b,damage,sim){if(b.id==='base'){sim.hp=Math.max(0,sim.hp-damage);return;}const old=b.hp;b.hp=Math.max(0,b.hp-damage);if(old>0&&b.hp<=0&&b.type)sim.kills.push({id:b.id,x:b.x,y:b.y});}
// Deterministic, local spatial buckets prevent overlapping co-op sprites without pairwise O(n²) collision scans.
function separate(allies,dt){const buckets=new Map(),size=3.0;for(const a of allies){const ix=Math.floor(a.x/size),iy=Math.floor(a.y/size);let dx=0,dy=0;for(let x=ix-1;x<=ix+1;x++)for(let y=iy-1;y<=iy+1;y++)for(const b of buckets.get(x+','+y)||[]){let u=a.x-b.x,v=a.y-b.y,d=Math.hypot(u,v);if(d<1e-5){u=1;v=.15;d=1;}if(d<2.6){const n=Math.min(3*dt,(2.6-d)*.5);dx+=u/d*n;dy+=v/d*n;}}if((a.form!=='heal'||a.unitId!=='tempest')&&a.pose!=='attack'){a.x=clamp(a.x+dx,25,75);a.y=clamp(a.y+dy,27,89);}const k=Math.floor(a.x/size)+','+Math.floor(a.y/size);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(a);}}
export function stepCombat(s,dt,defs,unitDamage){if(s.done)return;s.t+=dt;const t=s.t,aliveE=()=>s.enemies.filter(e=>e.hp>0),aliveA=()=>s.allies.filter(a=>a.hp>0&&a.ready<=t);
 for(const a of aliveA()){
  const special=a.unitId==='tempest',form=formOf(a.form),f=FORMS[form],p=perks(a.rank),sameOwnerTempests=s.allies.filter(u=>u.hp>0&&u.unitId==='tempest'&&u.owner===a.owner),eligible=aliveE().filter(e=>special&&form==='ranged'||!defs[e.type].flying);let e=closest(a,eligible);
  if(special&&sameOwnerTempests.length>1){a.pose='idle';continue;}if(special&&form==='heal'){a.pose=t<a.attackUntil?'attack':'idle';if(t>=a.next){for(const ally of aliveA())ally.hp=Math.min(ally.maxHp,ally.hp+ally.maxHp*p.heal);for(const enemy of aliveE()){enemy.slow=Math.max(enemy.slowUntil>t?enemy.slow:0,p.slow);enemy.slowUntil=t+3;}a.next=t+3;a.attackUntil=t+.65;a.pose='attack';}continue;}
  if(t<a.attackUntil){a.pose='attack';if(a.pending&&t>=a.pending.at){const victim=aliveE().find(e=>e.id===a.pending.id);if(victim&&(a.pending.ranged||dist(a,victim)<=5.2)){strike(a,victim,a.pending.damage,s);if(a.pending.ranged)for(const other of aliveE())if(other!==victim&&Math.abs(other.x-victim.x)<=9&&Math.abs(other.y-victim.y)<=8.1)strike(a,other,a.pending.damage*p.splash,s);}a.pending=null;}continue;}
  if(!e){a.pose='idle';continue;}
  const range=special?f.range:4.2,speed=special?f.speed:KNIGHT.speed,d=dist(a,e);
  if(special&&form==='ranged'&&d<range-3){const vx=a.x-e.x,vy=a.y-e.y,k=speed*dt/Math.max(.01,d);const x=clamp(a.x+vx*k,25,75),y=clamp(a.y+vy*k,27,89);if(Math.hypot(x-a.x,y-a.y)>.001){a.x=x;a.y=y;a.pose='walk';continue;}}
  if(d>range){move(a,e,speed,dt,range-.1);a.pose='walk';continue;}
  a.pose='idle';if(t<a.next)continue;const buff=special?{damage:1,speed:1}:resolve(a.hp,a.maxHp);a.attacks++;let damage=a.damage*buff.damage;
  if(special&&form==='assassin'&&a.attacks%p.teleportEvery===0){e=eligible.reduce((best,b)=>!best||b.hp<best.hp||b.hp===best.hp&&dist(a,b)<dist(a,best)?b:best,null)||e;a.x=clamp(e.x,25,75);a.y=clamp(e.y+3.3,27,89);damage*=2;a.teleportUntil=t+.35;}
  const ranged=special&&form==='ranged';a.pending={id:e.id,at:t+(ranged?.48:.21),damage,ranged};a.aim={x:e.x,y:e.y};a.attackUntil=t+(ranged?.76:.42);a.next=t+(special?f.attackEvery:KNIGHT.attackEvery/1000/buff.speed);a.pose='attack';
 }
 for(const e of aliveE()){
 const d=defs[e.type];if(e.type==='summoner'){e.pose='idle';if(t>=e.healNext){e.healNext+=1.5;const dragon=aliveE().find(x=>x.type==='dragon');if(dragon)dragon.hp=Math.min(dragon.maxHp,dragon.hp+10);e.attackUntil=t+.28;}continue;}
 const post={x:e.postX,y:e.postY};let candidates=aliveA().filter(a=>e.type!=='guard'||dist(a,post)<=18);let target=candidates.find(a=>a.id===e.locked)||closest(e,candidates);if(!target)e.locked=null;
 const slow=e.slowUntil>t?1-e.slow:1;
 if(e.type==='guard'&&!target){e.pose=move(e,post,3.25*slow,dt)?'idle':'walk';continue;}
 const b=target||base,goal=target||{x:e.baseX,y:e.baseY};const speed=(e.type==='warrior'?3.25*.85:e.type==='dragon'?3.8:3.25)*slow,range=e.type==='dragon'?10:4.1;
 if(e.type==='dragon'&&e.chargeUntil){e.pose='charge';if(t>=e.chargeUntil){e.chargeUntil=0;e.claws=0;e.fireUntil=t+.85;e.attackUntil=e.fireUntil;e.next=t+1.1;const p=e.aim;for(const a of aliveA())if(Math.abs(a.x-p.x)<=12&&Math.abs(a.y-p.y)<=5.4)strike(e,a,d.fireDamage,s);if(Math.abs(base.x-p.x)<=12&&Math.abs(base.y-p.y)<=5.4)strike(e,base,d.fireBaseDamage,s);e.pose='fire';}continue;}
 if(t<e.attackUntil){e.pose=e.fireUntil>t?'fire':'attack';continue;}
 if(dist(e,goal)>(target?range:.1)){move(e,goal,speed,dt,target?range-.05:0);e.pose=e.type==='dragon'?'hover':'walk';continue;}
 e.pose='idle';if(t<e.next)continue;if(target)e.locked=target.id;
 if(e.type==='dragon'){e.aim={x:b.x,y:b.y};if(e.claws>=3){e.chargeUntil=t+3;e.pose='charge';continue;}e.claws++;for(const a of aliveA())if(Math.abs(a.x-b.x)<=6&&Math.abs(a.y-b.y)<=5.4)strike(e,a,d.damage,s);if(Math.abs(base.x-b.x)<=6&&Math.abs(base.y-b.y)<=5.4)strike(e,base,d.baseDamage,s);e.attackUntil=t+.65;e.next=t+2;}
 else{strike(e,b,target?unitDamage(e.type,t*1000,s.number):d.baseDamage,s);e.attackUntil=t+.45;e.next=t+d.attackEvery/1000;}
 e.pose='attack';}
 s.allies=s.allies.filter(a=>a.hp>0);separate(aliveA(),dt);if(!aliveE().length||s.hp<=0)s.done=true;
}
export function snapshot(s){return {number:s.number,t:s.t,hp:s.hp,done:s.done,enemies:s.enemies.map(({id,type,hp,maxHp,x,y,pose,attackUntil,chargeUntil,fireUntil,aim})=>({id,type,hp,maxHp,x,y,pose,attackUntil,chargeUntil,fireUntil,...(aim?{aim}:{})})),allies:s.allies.map(({id,owner,unitId,form,hp,maxHp,x,y,pose,attackUntil,ready,rank,level,damage,aim,teleportUntil})=>({id,owner,unitId,form,hp,maxHp,x,y,pose,attackUntil,ready,rank,level,damage,...(aim?{aim}:{}),...(teleportUntil?{teleportUntil}:{})})),kills:s.kills};}
