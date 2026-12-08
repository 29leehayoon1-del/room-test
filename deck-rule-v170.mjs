import {RARITIES,NAMES} from './grade-v152.mjs';
export const COMMON_IDS=Object.freeze([...RARITIES.common]);
export const EPIC_IDS=Object.freeze([...RARITIES.epic]);
export const STARTER_IDS=Object.freeze(['knight','promise2','spear']);
export const MIN_COMMON=2,MIN_EPIC=1,DECK_LIMIT=5;
const count=(ids,group)=>new Set((Array.isArray(ids)?ids:[]).filter(id=>group.includes(id))).size;
export const commonCount=ids=>count(ids,COMMON_IDS);
export const epicCount=ids=>count(ids,EPIC_IDS);
export const validDeck=ids=>Array.isArray(ids)&&ids.length<=DECK_LIMIT&&new Set(ids).size===ids.length&&ids.every(id=>Object.hasOwn(NAMES,id))&&commonCount(ids)>=MIN_COMMON&&epicCount(ids)>=MIN_EPIC;
// No loaned units: unlocks must come from real ownership or existing legacy access.
export const withStarterCommons=ids=>[...new Set(ids)];
export function repairDeck(ids,unlocked,fill=false){
 const available=[...new Set(unlocked)],allowed=new Set(available),out=[...new Set((Array.isArray(ids)?ids:STARTER_IDS).filter(id=>allowed.has(id)))].slice(0,DECK_LIMIT);
 const canRemove=x=>!COMMON_IDS.includes(x)&&!EPIC_IDS.includes(x)||COMMON_IDS.includes(x)&&commonCount(out)>MIN_COMMON||EPIC_IDS.includes(x)&&epicCount(out)>MIN_EPIC;
 for(const [group,min,preferred] of [[COMMON_IDS,MIN_COMMON,['promise2','spear','promise3']],[EPIC_IDS,MIN_EPIC,EPIC_IDS]]){
  for(const id of preferred){if(count(out,group)>=min)break;if(!allowed.has(id)||out.includes(id))continue;if(out.length>=DECK_LIMIT){const i=out.findLastIndex(x=>canRemove(x)&&!group.includes(x));if(i<0)break;out.splice(i,1);}out.push(id);}
 }
 if(fill)for(const id of available){if(out.length>=DECK_LIMIT)break;if(!out.includes(id))out.push(id);}
 return out;
}
