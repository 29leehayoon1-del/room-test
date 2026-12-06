export const dragThreshold=type=>type==='touch'?3:2;
export const distanceToRect=(r,x,y)=>Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
export function nearestDrop(entries,x,y,{pad=24,previous=null}={}){
 const direct=entries.filter(e=>distanceToRect(e.rect,x,y)===0).sort((a,b)=>center(a.rect,x,y)-center(b.rect,x,y))[0];
 if(direct)return direct.blocked?null:direct;
 const ranked=entries.map(e=>({e,d:distanceToRect(e.rect,x,y)})).sort((a,b)=>a.d-b.d||center(a.e.rect,x,y)-center(b.e.rect,x,y));
 const best=ranked[0];if(!best||best.e.blocked||best.d>pad)return null;
 const prior=ranked.find(v=>v.e.slot===previous);return prior&&!prior.e.blocked&&prior.d<=pad&&prior.d<=best.d+2?prior.e:best.e;
}
const center=(r,x,y)=>Math.hypot(x-(r.left+r.right)/2,y-(r.top+r.bottom)/2);
