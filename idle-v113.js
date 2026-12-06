// Presentation only: one breathing loop for every preparation actor.
// Stable offsets keep units from moving in unison. No game state is changed.
export const BREATH_SECONDS=5.6;
export function idlePhase(id){let h=2166136261;for(const c of String(id)){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}return h/4294967296;}
export function applyPreparationIdle(el,active,id,form,instance){
 if(!active){if(el.dataset.idle113!==undefined){delete el.dataset.idle113;el.style.removeProperty('--idle-delay113');}return;}
 if(el.dataset.idle113!==undefined)return;
 el.dataset.idle113='';
 el.style.setProperty('--idle-delay113',(-idlePhase(instance??id)*BREATH_SECONDS)+'s');
}
