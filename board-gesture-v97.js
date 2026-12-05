// The board piece, not its current slot, owns a selected chain or sheep target.
const links=new WeakMap();
const guards=new WeakMap();
const peerTargets=new WeakMap();
export function peerAbilityTarget(s,piece){const t=piece&&peerTargets.get(piece);if(!t)return null;if(t.id==='promise1'&&s.peerBoard){const slot=s.peerBoard.cells.findIndex(c=>c?.id==='promise1');if(slot>=0)t.cell=slot;}const c=s.peerBoard?.cells?.[t.cell];if(c?.id!==t.id){if(s.peerBoard)peerTargets.delete(piece);return null;}return t;}
export function targetPiece(s,index){return index>=9&&s.cells.length===9?s.peerBoard?.cells?.[index-9]:s.cells[index];}
export function peerAbilityAction(s,from,to){const a=s.cells[from],b=s.peerBoard?.cells?.[to];if(s.cells.length!==9||!b)return 'none';return a?.id==='sheepherder'&&eligibleGuardTarget(b.id)?'guard':a?.id==='recruit-shadowdemon'&&eligibleBindTarget(b.id)?'bind':'none';}
export function choosePeerAbilityTarget(s,from,to){const a=s.cells[from],b=s.peerBoard?.cells?.[to],mode=peerAbilityAction(s,from,to);if(mode==='none')return {ok:false,reason:'Choose an eligible teammate unit.'};const same=s.cells.filter(x=>x!==a&&peerAbilityTarget(s,x)?.cell===to&&peerAbilityTarget(s,x)?.id===b.id&&x.id===a.id);if(same.length>=(mode==='guard'?5:1))return {ok:false,reason:mode==='guard'?'Only five sheep can guard one ally.':'That ally already has a Shadow Chain from your board.'};links.delete(a);guards.delete(a);peerTargets.set(a,{cell:to,id:b.id});return {ok:true};}

export const eligibleBindTarget=id=>!!id&&!['promise1','recruit-dragon','recruit-summoner','recruit-roarboss','recruit-stormboss','waterqueen'].includes(id);
export const eligibleGuardTarget=id=>!!id&&id!=='sheepherder';
export function bindTargetIndex(s,binder){if(binder?.id!=='recruit-shadowdemon')return -1;const peer=peerAbilityTarget(s,binder);if(peer)return peer.cell+9;const target=links.get(binder);const i=s.cells.indexOf(target);return target&&i>=0&&target!==binder&&eligibleBindTarget(target.id)?i:-1;}
export function guardTargetIndex(s,guard){if(guard?.id!=='sheepherder')return -1;const peer=peerAbilityTarget(s,guard);if(peer)return peer.cell+9;const target=guards.get(guard);const i=s.cells.indexOf(target);return target&&i>=0&&target!==guard&&eligibleGuardTarget(target.id)?i:-1;}
export function guardTargetCount(s,target){return [...s.cells,...(s.inventory||[])].filter(x=>x?.id==='sheepherder'&&guards.get(x)===target).length;}
export function chooseBindTarget(s,from,to){const a=s.cells[from],b=s.cells[to];if(a?.id!=='recruit-shadowdemon'||a===b||!eligibleBindTarget(b?.id))return {ok:false,reason:'Choose a different eligible ally on your board.'};if(s.cells.some(x=>x&&x!==a&&x!==b&&x.id==='recruit-shadowdemon'&&(links.get(x)===b||links.get(x)===a))||(b.id==='recruit-shadowdemon'&&bindTargetIndex(s,b)>=0))return {ok:false,reason:'That unit already has a Shadow Chain.'};peerTargets.delete(a);links.set(a,b);return {ok:true};}
export function chooseGuardTarget(s,from,to){const a=s.cells[from],b=s.cells[to];if(a?.id!=='sheepherder'||a===b||!eligibleGuardTarget(b?.id))return {ok:false,reason:'Choose a different eligible ally on your board.'};if(guardTargetCount(s,b)>=5&&guards.get(a)!==b)return {ok:false,reason:'Only five sheep can guard the same unit.'};peerTargets.delete(a);guards.set(a,b);return {ok:true};}
export function retargetMergedPiece(s,a,b,result){const peer=peerTargets.get(b)||peerTargets.get(a);if(peer)peerTargets.set(result,peer);const target=links.get(b)||links.get(a);if(result.id==='recruit-shadowdemon'&&target&&target!==a&&target!==b)links.set(result,target);const guard=guards.get(b)||guards.get(a);if(result.id==='sheepherder'&&guard&&guard!==a&&guard!==b)guards.set(result,guard);for(const p of [...s.cells,...(s.inventory||[])]){if(p&&p!==result&&(links.get(p)===a||links.get(p)===b))links.set(p,result);if(p&&p!==result&&(guards.get(p)===a||guards.get(p)===b)){if(guardTargetCount(s,result)<5)guards.set(p,result);else guards.delete(p);}}}
export function clearPocketTarget(s,p){for(const x of [...s.cells,...(s.inventory||[])]){if(x&&links.get(x)===p)links.delete(x);if(x&&guards.get(x)===p)guards.delete(x);}}
export function dragAction(s,from,to){const a=s.cells[from],b=s.cells[to];if(!a||from===to||to<0||to>=s.cells.length)return 'none';if(!b)return 'move';if(a.id===b.id&&a.rank===b.rank&&a.rank<10&&a.id!=='promise1')return 'merge';if(a.id==='recruit-shadowdemon'&&eligibleBindTarget(b.id))return 'bind';if(a.id==='sheepherder'&&eligibleGuardTarget(b.id))return guardTargetCount(s,b)>=5&&guardTargetIndex(s,a)!==to?'drop':'guard';return 'drop';}
export function hitSlot(entries,x,y,previous=null,allowPeer=false){
 const inside=r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
 const direct=entries.find(e=>inside(e.rect));if(direct)return direct.owner==='peer'&&!allowPeer?null:direct;
 const distance=e=>{const r=e.rect;return Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));};
 let best=null,bestDist=Infinity;for(const e of entries){const d=distance(e);if(d<bestDist){best=e;bestDist=d;}}
 if(!best||best.owner==='peer'&&!allowPeer||bestDist>Math.min(22,Math.max(10,best.rect.width*.30)))return null;
 const prior=entries.find(e=>e.slot===previous);if(prior&&(prior.owner!=='peer'||allowPeer)&&distance(prior)<=bestDist+3&&distance(prior)<=Math.min(22,Math.max(10,prior.rect.width*.30)))return prior;
 return best;
}
