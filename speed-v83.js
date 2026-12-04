export const normalizeSpeed=value=>value===3?3:value===2?2:1;
export function roomSpeed(plans,players){let last=null;for(const owner of players||[]){for(const [key,cmd] of Object.entries(plans?.[owner]?.['0']||{})){if(!cmd||cmd.kind!=='speed'||![1,2,3].includes(cmd.speed)||!Number.isFinite(cmd.at))continue;const id=owner+':'+key;if(!last||cmd.at>last.at||cmd.at===last.at&&id>last.id)last={at:cmd.at,id,speed:cmd.speed};}}return last?.speed??1;}
export function combatDelta(now,previous,prep,speed){return prep?0:Math.min(.25,Math.max(0,(now-previous)/1000))*normalizeSpeed(speed);}
export function deploymentElapsed(prep,wallElapsed,state){return prep?wallElapsed:Math.max(0,(state?.t||0)*1000);}
