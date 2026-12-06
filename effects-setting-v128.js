// Room commands are append-only, on each player's existing deployment control channel.
export function roomEffects(plans,players){
 const valid=Array.isArray(players)?[...new Set(players)]:[];
 const events=[];
 for(const owner of valid)for(const [key,c] of Object.entries(plans?.[owner]?.['0']||{})){
  if(c?.kind!=='effects'||!Number.isFinite(c.at)||!['request','accept','decline','cancel','enable'].includes(c.action))continue;
  events.push({owner,key,id:owner+':'+key,at:c.at,action:c.action,request:c.request});
 }
 events.sort((a,b)=>a.at-b.at||(a.key<b.key?-1:a.key>b.key?1:a.owner.localeCompare(b.owner)));
 let off=false,pending=null,last=null;
 if(valid.length!==2)return {off,pending,last};
 for(const e of events){
  if(e.action==='enable'&&off){off=false;pending=null;last=e;continue;}
  if(e.action==='request'&&!off&&!pending){pending=e;last=e;continue;}
  if(!pending||e.request!==pending.id)continue;
  if(e.action==='cancel'&&e.owner===pending.owner){pending=null;last=e;continue;}
  if(e.owner!==pending.owner&&(e.action==='accept'||e.action==='decline')){off=e.action==='accept';pending=null;last=e;}
 }
 return {off,pending,last};
}
