export const PROMISES=[1,2,3].map(n=>({id:'promise'+n,name:'Promise '+n,rarity:'common',icon:`assets/units/v54/p${n}-portrait.webp`,ascensionOnly:n===1}));
export const RECRUITS={goblin:{name:'Goblin',hp:30,damage:6,spa:1.5,speed:3.25},warrior:{name:'Goblin Warrior',hp:50,damage:3,spa:1.5,speed:2.76},guard:{name:'Goblin Guard',hp:70,damage:3,spa:1.5,speed:3.25},greed:{name:'Greed Goblin',hp:95,damage:3,spa:1.6,speed:3.25},stormboss:{name:'Tempest Warlord',hp:700,damage:16,spa:2.5,speed:2.76,boss:true},summoner:{name:'Goblin Dragonkeeper',hp:30,damage:0,spa:1.5,speed:0,boss:true},dragon:{name:'Dreadwing Dragon',hp:300,damage:9,spa:2,speed:3.8,boss:true,flying:true}};
export const isPromise=id=>/^promise[123]$/.test(id||'');
export const isRecruit=id=>typeof id==='string'&&id.startsWith('recruit-')&&!!RECRUITS[id.slice(8)];
export const promiseIcon=id=>PROMISES.find(p=>p.id===id)?.icon;
export const recruitIcon=type=>{const key=type==='guard'?'goblin':type;const modern=['greed','stormboss'].includes(key);const pose=key==='dragon'?'walk':key==='summoner'?'walk':modern?'walk':'idle';return `assets/units/v54/rear-${key}-${pose}-0.webp`;};
export function recruitStats(type,rank=1){const base=RECRUITS[type];if(!base)return {hp:0,damage:0,spa:1.5,speed:0,range:4.2};const mult=Math.pow(1.8,Math.max(0,Math.min(9,rank-1)));return {...base,hp:Math.round(base.hp*mult),damage:base.damage*mult};}
export function pickPromise(s,n,allowed){if(s.promisePath||![1,2,3].includes(n)||n===1&&!allowed)return false;s.promisePath=n;if(n===1){s.cells[0]={id:'promise1',rank:10};s.levels.promise1=6;}return true;}
export function recruitReward(s,wave,entries,rng=Math.random){
 if(s.promisePath!==1||s.recruitedWaves.includes(wave)||!entries.length)return null;
 s.recruitedWaves.push(wave);
 const i=Math.min(entries.length-1,Math.floor(rng()*entries.length));
 const chosen=entries[i][0],type=['dragon','summoner'].includes(chosen)?'summoner':chosen;
 const r={id:'recruit-'+type,rank:1,token:wave,dragonCell:27,base:{hp:RECRUITS[type].hp,damage:RECRUITS[type].damage}};
 const pocket=Array.isArray(s.inventory)?s.inventory:(s.inventory=Array(3).fill(null));
 const emptyPocket=pocket.findIndex(v=>v==null);
 let destination='pocket',slot=emptyPocket;
 if(emptyPocket>=0)pocket[emptyPocket]=r;
 else {
  const emptyBoard=Array.isArray(s.cells)?s.cells.findIndex(v=>v==null):-1;
  if(emptyBoard>=0){s.cells[emptyBoard]=r;destination='board';slot=emptyBoard;}
  else {pocket[0]=r;destination='pocket';slot=0;}
 }
 return {r,i,destination,slot};
}
export function promiseStats(id,rank,level,dots=rank){const k=1.8**(rank-1)*(1+.1*(level-1));return id==='promise1'?{hp:1,damage:0,spa:99,speed:4,range:0}:id==='promise2'?{hp:Math.round(22*k)+5*dots,damage:5*k,spa:1.6,speed:3.8,range:10,air:true}:{hp:Math.round(48*k),damage:18*k,spa:3.1,speed:1.625,range:4.2};}
export function spawnPromise(s,owner,cycle,p,seat,coop,plan){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=15||!Number.isInteger(p.rank)||p.rank<1||p.rank>10||!Number.isInteger(p.level)||p.level<1||p.level>6)return;const recruit=isRecruit(p.unitId),type=recruit?p.unitId.slice(8):null,once=recruit||p.unitId==='promise1',token=recruit?Number(String(p.form).split(':')[0]):0,key=owner+':'+(recruit?'recruit:'+token:p.unitId);if(recruit&&(!Number.isInteger(token)||token<1||token>=s.number||type==='dragon'))return;if(once&&s.waveOnce[key])return;if(once)s.waveOnce[key]=true;const dots=plan.filter(q=>q.unitId==='promise2').reduce((a,b)=>a+Math.max(1,Math.min(10,Number(b.rank)||1)),0);const st=recruit?{...recruitStats(type,p.rank),range:type==='dragon'?10:4.2}:promiseStats(p.unitId,p.rank,p.level,dots);const x=30+(p.cell%5)*10+(coop?(seat===0?-2.6:2.6):0),y=83+Math.floor(p.cell/5)*2;const make=(unitId,st,x,y,extra={})=>({id:owner+'-'+cycle+'-'+unitId+'-'+p.cell,unitId,owner,form:'assassin',rank:p.rank,level:p.level,hp:st.hp,maxHp:st.hp,damage:st.damage,x,y,ready:s.t,next:s.t,attackUntil:0,pose:'idle',attacks:0,shields:0,flying:!!st.flying,postX:x,postY:y,gatherReady:s.t+25,deadAllies:0, ...extra});const a=make(p.unitId,st,x,y);s.allies.push(a);if(type==='summoner'){const pos=Math.max(0,Math.min(39,Number(String(p.form).split(':')[1])||0));const dragonStats={...recruitStats('dragon',p.rank),range:10};const d=make('recruit-dragon',dragonStats,28+(pos%8)*6,60+Math.floor(pos/8)*5,{parent:a.id});s.allies.push(d);}}
export function promiseDeath(s,b,emit){if(b.unitId==='promise1'){const r={id:'promise-'+b.id,wave:s.number,x:b.x,y:b.y,owner:b.owner};s.rewardLedger['w'+s.number+'_'+r.id]=r;}if(b.unitId==='promise2'&&b.rank>=3){for(const u of s.allies.filter(u=>u.hp>0&&!u.invulnerable)){u.shields=(u.shields||0)+1;emit(s,{kind:'promiseShield',x:u.x,y:u.y});}}for(const u of s.allies)if(u.hp>0&&u.owner===b.owner&&u.unitId==='recruit-stormboss')u.deadAllies=(u.deadAllies||0)+1;const group=s.allies.filter(u=>u.hp>0&&u.owner===b.owner&&u.unitId==='promise3');if(group.length){const hp=b.maxHp*.3/group.length,dmg=(b.damage+(b.stolenDamage||0))*.3/group.length;for(const u of group){u.maxHp+=hp;u.hp+=hp;u.damage+=dmg;emit(s,{kind:'promiseBuff',x:u.x,y:u.y});}}if(b.unitId==='recruit-greed'&&b.stealBonus){const allies=s.allies.filter(u=>u.hp>0&&u.owner===b.owner);for(const u of allies)u.damage+=b.stealBonus/allies.length;}}
export function stepPromise(s,a,defs,dt,api){
 const {strike,emit,move,closest,dist,aliveE,aliveA,addStat}=api,t=s.t,id=a.unitId,type=id.slice(8);
 if(id==='promise1'){a.pose='idle';return;}
 if(id==='promise3'&&t-a.ready<.55){a.pose='equip';return;}
 const recruit=isRecruit(id),st=recruit?{...recruitStats(type,a.rank),range:type==='dragon'?10:4.2}:promiseStats(id,a.rank,a.level);
 if(type==='stormboss'){
  if(a.cocoonUntil>0){a.pose='charge';if(t<a.cocoonUntil)return;const n=a.deadAllies||0,gain=a.maxHp*.10*n;a.maxHp+=gain;a.hp+=gain;a.damage*=1+.05*n;a.cocoonUntil=0;emit(s,{kind:'promiseBuff',x:a.x,y:a.y});}
  if(t>=a.gatherReady&&t>=a.attackUntil&&!a.pending){a.gatherReady=t+25;a.cocoonUntil=t+10;a.pose='charge';return;}
  if(a.dashReady){a.dashReady=false;const victim=closest(a,aliveE().filter(e=>!defs[e.type].flying));if(victim){a.x=victim.x;a.y=Math.min(89,victim.y+1.5);strike(a,victim,a.damage*.5,s);a.attackUntil=t+.35;a.pose='attack';return;}}
 }
 if(type==='summoner'){a.pose=t<a.attackUntil?'attack':'idle';if(t>=a.next){const d=aliveA().find(d=>d.parent===a.id&&d.unitId==='recruit-dragon');if(d){const old=d.hp;d.hp=Math.min(d.maxHp,d.hp+10);addStat?.(s,a,'healing',d.hp-old);emit(s,{kind:'promiseBuff',x:d.x,y:d.y});a.pose='attack';a.attackUntil=t+.65;}a.next=t+1.5;}return;}
 if(a.pending){if(t>=a.pending.at){const e=aliveE().find(e=>e.id===a.pending.id);if(e){const dmg=a.pending.damage;if(type==='dragon'){const point=a.pending.aim;emit(s,{kind:a.pending.fire?'promiseDragonFire':'promiseDragonClaw',x:a.x,y:a.y,tx:point.x,ty:point.y});for(const target of aliveE().filter(b=>Math.abs(b.x-point.x)<=(a.pending.fire?12:6)&&Math.abs(b.y-point.y)<=5.4))strike(a,target,dmg,s);}else{strike(a,e,dmg,s);if(type==='stormboss'&&e.hp<=0)a.dashReady=true;}if(type==='greed'){a.damage++;a.stealBonus=(a.stealBonus||0)+1;e.stolenByRecruit=(e.stolenByRecruit||0)+1;}}a.pending=null;}a.pose='attack';return;}
 if(t<a.attackUntil){a.pose='attack';return;}
 let eligible=aliveE().filter(e=>st.air||st.flying||!defs[e.type].flying);if(type==='guard')eligible=eligible.filter(e=>dist(e,{x:a.postX,y:a.postY})<=18);const e=closest(a,eligible);
 if(!e){a.pose=type==='guard'&&!move(a,{x:a.postX,y:a.postY},st.speed,dt)?'walk':'idle';return;}
 a.aim={x:e.x,y:e.y,flying:!!defs[e.type].flying};if(dist(a,e)>st.range){move(a,e,st.speed,dt,st.range-.1);a.pose='walk';return;}
 a.pose='idle';if(t<a.next)return;a.attacks++;const fire=type==='dragon'&&a.attacks%4===0,wind=fire?3:.32;const damage=type==='warrior'?a.damage*1.01**Math.floor(t-a.ready):fire?33.75:a.damage;
 a.pending={id:e.id,at:t+wind,damage,fire,aim:{x:e.x,y:e.y}};a.attackUntil=t+wind+.35;a.poseAt=t;a.next=t+(fire?4.1:st.spa);a.pose='attack';
 if(id==='promise2')emit(s,{kind:'promiseShot',x:a.x,y:a.y,tx:e.x,ty:e.y});if(id==='promise3')emit(s,{kind:'promiseSlash',x:e.x,y:e.y});
}
export function promiseFrame(a,t){
 if(a.unitId==='promise3'&&a.pose==='equip')return `assets/units/v54/p3-equip-${Math.min(5,Math.floor(Math.max(0,t-(a.ready||0))/.55*6))}.webp`;
 const n=Number(a.unitId.slice(-1));
 const pose=a.pose==='walk'?'walk':a.pose==='attack'?'attack':'idle';
 const counts={1:{idle:14,walk:20,attack:10},2:{idle:14,walk:14,attack:24},3:{idle:24,walk:32,attack:40}};
 const rates={1:{idle:8,walk:16},2:{idle:8,walk:14},3:{idle:12,walk:18}};
 const attackDur={1:.56,2:.78,3:1.08};
 const count=counts[n][pose];
 const i=pose==='attack'
   ? Math.min(count-1,Math.floor(Math.max(0,1-((a.attackUntil||t)-t)/attackDur[n])*count))
   : Math.floor(t*(pose==='walk'?rates[n].walk:rates[n].idle))%count;
 return `assets/units/v54/p${n}-${pose}-hi-${i}.webp`;
}
export function recruitFrame(a,t){const type=a.unitId.slice(8),key=type==='guard'?'goblin':type,modern=['greed','stormboss'].includes(key);let pose=a.pose==='walk'?'walk':a.pose==='attack'?'attack':a.pose==='charge'?'charge':'idle';if(modern&&pose!=='attack')pose='walk';const counts={goblin:{idle:8,walk:8,attack:8,charge:8,fire:8},warrior:{idle:8,walk:8,attack:8,charge:8,fire:8},summoner:{idle:8,walk:8,attack:8,charge:8,fire:8},dragon:{idle:8,walk:8,attack:8,charge:8,fire:8},greed:{walk:4,attack:4},stormboss:{walk:4,attack:4}};const rate=modern?7.5:11.5;const count=(counts[key]&&counts[key][pose])||1;const attackDur=type==='dragon'&&a.pending?.fire?1.2:.7;const i=pose==='attack'?Math.min(count-1,Math.floor(Math.max(0,1-((a.attackUntil||t)-t)/attackDur)*count)):Math.floor(t*rate)%count;return `assets/units/v54/rear-${key}-${pose}-${i}.webp`;}
