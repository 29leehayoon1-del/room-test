const root='assets/units/v155/rift/';
const seq={idle:[0,1,2,3,4,5,6,7],walk:Array.from({length:16},(_,i)=>64+i),attack:[0,17,18,19,20,21,22,23,24,0],portal:[0,27,28,28,27,0],smash:[0,37,38,39,40,41,42,43,44,0],guards:[0,47,48,49,50,51,52,53,0],summon:Array.from({length:15},(_,i)=>80+i)};
export const RIFT_INTRO_MS=1250;
export const RIFT_FRAMES=Object.freeze(seq);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function riftFrame(e,t,prep,age,off,node={}){
 if(prep){node.riftVisualPose='prep';if(!off&&age>=0&&age<RIFT_INTRO_MS)return seq.summon[Math.min(seq.summon.length-1,Math.floor(age/RIFT_INTRO_MS*seq.summon.length))];return seq.idle[Math.floor(Math.max(0,age-RIFT_INTRO_MS)/190)%seq.idle.length];}
 const pose=seq[e.pose]&&e.pose!=='summon'?e.pose:'idle';const f=seq[pose];
 if(node.riftVisualPose!==pose||t<(node.riftVisualStart??0)){node.riftVisualPose=pose;node.riftVisualStart=t;}
 if(!['idle','walk'].includes(pose)&&Number.isFinite(e.riftPoseAt)){const q=clamp((t-e.riftPoseAt)/(e.riftDuration||1),0,.999999);return f[Math.floor(q*f.length)];}
 const elapsed=Math.max(0,t-(node.riftVisualStart??t));return f[Math.floor(elapsed*(pose==='walk'?16:5.3))%f.length];
}
export function clearRiftPortals(layer){layer.querySelectorAll('.rift-portal154').forEach(el=>el.remove());}
export function portalFrame(age){return age<1.4?clamp(Math.floor(age*12),0,15):16+Math.floor((age-1.4)*9)%16;}
export function paintRiftPortals(layer,enemies,off,time=0){
 const b=enemies.find(e=>e.type==='riftfiend'&&e.hp>0);const list=off?[]:Object.values(b?.riftPortals||{}),nodes=Array.from(layer.querySelectorAll('.rift-portal154'));
 for(let i=0;i<list.length;i++){let n=nodes[i];if(!n){n=document.createElement('span');n.className='rift-portal154';n.setAttribute('aria-hidden','true');layer.prepend(n);}const p=list[i],f=portalFrame(Math.max(0,time-(p.at??0)));n.style.left=p.x+'%';n.style.top=p.y+'%';if(n._frame!==f){n._frame=f;n.style.backgroundPosition=`${(f%8)*100/7}% ${Math.floor(f/8)*100/3}%`;}}
 for(const n of nodes.slice(list.length))n.remove();
}
export function paintRiftDeath(n,age,off){if(off||age<0||age>=RIFT_INTRO_MS)return false;n.el.hidden=false;n.el.style.display='';const f=seq.summon[seq.summon.length-1-Math.min(seq.summon.length-1,Math.floor(age/RIFT_INTRO_MS*seq.summon.length))],src=root+String(f).padStart(2,'0')+'.webp';if(n.last!==src){n.last=src;n.img.src=src;}return true;}
