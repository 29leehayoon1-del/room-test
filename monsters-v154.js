const BASE_MONSTERS=Object.freeze({
 riftfiend:Object.freeze({id:'riftfiend',name:'Crimson Rift Fiend',hp:6000,damage:34,baseDamage:8,attackEvery:1500,walkMs:17500,footprint:3,ability:{name:'Blood Explode / Demonic Portal',description:'Claws the closest ground unit in a 2×2 area. Every fifth successful attack opens one permanent portal, up to five. Every tenth attack triggers Ground Ruin. Damage received builds up to +100% attack speed. Below 30% HP summons three Crimson Scythe guards once.'},frames:{idle:[0,1,2,3,4,5,6,7],walk:[8,9,10,11,12,13,14,15],attack:[16,17,18,19,20,21,22,23,24,25],portal:[26,27,28,29,30,31,32,33,34,35],smash:[36,37,38,39,40,41,42,43,44,45],guards:[46,47,48,49,50,51,52,53],summon:[54,55,56,57,58,59,60,61,62,63]}}),
 dragon:Object.freeze({id:'dragon',name:'Dreadwing Dragon',hp:300,damage:9,fireDamage:33.75,baseDamage:2.25,fireBaseDamage:7.5,attackEvery:2000,walkMs:13500,footprint:3,flying:true,ability:{name:'Inferno',description:'Flying: only air-capable units can target it. Claw hits a 2 × 2 area (4 tiles) for wave-scaled damage per unit. After three claws, charges for 3 seconds and breathes fire over 4 × 2 tiles for heavy wave-scaled damage per unit. Crystal damage scales by wave.'},frames:{idle:[0,1,2,3,2,1],walk:[0,1,2,3,2,1],attack:[4,5,6,7,8],charge:[8,9,10,11],fire:[12,13,14,15]}}),
 summoner:Object.freeze({id:'goblin-summoner',name:'Goblin Dragonkeeper',hp:30,damage:0,baseDamage:0,attackEvery:1000,walkMs:0,footprint:1,stationary:true,ability:{name:'Dragon Bond',description:'Remains in the rear. While alive, restores 10 HP (11.25 in co-op) to the dragon every 1.5 seconds, up to its maximum HP.'},frames:{idle:[0,0,1,0,3],walk:[0],attack:[2,3]}}),
 guard:Object.freeze({id:'goblin',name:'Goblin Guard',hp:70,damage:2,baseDamage:0,attackEvery:1500,walkMs:0,footprint:1,stationary:true,ability:{name:'Bodyguard',description:'Defends its spawn tile. Pursues a ground enemy within 3 tiles of that spawn point, returning to its post when no eligible enemy remains in range.'},frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,8,9,9,10,0]}}),
 goblin:Object.freeze({id:'goblin',name:'Goblin',hp:10,damage:1,baseDamage:1,attackEvery:1500,walkMs:16000,footprint:1,frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,8,9,9,10,0]}}),
 warrior:Object.freeze({id:'goblin-warrior',name:'Goblin Warrior',hp:50,damage:2,baseDamage:1,attackEvery:1500,walkMs:16000*52/(0.85*Math.hypot(54,5*1166/1349)),footprint:2,ability:{name:'Bloodlust',description:'Every second alive, damage to units is multiplied by 1.01. Compounds indefinitely; crystal damage is unaffected by Bloodlust.'},frames:{idle:[0,1,2,3,1,0],walk:[4,5,6,7],attack:[8,9,9,10,10,11,0]}}),
 greed:Object.freeze({id:'greed-v25',name:'Greed Goblin',hp:95,damage:0,baseDamage:0,attackEvery:1600,walkMs:16500,footprint:1,ability:{name:'Greed',description:'Starts at 0 unit damage. Steals 1 damage whenever it attacks or is hit by a friendly unit, and that stolen damage also raises its crystal damage. When it dies, the bonus damage it gained is split between its living allies.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7,0]}}),
 shadowdemon:Object.freeze({id:'shadowdemon',name:'Shadow Binder',hp:480,damage:15.3125,baseDamage:6.5625,attackEvery:3000,walkMs:Math.round(16000*3.25/1.45),footprint:1,ability:{name:'Shadow Chain / Horror Spear',description:'Links to one unlinked ally at the start of combat. Both share one combined HP pool and take 30% less damage; both die when it is depleted. Every third basic attack calls a shadow spear down on a 2 × 2 area, dealing wave-scaled damage and inflicting Horror (+10% incoming damage for 5 seconds). Restores 10% of damage dealt.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7],cast:[4,7,7,7]}}),
 blooddemon:Object.freeze({id:'blooddemon',name:'Crimson Scythe',hp:600,damage:17.5,baseDamage:6.5625,attackEvery:3000,walkMs:Math.round(16000*3.25/6.8),footprint:1,ability:{name:'Blood Scythe / Blood Feast',description:'Basic scythe attacks hit a 3 × 2 area. Gains one stack for each fallen ally; at three stacks, charges for 2 seconds, then casts a 3 × 3 Blood Scythe for heavy wave-scaled damage and applies bleed (wave-scaled damage/s) and scorch (wave-scaled damage/s) for 5 seconds without stacking. Restores 3% of damage dealt. After every third damaging basic attack, the next damaging basic attack restores 30% of damage dealt instead. Passive attacks do not advance that counter.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7],cast:[4,5,6,7,7]}}),
 roarboss:Object.freeze({id:'roarboss',name:'Masked Ravager',hp:1500,damage:16.875,baseDamage:6.75,attackEvery:2000,walkMs:17000,footprint:2,ability:{name:'Heavenly Roar / Undying Rage',description:'Every sixth punch, roars upward: a centered 5 × 5 area hits all units for wave-scaled damage, 20 times (20 pulses total). Once at or below 50% HP, becomes immune to damage for 3 seconds and permanently gains double attack speed. Lifesteal on punches and every roar hit is 35% at all times, including HP shield damage.'},frames:{idle:[0],walk:Array.from({length:24},(_,i)=>i+1),attack:Array.from({length:24},(_,i)=>i+25),roar:Array.from({length:88},(_,i)=>i+61)}}),
 stormboss:Object.freeze({id:'warlord-v25',name:'Tempest Warlord',hp:700,damage:16,baseDamage:4,attackEvery:2500,walkMs:17500,footprint:2,ability:{name:'Storm Dash / Damage Gather',description:'After every kill, dashes to the nearest unit and deals 50% damage on contact. Every 25 seconds enters an immortal cocoon for 10 seconds, then gains 10% current max HP and 5% current damage for each dead ally. Both bonuses compound.'},frames:{idle:[0],walk:Array.from({length:32},(_,i)=>i+73),attack:Array.from({length:24},(_,i)=>i+25),cocoon:Array.from({length:12},(_,i)=>i+49),dash:Array.from({length:12},(_,i)=>i+61)}})
});
// Base damage is scaled once by the current wave; HP is budgeted per formation.
export const coopScale=coop=>coop?1.5*0.75:1;
export const enemyPower=(wave,coop=false)=>coopScale(coop)*Math.pow(1.085,Math.min(9,Math.max(0,wave-1)))*Math.pow(1.07,Math.max(0,wave-10));
const DAMAGE={riftfiend:[34,8],goblin:[5,4],guard:[7,0],warrior:[10,6],greed:[0,0],summoner:[0,0],dragon:[20,10,62,28],stormboss:[40,20],roarboss:[52,24],shadowdemon:[43.2,18],blooddemon:[40,15]};
export const MONSTERS=Object.freeze(Object.fromEntries(Object.entries(BASE_MONSTERS).map(([k,d])=>{const [damage,baseDamage,fireDamage,fireBaseDamage]=DAMAGE[k];return [k,Object.freeze({...d,hp:d.hp*3,damage,baseDamage,...(fireDamage?{fireDamage,fireBaseDamage}:{})})]})));
export const ENEMY_SKILL=Object.freeze({shadowSpear:58.8,bloodScythe:64,bleed:5,scorch:7,roar:9});


const BASE_WAVES=Object.freeze({
 1:[['goblin',10],['goblin',10],['goblin',10]],
 2:Array.from({length:5},()=>['goblin',15]),
 3:[['goblin',30],['warrior',50],['goblin',30]],
 4:[['goblin',45],['goblin',45],['warrior',80],['goblin',45],['goblin',45]],
 5:[['summoner',30],['guard',70],['guard',70],['guard',70],['dragon',300]],
 6:[['goblin',65],['greed',95],['warrior',95],['greed',95],['goblin',65]],
 7:[['goblin',80],['greed',110],['warrior',105],['greed',110],['goblin',80]],
 8:[['goblin',95],['greed',125],['warrior',120],['warrior',120],['greed',125],['goblin',95]],
 9:[['greed',140],['goblin',110],['warrior',140],['greed',140],['warrior',140],['goblin',110],['greed',140]],
 10:[['greed',160],['greed',160],['stormboss',700],['greed',160],['greed',160]],
 11:[['shadowdemon',420],['shadowdemon',480]],
 12:[['shadowdemon',460],['shadowdemon',520],['blooddemon',540],['blooddemon',580]],
 13:[['shadowdemon',540],['shadowdemon',620],['shadowdemon',560],['blooddemon',650],['blooddemon',700]],
 14:[['shadowdemon',650],['shadowdemon',760],['shadowdemon',700],['blooddemon',760],['blooddemon',820],['blooddemon',760]],
 15:[['roarboss',1500]],
 16:[['shadowdemon',720],['shadowdemon',840],['blooddemon',840],['blooddemon',900]],
 17:[['shadowdemon',800],['shadowdemon',920],['shadowdemon',860],['blooddemon',940],['blooddemon',1000]],
 18:[['shadowdemon',900],['shadowdemon',1020],['shadowdemon',980],['blooddemon',1050],['blooddemon',1120],['blooddemon',1050]],
 19:[['shadowdemon',980],['shadowdemon',1120],['shadowdemon',1080],['blooddemon',1180],['blooddemon',1260],['blooddemon',1180]],
 20:[['riftfiend',6000]]
});
export const FINAL_WAVE=20;
// Wave 10 is a major boss gate; after it the total HP budget compounds by 18% each wave.
export const WAVE_HP=Object.freeze([0,72,140,240,390,680,890,1250,1750,2450,4900,...Array.from({length:9},(_,i)=>Math.round(4900*1.18**(i+1))),18000]);
export const WAVES=Object.freeze(Object.fromEntries(Object.entries(BASE_WAVES).map(([n,entries])=>{const total=entries.reduce((sum,e)=>sum+e[1],0);return [n,entries.map(([type,hp])=>[type,Math.max(1,Math.round(WAVE_HP[n]*hp/total))])]})));
export function waveEntries(wave,coop=false){const multiplier=coopScale(coop);return WAVES[wave].map(([type,hp])=>[type,hp*multiplier]);}
export function unitDamage(subject,aliveMs,number=1){
 const type=typeof subject==='string'?subject:subject?.type,def=MONSTERS[type];if(!def)return 0;
 if(type==='greed')return typeof subject==='string'?0:3*(subject.damage||0);
 const base=typeof subject==='object'&&Number.isFinite(subject.damage)?subject.damage:def.damage*enemyPower(number);
 return base*(type==='warrior'?Math.pow(1.01,Math.max(0,Math.floor(aliveMs/1000+1e-8))):1);
}
