import {readLoadout,validDeck} from './loadout-v158.js';
import {gradesFor} from './card-profile-v152.js';
import {factor,validGrades,NAMES} from './grade-v152.mjs';
import {QUEST_REWARD} from './quest-rules-v173.mjs?v=178';
import {NEW_ACCOUNT_FROM} from './tutorial-config-v158.mjs';
export const isNewAccount=p=>!p?.isAdmin&&Number(p?.createdAt)>=NEW_ACCOUNT_FROM;
const $=s=>document.querySelector(s),root=()=>document.documentElement,visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&!e.disabled,nav=p=>`#lobbyNav [data-page="${p}"]`;
export function createTutorial({finish=async()=>{},status=async()=>null}={}){
 let uid=null,epoch=0,step='',timer=0,guide,ring,head,copy,num,bar,next,targetCard=null,last='',internal=false,finishing=false,rewardError='',drag=false,opened=[],scrollStep='';
 const key=()=>`sa-tutorial-v172:${uid}`;
 function read(){try{return JSON.parse(localStorage.getItem(key())||'null');}catch{return null;}}
 function save(){if(uid)try{localStorage.setItem(key(),JSON.stringify({step,targetCard,opened}));}catch{}}
 const gradeTarget=()=>targetCard?`#layoutPage [data-grade-unit="${targetCard.unit}"]`:'';
 const choiceTarget=()=>targetCard?`.grade-dialog151[open] .grade-option151[data-grade-key="${targetCard.grades.join('|')}"]`:'';
 const steps={
 welcome:[1,'Welcome, summoner!','Your F− starter team is ready. Let’s open packs and equip a real card grade.','', 'Let’s go','shop'],
 shop:[1,'Open the Shop','Tap Shop to get your first packs.',()=>nav('shop')],
 buy:[1,'Buy and open cards','Buy 10 regular packs with your starting Belde, or open packs you already own.',' #buyPack10133,#buyPack1133,#retryWallet146,#shopPage [data-pack-kind="regular"][data-pack-count="10"],#shopPage [data-pack-kind="regular"][data-pack-count="1"]'],
 rip:[1,'Open the pack',()=>$('.pack-dialog144[open]')?.dataset.tutorialPackStage==='back'?'Swipe down the gold seam to tear the foil.':'Tap or swipe the pack to flip it over.','.pack-dialog144[open] .wrapper144'],
 pull:[1,'Pull out the cards',()=>$('.pack-dialog144[open]')?.dataset.tutorialPackStage==='sorting'?'Your cards are being sorted.':'Swipe upward to pull the cards out.','.pack-dialog144[open] .wrapper144'],
 cards:[1,'Meet your cards','Reveal each card from weakest to strongest. Review the results, then press Finish.','.pack-dialog144[open] [data-guide-next172]'],
 layout:[2,'Open Layout','Now let’s equip a grade from the cards you own.',()=>nav('layout')],
 grade:[2,'Choose a real card',()=>`Tap the grade badge on ${NAMES[targetCard?.unit]||'the highlighted unit'}. This card has a real ${targetCard?.grades?.join(' / ')||''} grade.`,gradeTarget],
 choose:[2,'Equip the grade',()=>`Select the highlighted ${targetCard?.grades?.join(' / ')||''} grade.`,choiceTarget],
 deck:[2,'Your loadout','Equip up to five different units. Every deck needs two Common units and one Epic unit. Grades improve unit stats.','#equippedGrid107','Continue','lobby'],
 lobby:[3,'Return to the lobby','Tap Battle to return to your team.',()=>nav('battle')],
 ready:[3,'Ready to start?','Press Start! to enter your first Solo battle.','#soloMode','Start!'],
 belde:[4,'Golden Belde','Golden Belde buys packs in the Shop and comes from quests and wave rewards.','#beldeBalance133,#rewardHUD152','Next','crystals'],
 crystals:[4,'Blue crystals','Blue crystals are used only during a run: summon and upgrade units. Defeated enemies drop more.','#sbCrystals','Next','summon'],
 summon:[4,'Summon your first unit','Tap Summon to place your first character on the board.','#sbRoll'],
 mergeSummon:[5,'Find a matching pair','Keep summoning until you have two characters with the same name and rank. The guide will highlight your board when a pair is ready.','#sbRoll'],
 merge:[5,'Merge matching characters','Drag one character onto another with the same name and rank. They combine into one stronger character with a higher rank.','#sbGrid'],
 sellSelect:[5,'Choose a character to sell','Tap a regular character on your board. Special characters cannot be sold; choose a normal unit and the Sell button will light up.','#sbGrid'],
 sellConfirm:[5,'Sell a character','Press the highlighted Sell button to remove the selected character and receive blue crystals.','#sbSell111'],
 upgrade:[5,'Upgrade a character',()=>document.querySelector('#sbUpgrades .sb-upgrade:not(:disabled)')?'Tap the highlighted upgrade to raise that unit’s level. Upgrades cost blue crystals.':'No upgrade is available right now, so we’ll continue to the next lesson.',()=>document.querySelector('#sbUpgrades .sb-upgrade:not(:disabled)')?'#sbUpgrades .sb-upgrade:not(:disabled)':''],
 inspectEnemy:[5,'Inspect an enemy ability',()=>document.querySelector('#enemyAlive76 .enemy-roster-icon76')?'Press and hold an enemy portrait for one second to reveal its ability and combat details.':'Wait for an enemy to appear. Its portrait will be highlighted here; then press and hold it for one second.','#enemyAlive76 .enemy-roster-icon76'],
 finish:[5,'Defend the crystal','Your units fight automatically. Complete this guide to receive '+QUEST_REWARD+' Belde.','#field','Finish tutorial'],
 };
 function sel(){const v=steps[step]?.[3];return (typeof v==='function'?v():v)||'';}
 function targets(){const s=sel();return s?[...document.querySelectorAll(s)].filter(visible).slice(0,1):[];}
 function state(s){if(!uid||!steps[s])return;step=s;last='';scrollStep='';root().dataset.tutorial158=s;if(['ready','belde','crystals','summon','mergeSummon','merge','sellSelect','sellConfirm','upgrade','inspectEnemy','finish'].includes(s))root().dataset.tutorialHold158='true';else delete root().dataset.tutorialHold158;save();update();}
 function stop(){epoch++;clearInterval(timer);timer=0;uid=null;step='';targetCard=null;opened=[];finishing=false;rewardError='';drag=false;delete root().dataset.tutorial158;delete root().dataset.tutorialHold158;guide?.remove();ring?.remove();}
 function pick(cards){return cards.filter(c=>c&&validGrades(c.grades)&&NAMES[c.unit]).sort((a,b)=>factor(b.grades)-factor(a.grades))[0]||null;}
 function recoverCard(){return pick(opened)||pick(Object.entries(gradesFor(uid)).map(([unit,grades])=>({unit,grades})));}
 async function complete(){if(finishing||!uid)return;const e=epoch;rewardError='';finishing=true;next.disabled=true;next.textContent='Claiming '+QUEST_REWARD+' Belde…';try{await finish();if(e!==epoch)return;try{localStorage.setItem(key(),JSON.stringify({done:true}));}catch{}stop();}catch(err){if(e===epoch){finishing=false;rewardError='Could not claim yet. Retry when connected.';copy.textContent=rewardError;next.disabled=false;next.textContent='Retry reward';}}}
 function advance(){if(finishing||!uid)return;if(step==='ready'){if(!validDeck(readLoadout())){state('layout');return;}internal=true;try{$('#soloMode')?.click();}finally{internal=false;}return;}if(step==='finish'){complete();return;}const to=steps[step][5];if(to)state(to);}
 function make(){guide=document.createElement('section');guide.className='tutorial158-guide tutorial170 tutorial172';guide.setAttribute('role','region');guide.setAttribute('aria-label','Summoner guide');const face=new Image();face.src='assets/ui/v158/guide.webp';face.alt='Tutorial guide';face.className='tutorial172-face';num=document.createElement('small');num.className='tutorial172-num';const progress=document.createElement('div');progress.className='tutorial170-progress';bar=document.createElement('i');progress.append(bar);head=document.createElement('h2');copy=document.createElement('p');copy.setAttribute('aria-live','polite');next=document.createElement('button');next.type='button';next.className='tutorial158-next';next.onclick=advance;guide.append(face,num,progress,head,copy,next);ring=document.createElement('div');ring.className='tutorial158-overlay';}
 function update(){if(!uid||!step||finishing)return;const d=steps[step],modal=$('dialog[open].pack-dialog144')||$('dialog[open].grade-dialog151'),parent=modal||document.body;if(guide.parentNode!==parent)parent.append(ring,guide);head.textContent=d[1];const txt=rewardError||(typeof d[2]==='function'?d[2]():d[2]);if(copy.textContent!==txt)copy.textContent=txt;num.textContent=`SUMMONER GUIDE · ${d[0]} / 5`;bar.style.width=d[0]*20+'%';next.hidden=!d[4];next.disabled=false;next.textContent=rewardError?'Retry reward':d[4]||'';let ts=targets();if(ts.length&&scrollStep!==step){scrollStep=step;const r=ts[0].getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)ts[0].scrollIntoView({block:'center',behavior:'instant'});}const boxes=ts.map(x=>x.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight);const sig=boxes.map(r=>[r.left,r.top,r.width,r.height].map(Math.round).join(':')).join('|');if(sig!==last){last=sig;ring.replaceChildren(...boxes.map(r=>{const i=document.createElement('i');i.style.cssText=`left:${Math.max(0,r.left-3)}px;top:${Math.max(0,r.top-3)}px;width:${r.width+6}px;height:${r.height+6}px`;return i;}));}const w=guide.offsetWidth||300,h=guide.offsetHeight||190,mx=Math.max(12,innerWidth-w-12),my=Math.max(12,innerHeight-h-12);let x=mx,y=my;if(boxes.length){const r={left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),top:Math.min(...boxes.map(b=>b.top)),bottom:Math.max(...boxes.map(b=>b.bottom))};const candidates=[[r.right+14,Math.max(12,r.top)],[r.left-w-14,Math.max(12,r.top)],[Math.max(12,Math.min(mx,r.left)),r.bottom+14],[Math.max(12,Math.min(mx,r.left)),r.top-h-14]];const fit=candidates.find(([a,b])=>a>=12&&a<=mx&&b>=12&&b<=my);if(fit)[x,y]=fit;else y=r.top>innerHeight-r.bottom?12:my;}guide.style.left=x+'px';guide.style.top=y+'px';}
 function check(){if(!uid||finishing)return;const dialog=$('.pack-dialog144[open]'),phase=dialog?.dataset.tutorialPackStage,playing=!!$('.workspace.playing');if(step==='shop'&&visible($('#shopPage')))state('buy');if(['buy','rip','pull','cards'].includes(step)&&dialog){const s=['cards','all','overview'].includes(phase)?'cards':['torn','pulling','sorting'].includes(phase)?'pull':'rip';if(s!==step)state(s);}if(step==='buy'&&!dialog){const packs=Number($('#packCount133')?.textContent);if(packs===0){targetCard=recoverCard();if(targetCard)state('layout');}}if(step==='layout'&&visible($('#layoutPage'))){targetCard=targetCard||recoverCard();if(targetCard)state('grade');}if(step==='grade'&&$('.grade-dialog151[open]'))state('choose');if(step==='choose'&&!$('.grade-dialog151[open]'))state('grade');if(step==='lobby'&&$('.workspace')?.dataset.lobbyPage==='battle')state('ready');if(step==='ready'&&playing)state('belde');if(step==='summon'&&$('#sbGrid .sb-slot .sb-rank')&&!$('#sbRoll')?.classList.contains('rolling'))state('mergeSummon');if(step==='upgrade'&&!document.querySelector('#sbUpgrades .sb-upgrade:not(:disabled)'))state('inspectEnemy');}
 function allowed(e){if(!uid||internal)return true;const t=e.target;if(guide?.contains(t))return true;const ts=targets();if(!ts.length)return true;return ts.some(x=>x===t||x.contains(t));}
 const cancel=e=>{e.preventDefault();e.stopImmediatePropagation();};
 window.addEventListener('pointerdown',e=>{if(!uid)return;drag=allowed(e);if(!drag)cancel(e);},true);
 window.addEventListener('pointerup',e=>{if(!uid)return;if(!drag&&!allowed(e))cancel(e);drag=false;},true);
 for(const type of ['click','dblclick','contextmenu','touchstart'])window.addEventListener(type,e=>{if(uid&&!allowed(e))cancel(e);}, {capture:true,passive:false});
 window.addEventListener('keydown',e=>{if(!uid)return;if(e.key==='Tab'){cancel(e);const controls=[...new Set([...(next&&!next.hidden&&!next.disabled?[next]:[]),...(!steps[step]?.[4]?targets().flatMap(x=>x.matches('button,input,[tabindex]')?[x]:[...x.querySelectorAll('button,input,[tabindex]')]):[])])].filter(visible);if(controls.length){const at=controls.indexOf(document.activeElement),i=at<0?(e.shiftKey?controls.length-1:0):(at+(e.shiftKey?-1:1)+controls.length)%controls.length;controls[i].focus();}return;}if(e.key==='Escape'||(['Enter',' '].includes(e.key)&&!allowed(e)))cancel(e);},true);
 function hasMergePair(board){
  const seen=new Set();
  for(const piece of board?.cells||[]){
   if(!piece||['looter','promise1'].includes(piece.id)||Number(piece.rank)>=10)continue;
   const key=String(piece.id)+':'+String(piece.rank||1);
   if(seen.has(key))return true;
   seen.add(key);
  }
  return false;
 }
 document.addEventListener('tutorial-board-event',e=>{
  if(!uid)return;
  const d=e.detail||{};
  if(step==='mergeSummon'&&d.type==='unit.summon'&&hasMergePair(d.board))state('merge');
  else if(step==='merge'&&d.type==='unit.merge')state('sellSelect');
  else if(step==='sellSelect'&&d.type==='unit.select'&&d.sellable===true)state('sellConfirm');
  else if(step==='sellConfirm'&&d.type==='unit.sell')state('upgrade');
  else if(step==='upgrade'&&d.type==='unit.upgrade')state('inspectEnemy');
 });
 document.addEventListener('tutorial-pack-finished',e=>{if(uid&&e.detail?.uid===uid&&['buy','rip','pull','cards'].includes(step)){opened=e.detail.cards||[];targetCard=pick(opened)||recoverCard();state('layout');}});
 document.addEventListener('tutorial-grade-selected',e=>{if(uid&&step==='choose'&&e.detail?.uid===uid&&e.detail.unit===targetCard?.unit)state('deck');});
 document.addEventListener('battle-enemy-inspected',()=>{if(uid&&step==='inspectEnemy')state('finish');});
 async function start(p){stop();if(!p?.uid)return;const e=epoch;let server;try{server=await status();}catch{}if(e!==epoch)return;uid=p.uid;if(server?.tutorialDone||read()?.done){uid=null;return;}const old=read();opened=old?.opened||[];targetCard=old?.targetCard||null;make();state(targetCard?'layout':'welcome');timer=setInterval(()=>{check();update();},160);}
 return {start,stop};
}
