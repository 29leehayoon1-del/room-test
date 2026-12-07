const root='assets/units/v84/';
const skill=(name,key,text)=>({name,icon:root+key+'.webp',text});
const S=skill;

export const ENEMY_IDS=Object.freeze(['goblin','guard','warrior','greed','summoner','dragon','stormboss','roarboss','shadowdemon','blooddemon']);
export const RECRUIT_IDS=Object.freeze(ENEMY_IDS.filter(id=>id!=='guard').map(id=>'recruit-'+id));
export const ICON_IDENTITIES=Object.freeze([...['knight','sniper','spear','looter','sheepherder','promise1','promise2','promise3','waterqueen','leopard','tiger','waterdragon',...ENEMY_IDS,...RECRUIT_IDS].map(id=>({id,form:'assassin'})),...['assassin','ranged','heal'].map(form=>({id:'tempest',form}))]);
export function portraitFor(id,form){
 id=String(id);
 if(id==='tempest'||id==='rimuru')return 'assets/units/v164/'+(['assassin','ranged','heal'].includes(form)?form:'triplets')+'-portrait.webp';
 if(id==='waterqueen')return 'assets/units/v164/tideweaver-portrait.webp';
 if(id==='riftfiend')return 'assets/units/v154/rift/portrait.webp';
 if(id==='looter')return 'assets/units/v123/looter/portrait.webp';
 if(id==='spear')return 'assets/units/v120/spear/portrait.webp';
 if(id==='rimuru')id='tempest';
 if(id==='recruit-guard')id='recruit-goblin';
 const sharedRecruitPortraits={
  goblin:'goblin','recruit-goblin':'goblin',
  warrior:'warrior','recruit-warrior':'warrior',
  greed:'greed','recruit-greed':'greed',
  summoner:'summoner','recruit-summoner':'summoner',
  dragon:'dragon','recruit-dragon':'dragon',
  stormboss:'stormboss','recruit-stormboss':'stormboss',
  roarboss:'roarboss','recruit-roarboss':'roarboss',
  shadowdemon:'shadowdemon','recruit-shadowdemon':'shadowdemon',
  blooddemon:'blooddemon','recruit-blooddemon':'blooddemon',
  'recruit-roarboss':'recruit-roarboss',
  sheepherder:'sheepherder'
 };
 const base=id==='tempest'?'rimuru-'+(['assassin','ranged','heal'].includes(form)?form:'assassin'):(sharedRecruitPortraits[id]||id);
 if(base==='recruit-roarboss')return root+'recruit-roarboss-portrait.webp';
 if(base==='sheepherder')return 'assets/units/v90/sheep-portrait.webp';
 if(base==='knight'||base==='sniper')return 'assets/units/v109/'+base+'-portrait.webp';
 if(base==='promise2')return 'assets/units/v107/promise2-portrait.webp';
 if(base==='promise3')return 'assets/units/v110/absorber-portrait.webp';
 return root+base+'-portrait.webp';
}

export const SKILLS=Object.freeze({
 riftfiend:[
 {name:'Blood Explode',icon:'assets/units/v154/rift/explode.webp',text:'Claws the closest ground enemy. Hits a 2×2 area for 100% attack damage.'},
 {name:'Demonic Portal',icon:'assets/units/v154/rift/portal.webp',text:'Every fifth successful basic attack opens a permanent portal and summons one Shadow Binder. Up to five portals. All binders share a single health pool with the boss; 30% damage reduction does not stack.'},
 {name:'Blood Frenzy',icon:'assets/units/v154/rift/frenzy.webp',text:'Every damaging hit received gives +1% attack speed, up to +100%.'},
 {name:'Ground Ruin',icon:'assets/units/v154/rift/ruin.webp',text:'Every tenth successful basic attack, smashes a centered 4×4 area for 100% attack damage and knocks survivors back two tiles.'},
 {name:'Blood Scythe Guards',icon:'assets/units/v154/rift/guards.webp',text:'Once below 30% HP, summons three Crimson Scythe guards to defend the boss.'}],
 looter:[{name:'Backpack Search',icon:'assets/units/v125/looter/search.webp',text:'Stationary; begins searching 2 seconds after deploying. Each search takes 3–15 seconds. One Looter per player, one life per wave.'},{name:'Electric Glass',icon:'assets/units/v125/looter/bottle.webp',text:'70%: throws a bottle at the closest enemy and chains to two other enemies nearest the first. 30 damage per target at rank 1; can hit air.'},{name:'Lucky Charm',icon:'assets/units/v125/looter/charm.webp',text:'20%: linked living ally, or random living ally if none, gains +20% damage and +50% attack speed for 3.5s. Each full merge adds 2.5 and 5 percentage points.'},{name:'Lucky Find',icon:'assets/units/v125/looter/upgrade.webp',text:'10%: bottle then charm, and +0.5 merge progress. Two lucky finds complete one merge. No duplicate board pieces or manual merges.'}],
 spear:[{name:'Will to Fight',icon:'assets/units/v120/spear/will.webp',text:'Each consecutive damaging hit on the same enemy adds 10% of base damage to the next attack. Switching targets resets the chain.'},{name:'Ready for Combat',icon:'assets/units/v120/spear/ready.webp',text:'At the start of each wave, launch a special 3× damage throw at the enemy with lowest current HP, ignoring range. Can hit flying enemies. Initial deployment only.'}],
 knight:[S('Resolve','knight-resolve','As health falls, gains up to 30% more damage and 25% movement speed.'),S('Sword Slash','knight-slash','Basic melee sword attack.')],
 sniper:[S('Marksman','sniper-marksman','Stationary ranged unit. Can hit flying enemies. Each copy deploys once per wave.'),S('Hyper Shot','sniper-hyper','Every third shot curves into a second enemy for full damage.')],
 sheepherder:[{name:'Bodyguard Wool',icon:'assets/units/v90/sheep-passive.webp',text:'At battle start she puffs into a little sheep. Drag onto an ally and hold for one second to assign. Up to eight sheep can guard the same ally. When one sheep dies, all other allied sheep heal 25% of their maximum HP.'},{name:'Intercept',icon:'assets/units/v90/sheep-active.webp',text:'Assigned sheep move 50% faster than their guarded ally, split up to intercept nearby enemies within three tiles of the guarded ally, and do their best to cover even highly mobile targets.'}],
 promise1:[S('Lucky Survivor','promise1-survive','Survive the wave to earn one crystal.'),S('Recruitment','promise1-recruit','After surviving, recruits one random enemy from the cleared wave. Recruits on the board deploy every 15 combat seconds, even if earlier copies survive. No damaging basic attack.')],
 promise2:[S('Resilience','promise2-shield','Gains 3 HP per combined Shield Master board rank. At +3 or higher, death grants each ally a shield worth 10% of his maximum HP.'),S('Pistol Shot','promise2-pistol','Short-range gun attack that can hit air.')],
 promise3:[S('Shared Strength','promise3-inherit','Inherits 6% of fallen non-Absorber allies’ maximum HP and damage, divided among living Absorber units.'),S('Sword Strike','promise3-slash','Heavy melee sword attack.')],
 goblin:[S('Ground movement','goblin-run','Basic ground enemy; no additional passive modifier.'),S('Club Swing','goblin-club','Single-target melee club attack.')],
 guard:[S('Bodyguard','guard-bodyguard','Defends its spawn position and pursues ground targets within three tiles, returning when none remain.'),S('Guard Bash','guard-club','Single-target melee club attack with a heavier guard swing.')],
 warrior:[S('Bloodlust','warrior-bloodlust','Every second alive, damage to units increases by 1% multiplicatively.'),S('Heavy Swing','warrior-swing','Heavy melee weapon attack.')],
 greed:[S('Greed','greed-steal','Steals 1 damage when attacking or being hit; stolen damage also increases crystal damage.'),S('Redistribute','greed-share','When defeated, splits the gained bonus damage between living allies.')],
 summoner:[S('Dragon Bond','keeper-bond','Remains behind the frontline and supports the dragon.'),S('Life Channel','keeper-heal','Restores 10 HP (11.25 in co-op) to the living dragon every 1.5 seconds.')],
 dragon:[S('Flying','dragon-flight','Only air-capable units can target the enemy dragon.'),S('Inferno','dragon-inferno','Claws hit a 2×2 area for wave-scaled damage. After three claws, charges for 3 seconds and breathes fire across 4×2 tiles for heavy wave-scaled damage.')],
 stormboss:[S('Damage Gather','warlord-gather','Every 25 seconds enters an immortal cocoon for 10 seconds, then gains 10% max HP and 5% damage per dead ally, compounding.'),S('Storm Dash','warlord-dash','After every kill, dashes to the nearest unit for 50% damage.')],
 roarboss:[S('Undying Rage','ravager-rage','At or below half HP, becomes immortal for 3 seconds once and permanently doubles attack speed. Lifesteal is 35%.'),S('Heavenly Roar','ravager-roar','Every sixth punch, roars across 5×5 tiles for 20 pulses of wave-scaled damage each.')],
 shadowdemon:[S('Shadow Chain','binder-chain','Links with one ally, sharing a combined HP pool. Both take 30% less damage and die when the pool is depleted.'),S('Horror Spear','binder-spear','Attacks from up to six tiles away every 7 seconds, summoning a spear over 2×2 tiles for normal attack damage. Horror increases damage received by 10% for 5s. 10% lifesteal.')],
 blooddemon:[S('Blood Feast','crimson-gems','3% lifesteal. Every third damaging basic attack primes the next basic to restore 30% of damage dealt. Any three unit deaths fill the gems.'),S('Blood Scythe','crimson-scythe','Basic attacks sweep 3×2 tiles. At 3 gems, charges 2s then hits 3×3 for heavy wave-scaled damage; bleed wave-scaled damage/s and scorch wave-scaled damage/s for 5s, non-stacking.')],
 waterqueen:[S('Hit Shield','tide-shield','Spawns with hit shields, each nullifying one full damage instance.'),S('Tidal Wheel','tide-wheel','Summons water spirits and knocks enemies back 1.5 tiles. First wheel after 5s, then every 22s.')],
 leopard:[S('Hydro Claw','leopard-slow','Every third claw slows movement and attack speed by 10% for 5 seconds.'),S('Claw Combo','leopard-claw','Fast melee claw strikes.')],
 tiger:[S('Blood Pool','tiger-pool','Fourth bite creates a permanent damaging 5×5 pool.'),S('Crimson Bite','tiger-bite','Bites inflict bleed equal to 0.6% max HP per second for 4s; fourth bite doubles damage.')],
 waterdragon:[S('Chill','waterdragon-chill','Geyser chills targets for 3 seconds; third attack freezes them for 5 seconds.'),S('Glacial Geyser','waterdragon-geyser','Geyser strikes a 4×2 area.')],
 tempest:[S('Adaptive Core','rimuru-assassin-passive','Changes combat role according to the chosen form.'),S('Shadowstep','rimuru-shadowstep','Periodically teleports to the lowest-HP ground enemy, deals double damage, and is untargetable for 0.5 seconds.')]
});
export function abilityInfo(id,form='assassin'){
 const recruited=String(id).startsWith('recruit-'),key=id==='recruit-guard'?'goblin':String(id).replace(/^recruit-/,'');let cards=SKILLS[key];if(!cards)return [];
 if(key==='tempest'){
  const byForm={
   assassin:[S('Adaptive Core','rimuru-assassin-passive','Assassin form specializes in mobility and finishing low-HP targets.'),S('Shadowstep','rimuru-shadowstep','Periodically teleports to the lowest-HP ground enemy, deals double damage, and is untargetable for 0.5 seconds.')],
   ranged:[S('Storm Conversion','rimuru-ranged-passive','Ranged form converts into an air-capable lightning caster.'),S('Electrocution','rimuru-lightning','Lightning direct hit plus 3×3 splash damage; can hit flying enemies.')],
   heal:[S('Water Aura','rimuru-heal-passive','Stationary prayer gives all living allies +10% damage while Support is alive.'),S('Golden Prayer','rimuru-heal','Heals 1% of each living ally’s max HP every second. Support also grants +10% ally damage while alive. Every wave after placement adds 0.1 percentage points of healing and 1 percentage point of damage.')]
  };
  cards=byForm[form]||byForm.assassin;
 }
 if(recruited){cards=cards.map((c,i)=>({...c,icon:root+'recruit-'+key+'-'+(i?'active':'passive')+'.webp'}));if(key==='summoner')cards[1].text='Heals the paired dragon for 10 HP every 1.5s; if it dies, heals the living ally with the highest maximum HP, excluding itself.';if(key==='dragon'){cards[0].text='Recruited dragon can be hit by ground units.';cards[1].text='Claws hit a 2×2 area. Three claws trigger a 3-second charge and 4×2 fire breath; damage uses recruited scaling.';}if(key==='roarboss')cards[1].text='Every sixth punch unleashes 20 roar pulses across 5×5 tiles; uses recruited damage scaling.';if(key==='shadowdemon'){cards[0].text='Links with a chosen ally, sharing a combined HP state. Drag this unit onto a chosen ally and hold for one second to bind.';cards[1].text='Drag onto an ally and hold for one second to choose the bind target. Every 7 seconds calls a 2×2 spear from up to six tiles away for normal attack damage; Horror increases incoming damage by 10% for 5s. 10% lifesteal.';}if(key==='blooddemon')cards[1].text='Basic attacks sweep 3×2 tiles. Three gems trigger a two-second charge and 3×3 Blood Scythe with bleed and scorch; uses recruited damage scaling.';}
 return cards;
}
export function renderAbilityCards(container,id,form='assassin',opts={}){
 const cards=abilityInfo(id,form);const sig=id+':'+form+':'+(opts.activeActionLabel||'');if(container.dataset.skills81===sig)return;container.dataset.skills81=sig;container.replaceChildren();
 for(const [i,c] of cards.entries()){const section=document.createElement('section');section.className='skill-card80 '+(i?'active':'passive');if(i&&opts.activeAction){section.classList.add('clickable');section.tabIndex=0;section.setAttribute('role','button');section.setAttribute('aria-label',opts.activeActionLabel||c.name);}
  const img=document.createElement('img');img.src=c.icon;img.alt=c.name;img.draggable=false;const body=document.createElement('div');const label=document.createElement('small');label.textContent=i?'ACTIVE / ATTACK':'PASSIVE';const name=document.createElement('strong');name.textContent=c.name;const desc=document.createElement('p');desc.textContent=c.text;body.append(label,name,desc);if(i&&opts.activeActionLabel){const hint=document.createElement('em');hint.className='skill-hint81';hint.textContent=opts.activeActionLabel;body.append(hint);}section.append(img,body);if(i&&opts.activeAction){const run=e=>{e.preventDefault();e.stopPropagation();opts.activeAction();};section.addEventListener('click',run);section.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){run(e);}});}container.append(section);}
}
export function renderUnitPanel(panel,{id,name,portrait,hp,damage,spa,level,form='assassin',owner,extra,activeAction,activeActionLabel}={}){
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const head=el('div','inspect-head80');const im=el('img');im.src=portraitFor(id,form);im.alt='';const title=el('div');const heading=el('h2','',name);if(id==='promise1'&&owner!=='Teammate'){const serial=el('span','serial-detail106');serial.textContent=' (Serial '+(document.documentElement.dataset.promiseSerial||'—/10')+')';heading.append(serial);}title.append(heading,el('small','',owner||'Unit'));head.append(im,title);
 const stats=el('div','inspect-stats80');const fmt=v=>typeof v==='number'?String(Number(v.toFixed(3))):String(v??'—');for(const [k,v] of [['HP',hp],['DMG',damage],['SPA',spa==null?'—':fmt(spa)+'s'],...(level==null?[]:[['LEVEL',level]])]){const item=el('div');item.append(el('small','',k),el('strong','',fmt(v)));stats.append(item);}
 const grid=el('div','skill-grid80');renderAbilityCards(grid,id,form,{activeAction,activeActionLabel});panel.replaceChildren(head,stats,grid);if(extra)panel.append(el('p','inspect-extra80',extra));
}

export function iconAudit(){return ICON_IDENTITIES.flatMap(({id,form})=>[{id,form,role:"portrait",src:portraitFor(id,form)},...abilityInfo(id,form).map((c,i)=>({id,form,role:i?"active":"passive",src:c.icon}))]);}
