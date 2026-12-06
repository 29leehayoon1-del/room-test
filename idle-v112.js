// Presentation-only idle choreography. No combat state, positions, or timers are mutated.
// [animation, duration in seconds]; recruited actors share the enemy's theme but use a slower cadence.
export const IDLE_PROFILES=Object.freeze({
 knight:['knight',4.8], sniper:['sniper',6.4], promise1:['curious',4.2],
 promise2:['shield',5.1], promise3:['sword',6.1], sheepherder:['sheep',2.8],
 'tempest:assassin':['assassin',3.6], 'tempest:ranged':['caster',4.5], 'tempest:heal':['slime',2.4],
 waterqueen:['waterqueen',4.8], leopard:['leopard',2.9], tiger:['tiger',3.7], waterdragon:['waterdragon',3.2],
 goblin:['goblin',3.1], guard:['guard',4.4], warrior:['warrior',4.3], greed:['greed',2.5],
 summoner:['summoner',4.7], dragon:['dragon',2.6], stormboss:['storm',4.0], roarboss:['roar',5.4],
 shadowdemon:['shadow',4.1], blooddemon:['blood',4.9]
});
export function idleProfile(id,form='assassin'){
 const recruit=id.startsWith('recruit-'),key=id==='tempest'?'tempest:'+form:id.replace(/^recruit-/,'');
 const [name,duration]=IDLE_PROFILES[key]||['breathe',3.4];return {name,duration:recruit?duration*1.12:duration};
}
export function idlePhase(id){let h=2166136261;for(const c of String(id)){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}return h/4294967296;}
// Advance existing sprite sequences at wall-clock speed, even while combat time is frozen.
export function idleClock(now,id,{reduced=false,light=false}={}){if(reduced)return 0;const fps=light?12:24;return Math.floor((now/1000+idlePhase(id)*7)*fps)/fps;}
export function idleGesture(a,t,reduced=false){
 if(reduced)return a;
 // Existing authored look-around and sword-draw sequences; play once, then return to idle.
 if(a.unitId==='promise1'){const p=t%7.2;if(p>=5.5&&p<6.15)return {...a,pose:'look',poseAt:t-(p-5.5)};}
 if(a.unitId==='promise3'){const p=t%9;if(p>=7&&p<7.55)return {...a,pose:'equip',poseAt:t-(p-7)};}
 return a;
}
export function applyPreparationIdle(el,active,id,form,instance){
 if(!active){if(el.dataset.idle112!==undefined){delete el.dataset.idle112;el.style.removeProperty('--idle-duration112');el.style.removeProperty('--idle-delay112');}return;}
 const {name,duration}=idleProfile(id,form);const key=name+':'+duration;
 if(el.dataset.idle112===key)return;
 el.dataset.idle112=key;el.style.setProperty('--idle-duration112',duration+'s');el.style.setProperty('--idle-delay112',(-idlePhase(instance)*duration)+'s');
}
