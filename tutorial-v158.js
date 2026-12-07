import {readLoadout,unlockedIds,access,allAccess} from './loadout-v158.js';
import {ownedFor,gradesFor} from './card-profile-v152.js';
import {NEW_ACCOUNT_FROM} from './tutorial-config-v158.mjs';
export const isNewAccount=p=>!p?.isAdmin&&Number(p?.createdAt)>=NEW_ACCOUNT_FROM;
const root=()=>document.documentElement, $=s=>document.querySelector(s), visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
const all=s=>[...document.querySelectorAll(s)].filter(visible);
const mobile=()=>matchMedia('(pointer:coarse)').matches||innerWidth<780||['mobile','phone'].includes(root().dataset.device);
const nav=p=>`#lobbyNav [data-page="${p}"]`;
const storage=uid=>'sa-tutorial-v158:'+uid;
export function createTutorial(){
 let uid=null,step='',timer=0,warningUntil=0,lastScroll='',lastLayout='',gradeChosen=false,packFinished=false,dragAllowed=false,guide,ring,copy,heading,next,number;
 const definitions={
 welcome:{title:'Hello, new summoner!',text:'You must be new here! I’m your guide. Let me walk you through Belde. You start with 100 golden Belde and no units. We’ll build your very first team together.',target:'.belde133',next:'Let’s go',to:'shop'},
 shop:{title:'Your first cards',text:'The Shop sells packs. Each pack contains one unit card with a grade. Tap Shop to spend your starting Belde.',target:nav('shop'),action:true,to:'buy'},
 buy:{title:'Buy ten packs',text:'A regular pack costs 10 Belde. You have enough for ten! Tap Buy 10 (or Open 10 if you already bought them). Double Packs cost 30 each and have a 5% double-grade chance instead of 1%.',target:'#buyPack10133,#retryWallet146,#shopPage [data-pack-kind="regular"][data-pack-count="10"]',action:true},
 tear:{title:'Tear the wrapper',text:'Drag your finger or cursor across the top seam to rip the pack. You can also use Open without gesture.',target:'.pack-dialog144[open] .wrapper144,.pack-dialog144[open] .pack-actions144',action:true},
 pull:{title:'Pull out your cards',text:'Drag upward on the pack to pull the cards out, or press Pull cards out.',target:'.pack-dialog144[open] .wrapper144,.pack-dialog144[open] .pack-actions144',action:true},
 cards:{title:'Meet your units',text:'Swipe left or press Next card to see all ten cards. Duplicate cards give you more grade options, not extra team slots. Hover over abilities on desktop or hold them on mobile to read what they do. Finish on the last card.',target:'.pack-dialog144[open] .tc144,.pack-dialog144[open] .pack-actions144',action:true},
 layout:{title:'Build a team',text:'Now open Layout. You can equip up to five different units. Locked units are unavailable until you own their cards.',target:nav('layout'),action:true,to:'equip'},
 equip:{title:'Equip your collection',text:()=>`Drag each unlocked character into the Equipped row${mobile()?' (or tap it to equip)':''}. Fill as many of the five slots as you can. To swap later, drag another character onto an occupied slot.`,target:'#collectionGrid107 .layout-card107:not(.locked),#equippedGrid107',action:true},
 grade:{title:'Choose your grade',text:'Tap the little grade badge at the top-right of an equipped character. Grades affect HP, attack and ability damage. You can manually choose any grade you own; newly opened cards do not replace your selection.',target:'#equippedGrid107 [data-grade-unit]',action:true},
 choose:{title:'Equip a grade',text:'This list is sorted by the actual stat multiplier, strongest first. × tells you how many copies you own. A double grade combines two bonuses. Choose one of your owned grades.',target:'.grade-dialog151[open] .grade-list151,.grade-dialog151[open] .grade-dialog158-retry',action:true},
 presets:{title:'Five team presets',text:'Save different teams in slots 1–5. A team’s selected grades apply when the next battle starts. Tap a unit outside this tutorial to inspect its abilities.',target:'#layoutPresets145',next:'Continue',to:'lobby'},
 lobby:{title:'Ready to battle?',text:'The Lobby shows your equipped team and best wave. Solo is for practice; Co-op lets two players defend together with separate boards and shared enemies.',target:nav('battle'),action:true,to:'solo'},
 solo:{title:'Start your first solo battle',text:'Tap Solo. We’ll walk through the arena before the enemies start moving.',target:'#soloMode',action:true,to:'speed'},
 speed:{title:'Battle speed',text:'Tap 1× to switch to 2× speed. It makes combat and deployment faster. Tap it again whenever you want normal speed.',target:'#battleSpeed',action:true,to:'crystals'},
 crystals:{title:'Blue summoning crystals',text:'This is your in-battle crystal balance. Spend blue crystals to summon units or upgrade them. Defeated enemies drop crystals, and bosses drop larger amounts. These are separate from golden Belde used in the Shop.',target:'#sbCrystals',next:'Continue',to:'summon'},
 summon:{title:'Summon your first unit',text:'Press the summon button. The first summon is free; later summons cost one blue crystal. You only roll from your equipped team.',target:'#sbRoll',action:true},
 board:{title:'Your summoning board',text:'Drag units to reposition them. Merge two identical units of the same rank to make a stronger one. Some special units have their own merge rules. Hold a unit to inspect it; select a piece to sell it.',target:'#sbGrid',next:'Continue',to:'upgrade'},
 upgrade:{title:'Upgrade your units',text:'The upgrade row uses crystals to improve that unit type during this run. Your card grade and merge rank are separate bonuses. A higher grade is equipped from Layout before the next battle.',target:'#sbUpgrades',next:'Continue',to:'timer'},
 timer:{title:'Deployment every 15 seconds',text:'Your board units deploy when combat starts and again every 15 combat seconds. Later groups enter from the back. Some special units deploy only once per wave. The timer shows when the next group arrives.',target:'#sbTimer',next:'Continue',to:'field'},
 field:{title:'The arena',text:'Enemies enter from the top. Your units fight automatically. Protect the crystal at the bottom: if its HP reaches zero, the run ends. Every wave gets harder; bosses arrive every five waves.',target:'#field',next:'Continue',to:'enemies'},
 enemies:{title:'Inspect enemies',text:()=>mobile()?'On mobile, open the Enemies panel using the Enemies button. Tap an enemy to locate it, or hold it to inspect its stats and abilities.':'On desktop, the enemy list is beside the battlefield. Tap an enemy portrait to locate it, or hold it to inspect its stats and abilities.',target:()=>visible($('#enemyRoster76'))?'#enemyRoster76,#enemyRosterToggle103':'#enemyRosterToggle103',action:true,next:'Continue',to:'rewards'},
 rewards:{title:'Golden Belde rewards',text:'The wave header shows earned Belde and the amount you get for clearing the current wave. Rewards from cleared waves are retained. The blue crystals used for summons are not permanent currency.',target:'#rewardHUD152',next:'Continue',to:'exit'},
 exit:{title:'Save or forfeit',text:'Save & exit preserves your solo run in this browser so you can resume later. Forfeit ends the run and keeps only rewards from waves already cleared. Co-op cannot be saved. Turn off effects if you experience lag.',target:'#saveSolo156,#leaveMatch,#effectsToggle128',next:'Continue',to:'ready'},
 ready:{title:'You’re ready!',text:'Press Skip to finish preparation and start the fight. This finishes the tutorial and starts combat. Good luck, summoner!',target:'#skipPrep',action:true,to:'done'}
 };
 const order=Object.keys(definitions);
 function read(){try{return JSON.parse(localStorage.getItem(storage(uid))||'null');}catch{return null;}}
 function save(value){try{localStorage.setItem(storage(uid),JSON.stringify(value));}catch{}}
 function state(s){if(!uid)return;if(s==='done'){save({done:true});stop();return;}step=s;warningUntil=0;lastScroll='';lastLayout='';root().dataset.tutorial158=s;root().dataset.tutorialHold158=String(['solo','speed','crystals','summon','board','upgrade','timer','field','enemies','rewards','exit','ready'].includes(s));save({step:s});update(true);}
 function stop(){clearInterval(timer);timer=0;uid=null;step='';dragAllowed=false;delete root().dataset.tutorial158;delete root().dataset.tutorialHold158;guide?.remove();ring?.remove();}
 function make(){guide=document.createElement('section');guide.className='tutorial158-guide';guide.setAttribute('role','region');guide.setAttribute('aria-label','Summoner tutorial');const img=new Image();img.src='assets/ui/v158/guide.webp';img.alt='Your tutorial guide';img.className='tutorial158-face';heading=document.createElement('h2');copy=document.createElement('p');copy.setAttribute('aria-live','polite');number=document.createElement('small');next=document.createElement('button');next.type='button';next.className='tutorial158-next';next.onclick=()=>{if(!uid)return;const d=definitions[step];if(d?.next){if(step==='enemies'&&visible($('#enemyRosterToggle103'))&&$('#enemyRosterToggle103').getAttribute('aria-pressed')==='true')$('#enemyRosterToggle103').click();state(d.to);}};guide.append(img,number,heading,copy,next);ring=document.createElement('div');ring.className='tutorial158-overlay';ring.setAttribute('aria-hidden','true');}
 function selector(){const d=definitions[step];return typeof d?.target==='function'?d.target():d?.target||'';}
 function targets(){return all(selector());}
 function check(){if(!uid)return;const dialog=$('.pack-dialog144[open]'),g=$('.grade-dialog151[open]');if(['buy','tear','pull','cards'].includes(step)){
  if(dialog){const s=dialog.dataset.tutorialPackStage;if(s==='sealed'||s==='loading'){if(step!=='tear')state('tear');}else if(s==='torn'||s==='pulling'){if(step!=='pull')state('pull');}else if(s==='cards'&&step!=='cards')state('cards');}
  else if(packFinished){state('layout');}else if(step!=='buy')state('buy');
 }
 if(step==='equip'){const owned=unlockedIds(access(),allAccess(),gradesFor());const ids=readLoadout();if(owned.length&&ids.length>=Math.min(5,owned.length)&&ids.some(id=>id!=='promise1'))state('grade');}
 if(step==='grade'&&g)state('choose');if(step==='choose'&&gradeChosen&&!g)state('presets');
 if(step==='summon'&&$('#sbGrid .sb-slot .sb-rank'))state('board');
 }
 function update(force=false){if(!uid||!step)return;const d=definitions[step];if(!d)return;const modal=$('dialog[open].pack-dialog144')||$('dialog[open].grade-dialog151');const parent=modal||document.body;if(guide.parentNode!==parent){parent.append(ring,guide);}const ts=targets();const title=d.title;const txt=Date.now()<warningUntil?'Hey! Focus on the tutorial!':typeof d.text==='function'?d.text():d.text;heading.textContent=title;if(copy.textContent!==txt)copy.textContent=txt;number.textContent='SUMMONER GUIDE · '+(order.indexOf(step)+1)+' / '+order.length;next.hidden=!d.next;next.textContent=d.next||'';
  const first=ts[0];if(first&&lastScroll!==step){lastScroll=step;const r=first.getBoundingClientRect();if(r.top<8||r.bottom>innerHeight-8)first.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});}
  const boxes=ts.map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.bottom>0&&r.top<innerHeight);const signature=boxes.map(r=>[r.left,r.top,r.width,r.height].map(Math.round).join(':')).join('|');if(signature!==lastLayout||force){lastLayout=signature;ring.replaceChildren(...boxes.map(r=>{const b=document.createElement('i');b.style.cssText=`left:${Math.max(2,r.left-4)}px;top:${Math.max(2,r.top-4)}px;width:${Math.min(innerWidth-4,r.width+8)}px;height:${Math.min(innerHeight-4,r.height+8)}px`;return b;}));}
  const r=boxes.length?{left:Math.min(...boxes.map(x=>x.left)),right:Math.max(...boxes.map(x=>x.right)),top:Math.min(...boxes.map(x=>x.top)),bottom:Math.max(...boxes.map(x=>x.bottom))}:null;
  const w=Math.min(365,innerWidth-24),h=guide.offsetHeight||145;const maxX=Math.max(12,innerWidth-w-12),maxY=Math.max(12,innerHeight-h-12);let x=maxX,y=maxY;
  if(r){const candidates=[[r.right+18,Math.max(64,r.top)],[r.left-w-18,Math.max(64,r.top)],[Math.min(maxX,Math.max(12,r.left)),r.bottom+60],[Math.min(maxX,Math.max(12,r.left)),r.top-h-14]];const valid=candidates.find(([a,b])=>a>=12&&a<=maxX&&b>=64&&b<=maxY);if(valid)[x,y]=valid;else {x=Math.max(12,Math.min(maxX,r.left));y=r.top>innerHeight-r.bottom?64:maxY;}}
  guide.style.left=x+'px';guide.style.top=y+'px';
 }
 function warn(){warningUntil=Date.now()+1500;update();}
 function permitted(e){if(!uid)return true;const target=e.target;if(guide?.contains(target))return true;return definitions[step]?.action&&targets().some(t=>t===target||t.contains(target));}
 // Capture before the game and grade dialog handlers. Pointer moves/up remain available for drag gestures.
 window.addEventListener('pointerdown',e=>{if(!uid)return;dragAllowed=permitted(e);if(!dragAllowed){e.preventDefault();e.stopImmediatePropagation();warn();}},true);
 window.addEventListener('pointerup',e=>{if(!uid)return;if(!dragAllowed&&!permitted(e)){e.preventDefault();e.stopImmediatePropagation();}dragAllowed=false;},true);
 window.addEventListener('click',e=>{if(!uid)return;if(!permitted(e)){e.preventDefault();e.stopImmediatePropagation();warn();return;}const d=definitions[step];if(guide?.contains(e.target))return;if(d?.action&&d.to&&!d.next){const old=step; if(old==='ready'){delete root().dataset.tutorialHold158;}setTimeout(()=>{if(uid&&step===old)state(d.to);},0);}},true);
 window.addEventListener('keydown',e=>{if(!uid)return;if(e.key==='Escape'||(['Enter',' '].includes(e.key)&&!permitted(e))){e.preventDefault();e.stopImmediatePropagation();warn();}},true);
 document.addEventListener('tutorial-pack-finished',e=>{if(e.detail.uid===uid&&['buy','tear','pull','cards'].includes(step)){packFinished=true;state('layout');}});
 document.addEventListener('tutorial-grade-selected',e=>{if(e.detail.uid===uid&&step==='choose'){gradeChosen=true;state('presets');}});
 function start(p){stop();if(!isNewAccount(p))return;uid=p.uid;if(read()?.done){uid=null;return;}gradeChosen=false;packFinished=false;make();state('welcome');
  // Recovery is based on synced card inventory and wallet counts, not on a second purchase.
  timer=setInterval(()=>{if(!uid)return;if(step==='buy'&&!$('.pack-dialog144[open]')&&ownedFor(uid).size){state('layout');}check();update();},160);
 }
 return {start,stop};
}
