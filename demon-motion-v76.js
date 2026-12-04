export const DEMON_TIMING=Object.freeze({attack:3,impact:1.45,shadowCast:3,shadowImpact:2.1,bloodCharge:2,bloodRecovery:1,frames:96,walkFrames:32,cell:256,columns:8});
export const isDemon=t=>t==='shadowdemon'||t==='blooddemon';
export function demonMotion(e,t){const d=DEMON_TIMING,age=Math.max(0,t-(e.demonPoseAt??0)),p=e.pose;let sheet='idle',frame=0,charging=false;const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));if(p==='walk'){sheet='walk';frame=Math.floor(age*(e.type==='blooddemon'?40:32))%32;}else if(p==='attack'){sheet='attack';frame=clamp(Math.floor(age*32),0,95);}else if(p==='cast'){sheet='cast';frame=clamp(Math.floor(age*32),0,95);charging=e.type==='blooddemon'&&t<(e.demonImpactAt??t);}return {sheet,frame,charging,face:e.demonFacing==='left'?-1:1};}
export function demonCell(i){return {x:i%8*256,y:Math.floor(i/8)*256,size:256};}
export const gemCount=e=>Math.max(0,Math.min(3,Math.floor(e.bloodStacks||0)));
