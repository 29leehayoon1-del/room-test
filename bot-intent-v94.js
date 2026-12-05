export const GOALS=['rimuru','sheep','sniper','knight','balanced','save'];
export const FORMS=['assassin','ranged','heal'];
export function roomGoal(title=''){return /sheep|flock|wool/i.test(title)?'sheep':/sniper|air coverage/i.test(title)?'sniper':/rimuru|ascen/i.test(title)?'rimuru':'balanced';}
// Common commands work immediately, including while the language model downloads.
export function intent(text,{hasRimuru=false,waitingForm=false,goal='balanced'}={}){
 const t=String(text).toLowerCase().trim();if(/\b(don't|dont|do not|stop|never)\b/.test(t)){if(/rimuru|sheep|sniper|knight|summon|saving|save/.test(t))return {goal:'balanced'};return {};}
 const form=/\b(slime|heal(?:er|ing)?)\b/.test(t)?'heal':/\b(ranged|lightning|caster)\b/.test(t)?'ranged':/\bassassin\b/.test(t)?'assassin':null;
 if(form&&(waitingForm||/rimuru|form|switch|use|go|change/.test(t))&&!/\b(what|why|how)\b/.test(t))return {form};
 if(/\b(skip|ready up|start wave)\b/.test(t)&&!/\b(why|when|how)\b/.test(t))return {ready:true};
 if(/\b(save|hold onto|stop spending)\b.*\b(crystals?|money|coins?)\b/.test(t))return {goal:'save'};
 const request=/\b(can|could|would|please|try|get|want|need|more|farm|focus|build|summon|roll|go for|aim for|make)\b/.test(t);
 if(request&&!/^(how|why|what)\b/.test(t)){if(/rimuru|ascend/.test(t))return {goal:'rimuru'};if(/sheep|herder|flock/.test(t))return {goal:'sheep'};if(/sniper|air coverage/.test(t))return {goal:'sniper'};if(/knight|frontline/.test(t))return {goal:'knight'};}
 return {};
}
export function parseModel(text){const s=String(text||'').trim();try{const obj=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));return {reply:typeof obj.reply==='string'?obj.reply.trim().slice(0,220):'',...(GOALS.includes(obj.goal)?{goal:obj.goal}:{}),...(FORMS.includes(obj.form)?{form:obj.form}:{}),...(obj.ready===true?{ready:true}:{})};}catch{return {reply:s.replace(/^(assistant|reply):\s*/i,'').replace(/```[\s\S]*$/,'').split('\n')[0].slice(0,220)};}}
