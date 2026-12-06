// The board piece, not its current slot, owns a selected chain or sheep target.
const links=new WeakMap();
const guards=new WeakMap();
const lootLinks=new WeakMap();
export function lootTargetIndex(s,a){if(a?.id!=='looter')return -1;const b=lootLinks.get(a),i=s.cells.indexOf(b);return b&&b!==a&&i>=0?i:-1;}
export function chooseLootTarget(s,from,to){const a=s.cells[from],b=s.cells[to];if(a?.id!=='looter'||!b||a===b||b.id==='looter')return {ok:false,reason:'Choose another allied unit.'};lootLinks.set(a,b);return {ok:true};}
export const eligibleBindTarget=id=>!!id&&!['promise1','recruit-dragon','recruit-summoner','recruit-roarboss','recruit-stormboss','waterqueen'].includes(id);
export const eligibleGuardTarget=id=>!!id&&id!=='sheepherder';
export function bindTargetIndex(s,binder){if(binder?.id!=='recruit-shadowdemon')return -1;const target=links.get(binder);const i=s.cells.indexOf(target);return target&&i>=0&&target!==binder&&eligibleBindTarget(target.id)?i:-1;}
export function guardTargetIndex(s,guard){if(guard?.id!=='sheepherder')return -1;const target=guards.get(guard);const i=s.cells.indexOf(target);return target&&i>=0&&target!==guard&&eligibleGuardTarget(target.id)?i:-1;}
export function guardTargetCount(s,target){return [...s.cells,...(s.inventory||[])].filter(x=>x?.id==='sheepherder'&&guards.get(x)===target).length;}
export function chooseBindTarget(s,from,to){const a=s.cells[from],b=s.cells[to];if(a?.id!=='recruit-shadowdemon'||a===b||!eligibleBindTarget(b?.id))return {ok:false,reason:'Choose a different eligible ally on your board.'};if(s.cells.some(x=>x&&x!==a&&x!==b&&x.id==='recruit-shadowdemon'&&(links.get(x)===b||links.get(x)===a))||(b.id==='recruit-shadowdemon'&&bindTargetIndex(s,b)>=0))return {ok:false,reason:'That unit already has a Shadow Chain.'};links.set(a,b);return {ok:true};}
export function chooseGuardTarget(s,from,to){const a=s.cells[from],b=s.cells[to];if(a?.id!=='sheepherder'||a===b||!eligibleGuardTarget(b?.id))return {ok:false,reason:'Choose a different eligible ally on your board.'};if(guardTargetCount(s,b)>=8&&guards.get(a)!==b)return {ok:false,reason:'Only eight sheep can guard the same unit.'};guards.set(a,b);return {ok:true};}
export function retargetMergedPiece(s,a,b,result){const target=links.get(b)||links.get(a);if(result.id==='recruit-shadowdemon'&&target&&target!==a&&target!==b)links.set(result,target);const guard=guards.get(b)||guards.get(a);if(result.id==='sheepherder'&&guard&&guard!==a&&guard!==b)guards.set(result,guard);for(const p of [...s.cells,...(s.inventory||[])]){if(p&&p!==result&&(lootLinks.get(p)===a||lootLinks.get(p)===b))lootLinks.set(p,result);if(p&&p!==result&&(links.get(p)===a||links.get(p)===b))links.set(p,result);if(p&&p!==result&&(guards.get(p)===a||guards.get(p)===b)){if(guardTargetCount(s,result)<8)guards.set(p,result);else guards.delete(p);}}}
export function clearPocketTarget(s,p){for(const x of [...s.cells,...(s.inventory||[])]){if(x&&lootLinks.get(x)===p)lootLinks.delete(x);if(x&&links.get(x)===p)links.delete(x);if(x&&guards.get(x)===p)guards.delete(x);}}
export function dragAction(s,from,to){const a=s.cells[from],b=s.cells[to];if(!a||from===to||to<0||to>=s.cells.length)return 'none';if(!b)return 'move';if(a.id==='looter'&&b.id!=='looter')return 'loot';if(a.id===b.id&&a.rank===b.rank&&a.rank<10&&a.id!=='promise1')return 'merge';if(a.id==='recruit-shadowdemon'&&eligibleBindTarget(b.id))return 'bind';if(a.id==='sheepherder'&&eligibleGuardTarget(b.id))return guardTargetCount(s,b)>=8&&guardTargetIndex(s,a)!==to?'drop':'guard';return 'drop';}
export function hitSlot(entries,x,y,previous=null){
 const inside=r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
 const direct=entries.find(e=>inside(e.rect));if(direct)return direct.owner==='peer'?null:direct;
 const distance=e=>{const r=e.rect;return Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));};
 let best=null,bestDist=Infinity;for(const e of entries){const d=distance(e);if(d<bestDist){best=e;bestDist=d;}}
 if(!best||best.owner==='peer'||bestDist>Math.min(22,Math.max(10,best.rect.width*.30)))return null;
 const prior=entries.find(e=>e.slot===previous);if(prior&&prior.owner!=='peer'&&distance(prior)<=bestDist+3&&distance(prior)<=Math.min(22,Math.max(10,prior.rect.width*.30)))return prior;
 return best;
}
