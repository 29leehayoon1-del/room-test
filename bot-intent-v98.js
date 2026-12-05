export const GOALS=['rimuru','sheep','sniper','knight','balanced','save'];
export const FORMS=['assassin','ranged','heal'];
export function roomGoal(title=''){return /sheep|flock|wool/i.test(title)?'sheep':/sniper|air coverage/i.test(title)?'sniper':/rimuru|ascen/i.test(title)?'rimuru':'balanced';}
// Common commands work immediately, including while the language model downloads.
export function unitTarget(text){const t=String(text).toLowerCase();return /promise\s*2|\bp2\b/.test(t)?'promise2':/promise\s*3|\bp3\b/.test(t)?'promise3':/promise\s*1|\bp1\b/.test(t)?'promise1':/tide\s*weaver|spirit\s*summoner/.test(t)?'waterqueen':/rimuru/.test(t)?'tempest':/sheep|herder|flock/.test(t)?'sheepherder':/sniper/.test(t)?'sniper':/knight/.test(t)?'knight':null;}
export function intent(text,{hasRimuru=false,waitingForm=false,goal='balanced'}={}){
 const t=String(text).toLowerCase().trim().replace(/\b(?:ships?|sheeps)\b/g,'sheep');if(/\b(don't|dont|do not|stop|never)\b/.test(t)){if(/rimuru|sheep|sniper|knight|summon|saving|save/.test(t))return {goal:'balanced'};return {};}
 // Parse the protected object separately from the source sheep, independent of word order.
 const guardVerb=/\b(assign|attach|bind|guard|protect|defend|cover|put|send|link)\b/;
 const sheepSource=/\b(sheep|herders?|bodyguards?)\b/;
 const questionStart=/^(how|why|what|do you know|can you explain|could you explain)\b/;
 if(!questionStart.test(t)&&guardVerb.test(t)){
  const targetText=t.replace(/\b(?:sheep(?:\s+herders?)?|bodyguards?)\b/g,' ');
  const target=unitTarget(targetText);
  if(target&&target!=='sheepherder')return {action:'guard',unit:target,...(/\b(my|me|our|teammate|partner)\b/.test(t)?{peer:true}:{}),...(sheepSource.test(t)?{all:true}:{})};
 }
 const unit=unitTarget(t), question=/^(how|why|what|do you know|can you explain|could you explain)\b/.test(t);
 if(!question){if(unit&&/\bmerge\b/.test(t)){const m=t.match(/(?:\b(?:rank|merge(?:\s+level)?|to|make it)\s*\+?|\+)(10|[1-9])\b/g);const rank=m?.length?Number(m.at(-1).match(/\d+$/)[0]):null;return {action:'merge',unit,...(rank?{rank}:{})};}if(unit&&/\b(upgrade|level up)\b/.test(t))return {action:'upgrade',unit};if(unit&&/\b(sell|discard)\b/.test(t))return {action:'sell',unit};if(unit&&/\b(guard|protect|defend)\b/.test(t))return {action:'guard',unit,...(/\b(my|me|our|teammate)\b/.test(t)?{peer:true}:{})};if(/\b(roll|summon)\b/.test(t)&&!unit)return {action:'roll'};if(unit&&['promise1','waterqueen'].includes(unit)&&/\b(get|summon|roll|use)\b/.test(t))return {action:'restricted',unit};if(unit&&['promise2','promise3'].includes(unit)&&/\b(get|summon|roll)\b/.test(t))return {action:'collect',unit};}
 const form=/\b(slime|heal(?:er|ing)?)\b/.test(t)?'heal':/\b(ranged|lightning|caster)\b/.test(t)?'ranged':/\bassassin\b/.test(t)?'assassin':null;
 if(form&&(waitingForm||/rimuru|form|switch|use|go|change/.test(t))&&!/\b(what|why|how)\b/.test(t))return {form};
 if(/\b(skip|ready up|start wave)\b/.test(t)&&!/\b(why|when|how)\b/.test(t))return {ready:true};
 if(/\b(save|hold onto|stop spending)\b.*\b(crystals?|money|coins?)\b/.test(t))return {goal:'save'};
 const request=/\b(can|could|would|please|try|get|want|need|more|farm|focus|build|summon|roll|go for|aim for|make)\b/.test(t);
 if(request&&!/^(how|why|what)\b/.test(t)){if(/rimuru|ascend/.test(t))return {goal:'rimuru'};if(/sheep|herder|flock/.test(t))return {goal:'sheep'};if(/sniper|air coverage/.test(t))return {goal:'sniper'};if(/knight|frontline/.test(t))return {goal:'knight'};}
 return {};
}
export function cleanReply(text){
 let s=String(text||'').trim().replace(/^(assistant|reply):\s*/i,'');
 if(!s||/\b(?:i[’']?m named|my name is|i am named)\b/i.test(s)||/[{}\[\]`<>]|\b(?:command|reasons|acceptedCommand|myBoard|player message)\s*[:=]/i.test(s)||/as an ai|language model|won.t be able to assist|provide guidance|welcome to our arena for rangers|i cannot assist|i can.t assist|if you need assistance|specific type of game|i[’\']?d be here to help|anything i can assist|teammates, enemy combat|here to help|how can i assist/i.test(s))return '';
 s=s.split(/\n/)[0].trim().replace(/^"|"$/g,'');if(s.length>160||s.split(/\s+/).length>32)return '';return s;
}
export function parseModel(text){const s=String(text||'').trim();try{const obj=JSON.parse(s);if(!obj||typeof obj!=='object'||Array.isArray(obj)||typeof obj.reply!=='string')return {};return {reply:cleanReply(obj.reply),...(GOALS.includes(obj.goal)?{goal:obj.goal}:{}),...(FORMS.includes(obj.form)?{form:obj.form}:{}),...(obj.ready===true?{ready:true}:{}),...(['merge','upgrade','sell','guard','roll','collect'].includes(obj.action)&&(['knight','sniper','sheepherder','promise2','promise3','tempest'].includes(obj.unit)||obj.action==='roll')?{action:obj.action,unit:obj.unit,...(Number.isInteger(obj.rank)&&obj.rank>=2&&obj.rank<=10?{rank:obj.rank}:{})}:{})};}catch{return {reply:cleanReply(s)};}}
