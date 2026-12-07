export const saveKey=uid=>'sa-solo156:'+uid;
const replacer=(_,v)=>v instanceof Set?{$saSet156:[...v]}:typeof v==='number'&&!Number.isFinite(v)?{$saNumber156:String(v)}:v;
const reviver=(_,v)=>v&&typeof v==='object'&&Object.hasOwn(v,'$saSet156')?new Set(v.$saSet156):v&&typeof v==='object'&&Object.hasOwn(v,'$saNumber156')?Number(v.$saNumber156):v;
export function encodeSave(v){return JSON.stringify(v,replacer);}
export function decodeSave(s,uid){try{const v=JSON.parse(s,reviver);return v?.version===156&&v.match?.kind==='solo'&&v.match.self===uid&&v.sim?.number===v.wave&&v.wave>=1&&v.wave<=20&&v.board?.state?.cells?.length===15&&v.match.rewarded152 instanceof Set&&v.match.rewardPending152 instanceof Set&&Number.isFinite(v.savedAt)?v:null;}catch{return null;}}
const shiftVotes=(votes,d)=>{for(const k of Object.keys(votes||{}))if(Number.isFinite(votes[k]))votes[k]+=d;};
export function resumeSave(v,now){const d=now-v.savedAt,m=v.match; m.startAt+=d;shiftVotes(m.votes,d);for(const x of Object.values(m.testWaves||{})){x.startAt+=d;shiftVotes(x.votes,d);}const seen=new Set();for(const f of [v.sim.waveFinish,...Object.values(v.sim.waveFinishes||{}),...Object.values(v.observedFinishes||{})]){if(!f||seen.has(f))continue;seen.add(f);for(const k of ['startAt','chooseAt','endAt'])if(Number.isFinite(f[k]))f[k]+=d;}if(v.finishedAt)v.finishedAt+=d;v.savedAt=now;return v;}
export function forfeitMarker(plans,players){for(const uid of players)for(const p of Object.values(plans?.[uid]?.['0']||{}))if(p?.kind==='forfeit156')return uid;return null;}
