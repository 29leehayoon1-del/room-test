import {peerAbilityAction,choosePeerAbilityTarget,guardTargetIndex,bindTargetIndex,targetPiece} from './board-gesture-v98.js';
// Registry: future targeted abilities can add their own index resolver here.
export const TARGETED={sheepherder:{kind:'guard',icon:'🐑',index:guardTargetIndex},'recruit-shadowdemon':{kind:'bind',icon:'⛓',index:bindTargetIndex}};
export function linksOf(s){return (s?.cells||[]).flatMap((c,from)=>{const def=TARGETED[c?.id];if(!def)return [];const i=def.index(s,c),b=targetPiece(s,i);return i>=0&&b?[{from,to:i%9,peer:i>=9,kind:def.kind,source:c.id,target:b.id}]:[];});}
export function proposal(s,from,to,id){const a=s.cells[from],b=s.peerBoard?.cells?.[to],kind=peerAbilityAction(s,from,to);if(kind==='none')return null;return {id,from,to,kind,source:a.id,target:b.id,sourceRank:a.rank,targetRank:b.rank};}
export function validProposal(p,source,target){if(!p||!Number.isInteger(p.from)||!Number.isInteger(p.to)||p.from<0||p.from>=9||p.to<0||p.to>=9)return false;const a=source?.cells?.[p.from],b=target?.cells?.[p.to];return !!(a&&b&&a.id===p.source&&a.rank===p.sourceRank&&b.id===p.target&&b.rank===p.targetRank&&peerAbilityAction({...source,peerBoard:target},p.from,p.to)===p.kind);}
export function applyProposal(s,p){return validProposal(p,s,s.peerBoard)?choosePeerAbilityTarget(s,p.from,p.to):{ok:false,reason:'Board changed; send a new request.'};}
const prefix='~SA98~';
export function encodeAbility(data){return prefix+JSON.stringify(data);}
export function decodeAbility(text){if(typeof text!=='string'||!text.startsWith(prefix))return null;try{const d=JSON.parse(text.slice(prefix.length));return ['req','res','links'].includes(d?.type)?d:null;}catch{return null;}}
export function compactLinks(s){return linksOf(s).map(l=>[l.from,l.to,l.peer?1:0,l.kind==='guard'?0:1]);}
export function expandLinks(raw,source,target){return (Array.isArray(raw)?raw:[]).slice(0,9).flatMap(x=>{if(!Array.isArray(x)||x.length!==4||!Number.isInteger(x[0])||!Number.isInteger(x[1])||x[0]<0||x[0]>8||x[1]<0||x[1]>8||![0,1].includes(x[2])||![0,1].includes(x[3]))return [];const [from,to,peer,k]=x,a=source?.cells?.[from],b=(peer?target:source)?.cells?.[to],kind=k?'bind':'guard';return a&&b&&TARGETED[a.id]?.kind===kind?[{from,to,peer:!!peer,kind,source:a.id,target:b.id}]:[];});}

// Receiver-side capacity includes its own links and already observed peer links.
export function canApprove(p,source,target,peerRaw=[],reserved=[]){if(!validProposal(p,source,target))return false;const own=linksOf(target).filter(l=>!l.peer&&l.to===p.to&&l.kind===p.kind);const incoming=expandLinks(peerRaw,source,target).filter(l=>l.peer&&l.to===p.to&&l.kind===p.kind&&l.from!==p.from);const waiting=reserved.filter(q=>q.to===p.to&&q.kind===p.kind&&q.from!==p.from&&!incoming.some(l=>l.from===q.from));return own.length+incoming.length+waiting.length<(p.kind==='guard'?5:1);}
