const STYLE_ID='prep-idle-v115';

function injectStyle(){
 if(document.getElementById(STYLE_ID))return;
 const style=document.createElement('style');
 style.id=STYLE_ID;
 style.textContent=`
 .prep-breathing{--prep-dur:5.6s;--prep-delay:0s;--prep-origin:50% 82%;}
 .prep-breathing>img,
 .prep-breathing>canvas{
  animation-duration:var(--prep-dur);
  animation-delay:var(--prep-delay);
  animation-iteration-count:infinite;
  animation-timing-function:linear;
  transform-origin:var(--prep-origin);
  will-change:translate,rotate;
 }
 .prep-breathing.prep-light>img,.prep-breathing.prep-light>canvas{animation-name:prepBreatheLight115;}
 .prep-breathing.prep-steady>img,.prep-breathing.prep-steady>canvas{animation-name:prepBreatheSteady115;}
 .prep-breathing.prep-heavy>img,.prep-breathing.prep-heavy>canvas{animation-name:prepBreatheHeavy115;}
 .prep-breathing.prep-hover>img,.prep-breathing.prep-hover>canvas{animation-name:prepBreatheHover115;}
 .prep-breathing.prep-tense>img,.prep-breathing.prep-tense>canvas{animation-name:prepBreatheTense115;}
 .prep-breathing.prep-stoic>img,.prep-breathing.prep-stoic>canvas{animation-name:prepBreatheStoic115;}
 @keyframes prepBreatheLight115{
  0%{translate:0 0;rotate:0deg}
  14%{translate:var(--prep-x1) var(--prep-y1);rotate:var(--prep-r1)}
  34%{translate:var(--prep-x2) var(--prep-y2);rotate:var(--prep-r2)}
  48%{translate:var(--prep-x3) var(--prep-y3);rotate:var(--prep-r3)}
  71%{translate:var(--prep-x4) var(--prep-y4);rotate:var(--prep-r4)}
  100%{translate:0 0;rotate:0deg}
 }
 @keyframes prepBreatheSteady115{
  0%{translate:0 0;rotate:0deg}
  18%{translate:var(--prep-x1) var(--prep-y1);rotate:var(--prep-r1)}
  39%{translate:var(--prep-x2) var(--prep-y2);rotate:var(--prep-r2)}
  57%{translate:var(--prep-x3) var(--prep-y3);rotate:var(--prep-r3)}
  78%{translate:var(--prep-x4) var(--prep-y4);rotate:var(--prep-r4)}
  100%{translate:0 0;rotate:0deg}
 }
 @keyframes prepBreatheHeavy115{
  0%{translate:0 0;rotate:0deg}
  21%{translate:var(--prep-x1) var(--prep-y1);rotate:var(--prep-r1)}
  43%{translate:var(--prep-x2) var(--prep-y2);rotate:var(--prep-r2)}
  61%{translate:var(--prep-x3) var(--prep-y3);rotate:var(--prep-r3)}
  83%{translate:var(--prep-x4) var(--prep-y4);rotate:var(--prep-r4)}
  100%{translate:0 0;rotate:0deg}
 }
 @keyframes prepBreatheHover115{
  0%{translate:0 0;rotate:0deg}
  24%{translate:var(--prep-x1) var(--prep-y1);rotate:var(--prep-r1)}
  48%{translate:var(--prep-x2) var(--prep-y2);rotate:var(--prep-r2)}
  68%{translate:var(--prep-x3) var(--prep-y3);rotate:var(--prep-r3)}
  84%{translate:var(--prep-x4) var(--prep-y4);rotate:var(--prep-r4)}
  100%{translate:0 0;rotate:0deg}
 }
 @keyframes prepBreatheTense115{
  0%{translate:0 0;rotate:0deg}
  11%{translate:var(--prep-x1) var(--prep-y1);rotate:var(--prep-r1)}
  28%{translate:var(--prep-x2) var(--prep-y2);rotate:var(--prep-r2)}
  41%{translate:var(--prep-x3) var(--prep-y3);rotate:var(--prep-r3)}
  65%{translate:var(--prep-x4) var(--prep-y4);rotate:var(--prep-r4)}
  100%{translate:0 0;rotate:0deg}
 }
 @keyframes prepBreatheStoic115{
  0%{translate:0 0;rotate:0deg}
  26%{translate:var(--prep-x1) var(--prep-y1);rotate:var(--prep-r1)}
  49%{translate:var(--prep-x2) var(--prep-y2);rotate:var(--prep-r2)}
  71%{translate:var(--prep-x3) var(--prep-y3);rotate:var(--prep-r3)}
  88%{translate:var(--prep-x4) var(--prep-y4);rotate:var(--prep-r4)}
  100%{translate:0 0;rotate:0deg}
 }
 @media (prefers-reduced-motion: reduce){
  .prep-breathing>img,.prep-breathing>canvas{animation:none!important;translate:0 0;rotate:0deg;will-change:auto}
 }
 `;
 document.head.append(style);
}

function hash(text=''){
 let h=2166136261>>>0;
 for(let i=0;i<text.length;i++){
  h^=text.charCodeAt(i);
  h=Math.imul(h,16777619);
 }
 return h>>>0;
}
const rand=(h,shift,span=1000)=>((h>>>shift)%span)/span;
const px=n=>`${Number(n.toFixed(3))}px`;
const deg=n=>`${Number(n.toFixed(3))}deg`;

const TEMPLATES={
 light:{anim:'prep-light',dur:4.95,origin:'50% 84%',rise:1.0,drop:0.2,rot:0.18,side:0.12},
 steady:{anim:'prep-steady',dur:5.55,origin:'50% 84%',rise:1.15,drop:0.26,rot:0.18,side:0.10},
 heavy:{anim:'prep-heavy',dur:6.15,origin:'50% 86%',rise:1.5,drop:0.32,rot:0.22,side:0.10},
 hover:{anim:'prep-hover',dur:6.65,origin:'50% 76%',rise:1.7,drop:0.20,rot:0.16,side:0.14},
 tense:{anim:'prep-tense',dur:4.45,origin:'50% 82%',rise:0.95,drop:0.18,rot:0.26,side:0.16},
 stoic:{anim:'prep-stoic',dur:6.95,origin:'50% 84%',rise:0.85,drop:0.12,rot:0.12,side:0.08}
};

function baseType(unitId='',form=''){
 const id=String(unitId||'').toLowerCase();
 const core=id.startsWith('recruit-')?id.slice(8):id;
 if(core==='tempest')return form?`tempest:${String(form).toLowerCase()}`:'tempest';
 return core;
}
function profileFor(unitId='',form=''){
 const raw=String(unitId||'').toLowerCase();
 if(['recruit-shadowdemon','recruit-blooddemon'].includes(raw))return TEMPLATES.stoic;
 const id=baseType(unitId,form);
 if(['goblin','guard','promise1','sheepherder','leopard'].includes(id))return TEMPLATES.light;
 if(['warrior','knight','promise2','promise3','absorber','roarboss','tiger'].includes(id))return TEMPLATES.heavy;
 if(['summoner','sniper','waterdragon'].includes(id))return TEMPLATES.steady;
 if(['dragon','stormboss','waterqueen','tempest:heal'].includes(id))return TEMPLATES.hover;
 if(['greed','blooddemon','shadowdemon','tempest:assassin','tempest:ranged'].includes(id))return TEMPLATES.tense;
 return TEMPLATES.steady;
}

function setVars(el,profile,h){
 const durMul=0.94+rand(h,0,120)*0.001;
 const dur=profile.dur*durMul;
 const rise=profile.rise*(0.92+rand(h,7,180)*0.001);
 const drop=profile.drop*(0.92+rand(h,15,160)*0.001);
 const rot=profile.rot*(0.9+rand(h,23,160)*0.001);
 const side=profile.side*(0.85+rand(h,12,220)*0.001);
 const mirror=(h&1)?1:-1;
 el.style.setProperty('--prep-dur',`${dur.toFixed(3)}s`);
 el.style.setProperty('--prep-delay',`${(-dur*rand(h,4,1000)).toFixed(3)}s`);
 el.style.setProperty('--prep-origin',profile.origin);
 el.style.setProperty('--prep-x1',px(side*0.35*mirror));
 el.style.setProperty('--prep-x2',px(side*0.75*-mirror));
 el.style.setProperty('--prep-x3',px(side*0.22*mirror));
 el.style.setProperty('--prep-x4',px(side*0.5*-mirror));
 el.style.setProperty('--prep-y1',px(-rise*0.48));
 el.style.setProperty('--prep-y2',px(-rise));
 el.style.setProperty('--prep-y3',px(-rise*0.72));
 el.style.setProperty('--prep-y4',px(drop));
 el.style.setProperty('--prep-r1',deg(rot*-0.42*mirror));
 el.style.setProperty('--prep-r2',deg(rot*0.55*mirror));
 el.style.setProperty('--prep-r3',deg(rot*0.15*-mirror));
 el.style.setProperty('--prep-r4',deg(rot*-0.28*mirror));
}

function clearClasses(el){
 el.classList.remove('prep-breathing','prep-light','prep-steady','prep-heavy','prep-hover','prep-tense','prep-stoic');
}

export function applyPreparationIdle(el,active,unitId='',form='',seedKey=''){
 if(!el)return;
 injectStyle();
 if(!active){
  if(!el.dataset.prepIdle115Key&&!el.classList.contains('prep-breathing'))return;
  clearClasses(el);
  delete el.dataset.prepIdle115Key;
  return;
 }
 const profile=profileFor(unitId,form);
 const key=`${profile.anim}|${unitId}|${form}|${seedKey}`;
 if(el.dataset.prepIdle115Key!==key||!el.classList.contains('prep-breathing')||!el.classList.contains(profile.anim)){
  clearClasses(el);
  el.classList.add('prep-breathing',profile.anim);
  setVars(el,profile,hash(seedKey||`${unitId}|${form}|${el.className}`));
  el.dataset.prepIdle115Key=key;
 }
}
