import {RIFT_FRAMES as seq} from './rift-frames-v157.mjs';
const root='assets/units/v157/rift/';
let atlas=null;
export function preloadRift(){if(!atlas&&typeof Image!=='undefined'){atlas=new Image();atlas.decoding='async';atlas.src=root+'actor-atlas.webp';atlas.decode?.().catch(()=>{});}return atlas;}
export function paintRiftActor(n,f){const im=preloadRift();if(!im?.complete||!im.naturalWidth)return false;if(!n.riftCanvas){const c=document.createElement('canvas');c.width=c.height=256;c.className='rift-actor156';c.setAttribute('aria-hidden','true');n.img.after(c);n.riftCanvas=c;n.riftCtx=c.getContext('2d');}if(!n.riftCtx)return false;n.img.hidden=true;if(n.riftFrame156!==f){n.riftFrame156=f;n.riftCtx.clearRect(0,0,256,256);n.riftCtx.drawImage(im,(f%8)*256,Math.floor(f/8)*256,256,256,0,0,256,256);}return true;}
export const RIFT_INTRO_MS=1700;
export const RIFT_FRAMES=Object.freeze(seq);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function riftFrame(e,t,prep,age,off,node={}){
 if(prep){node.riftVisualPose='prep';if(!off&&age>=0&&age<RIFT_INTRO_MS)return seq.summon[Math.min(seq.summon.length-1,Math.floor(age/RIFT_INTRO_MS*seq.summon.length))];return seq.idle[Math.floor(Math.max(0,age-RIFT_INTRO_MS)/190)%seq.idle.length];}
 const pose=seq[e.pose]&&e.pose!=='summon'?e.pose:'idle';const f=seq[pose];
 if(node.riftVisualPose!==pose||t<(node.riftVisualStart??0)){node.riftVisualPose=pose;node.riftVisualStart=t;}
 if(!['idle','walk'].includes(pose)&&Number.isFinite(e.riftPoseAt)){const q=clamp((t-e.riftPoseAt)/(e.riftDuration||1),0,.999999);return f[Math.floor(q*f.length)];}
 const elapsed=Math.max(0,t-(node.riftVisualStart??t));return f[Math.floor(elapsed*(pose==='walk'?16:6))%f.length];
}
export function clearRiftPortals(layer){layer.querySelectorAll('.rift-portal154').forEach(el=>el.remove());}
export function portalFrame(age){return age<1.4?clamp(Math.floor(age*12),0,15):16+Math.floor((age-1.4)*9)%16;}
export function paintRiftPortals(layer,enemies,off,time=0){
 const b=enemies.find(e=>e.type==='riftfiend'&&e.hp>0);const list=off?[]:Object.values(b?.riftPortals||{}),nodes=Array.from(layer.querySelectorAll('.rift-portal154'));
 for(let i=0;i<list.length;i++){let n=nodes[i];if(!n){n=document.createElement('span');n.className='rift-portal154';n.setAttribute('aria-hidden','true');layer.prepend(n);}const p=list[i],f=portalFrame(Math.max(0,time-(p.at??0)));n.style.left=p.x+'%';n.style.top=p.y+'%';if(n._frame!==f){n._frame=f;n.style.backgroundPosition=`${(f%8)*100/7}% ${Math.floor(f/8)*100/3}%`;}}
 for(const n of nodes.slice(list.length))n.remove();
}
export function paintRiftDeath(n,age,off){if(off||age<0||age>=RIFT_INTRO_MS)return false;n.el.hidden=false;n.el.style.display='';const f=seq.summon[seq.summon.length-1-Math.min(seq.summon.length-1,Math.floor(age/RIFT_INTRO_MS*seq.summon.length))];return paintRiftActor(n,f);}
