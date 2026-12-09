export function roomProtocol(now, timestamp) {
  const ttl=300000, slots=[2,3,4];
  const members=r=>r?[r.host,...slots.map(n=>r["guest"+n+"Uid"])].filter(Boolean):[];
  const waiting=r=>!!r&&r.state==="waiting"&&typeof r.createdAt==="number"&&now()-r.createdAt<ttl;
  const joinable=r=>waiting(r)&&members(r).length<4;
  function addGuest(r,user){if(!joinable(r)||members(r).includes(user.uid))return;const n=slots.find(n=>!r["guest"+n+"Uid"]);if(!n)return;return {...r,["guest"+n+"Uid"]:user.uid,["guest"+n+"Name"]:user.name};}
  function removeMember(r,uid){if(!r||!members(r).includes(uid))return;if(r.host===uid)return null;const n=slots.find(n=>r["guest"+n+"Uid"]===uid),next={...r};delete next["guest"+n+"Uid"];delete next["guest"+n+"Name"];return next;}
  function startCrew(r,uid){if(r?.host!==uid||!waiting(r)||members(r).length<2)return;return {...r,state:"active",startAt:timestamp()};}
  return {ttl,members,waiting,joinable,addGuest,removeMember,startCrew};
}
