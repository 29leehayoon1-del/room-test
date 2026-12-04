const BASE_MONSTERS=Object.freeze({
 dragon:Object.freeze({id:'dragon',name:'Dreadwing Dragon',hp:300,damage:9,fireDamage:33.75,baseDamage:2.25,fireBaseDamage:7.5,attackEvery:2000,walkMs:13500,footprint:3,flying:true,ability:{name:'Inferno',description:'Flying: only air-capable units can target it. Claw hits a 2 × 2 area (4 tiles) for 54 damage per unit. After three claws, charges for 3 seconds and breathes fire over 4 × 2 tiles for 202.5 damage per unit. Claw deals 13.5 damage to the crystal; fire deals 45.'},frames:{idle:[0,1,2,3,2,1],walk:[0,1,2,3,2,1],attack:[4,5,6,7,8],charge:[8,9,10,11],fire:[12,13,14,15]}}),
 summoner:Object.freeze({id:'goblin-summoner',name:'Goblin Dragonkeeper',hp:30,damage:0,baseDamage:0,attackEvery:1000,walkMs:0,footprint:1,stationary:true,ability:{name:'Dragon Bond',description:'Remains in the rear. While alive, restores 10 HP to the dragon every 1.5 seconds, up to its maximum HP.'},frames:{idle:[0,0,1,0,3],walk:[0],attack:[2,3]}}),
 guard:Object.freeze({id:'goblin',name:'Goblin Guard',hp:70,damage:2,baseDamage:0,attackEvery:1500,walkMs:0,footprint:1,stationary:true,ability:{name:'Bodyguard',description:'Defends its spawn tile. Pursues a ground enemy within 3 tiles of that spawn point, returning to its post when no eligible enemy remains in range.'},frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,8,9,9,10,0]}}),
 goblin:Object.freeze({id:'goblin',name:'Goblin',hp:10,damage:1,baseDamage:1,attackEvery:1500,walkMs:16000,footprint:1,frames:{idle:[0,1,2,1,0,3],walk:[4,5,6,7],attack:[8,8,9,9,10,0]}}),
 warrior:Object.freeze({id:'goblin-warrior',name:'Goblin Warrior',hp:50,damage:2,baseDamage:1,attackEvery:1500,walkMs:16000*52/(0.85*Math.hypot(54,5*1166/1349)),footprint:2,ability:{name:'Bloodlust',description:'Every second alive, damage to units is multiplied by 1.01. Compounds indefinitely; crystal damage is unaffected by Bloodlust.'},frames:{idle:[0,1,2,3,1,0],walk:[4,5,6,7],attack:[8,9,9,10,10,11,0]}}),
 greed:Object.freeze({id:'greed-v25',name:'Greed Goblin',hp:95,damage:0,baseDamage:0,attackEvery:1600,walkMs:16500,footprint:1,ability:{name:'Greed',description:'Starts at 0 unit damage. Steals 1 damage whenever it attacks or is hit by a friendly unit, and that stolen damage also raises its crystal damage. When it dies, the bonus damage it gained is split between its living allies.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7,0]}}),
 shadowdemon:Object.freeze({id:'shadowdemon',name:'Shadow Binder',hp:240,damage:6.125,baseDamage:2.625,attackEvery:3000,walkMs:Math.round(16000*3.25/1.45),footprint:1,ability:{name:'Shadow Chain / Horror Spear',description:'Links to one unlinked ally at the start of combat. Both share one combined HP pool and take 30% less damage; both die when it is depleted. Every third basic attack calls a shadow spear down on a 2 × 2 area, dealing 42 damage and inflicting Horror (+10% incoming damage for 5 seconds). Restores 10% of damage dealt.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7],cast:[4,7,7,7]}}),
 blooddemon:Object.freeze({id:'blooddemon',name:'Crimson Reaper',hp:300,damage:7,baseDamage:2.625,attackEvery:3000,walkMs:Math.round(16000*3.25/6.8),footprint:1,ability:{name:'Blood Scythe / Blood Feast',description:'Basic scythe attacks hit a 3 × 2 area. Gains one stack for each fallen ally; at three stacks, charges for 2 seconds, then casts a 3 × 3 Blood Scythe for 63 damage and applies bleed (5.25/s) and scorch (7/s) for 5 seconds without stacking. Restores 10% of damage dealt. After every third damaging basic attack, the next damaging basic attack restores 100% of damage dealt instead. Passive attacks do not advance that counter.'},frames:{idle:[0],walk:[0,1,2,3],attack:[4,5,6,7],cast:[4,5,6,7,7]}}),
 roarboss:Object.freeze({id:'roarboss',name:'Masked Ravager',hp:1500,damage:11.25,baseDamage:4.5,attackEvery:2000,walkMs:17000,footprint:2,ability:{name:'Heavenly Roar / Undying Rage',description:'Every sixth punch, roars upward: a centered 5 × 5 area hits all units for 19.5 damage, 20 times (390 total). Once at or below 50% HP, becomes immune to damage for 3 seconds and permanently gains double attack speed. Lifesteal on punches and every roar hit is 5% above half HP and 25% at or below half HP, including HP shield damage.'},frames:{idle:[0],walk:Array.from({length:24},(_,i)=>i+1),attack:Array.from({length:24},(_,i)=>i+25),roar:Array.from({length:88},(_,i)=>i+61)}}),
 stormboss:Object.freeze({id:'warlord-v25',name:'Tempest Warlord',hp:700,damage:16,baseDamage:4,attackEvery:2500,walkMs:17500,footprint:2,ability:{name:'Storm Dash / Damage Gather',description:'After every kill, dashes to the nearest unit and deals 50% damage on contact. Every 25 seconds enters an immortal cocoon for 10 seconds, then gains 10% current max HP and 5% current damage for each dead ally. Both bonuses compound.'},frames:{idle:[0],walk:Array.from({length:32},(_,i)=>i+73),attack:Array.from({length:24},(_,i)=>i+25),cocoon:Array.from({length:12},(_,i)=>i+49),dash:Array.from({length:12},(_,i)=>i+61)}})
});
export const MONSTERS=Object.freeze(Object.fromEntries(Object.entries(BASE_MONSTERS).map(([k,d])=>[k,Object.freeze({...d,hp:d.hp*3+(k==='roarboss'?1000:0),damage:d.damage*6,baseDamage:d.baseDamage*6,...(d.fireDamage?{fireDamage:d.fireDamage*6,fireBaseDamage:d.fireBaseDamage*6}:{})})])));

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
 11:[['shadowdemon',160],['shadowdemon',240],['shadowdemon',220],['shadowdemon',260],['shadowdemon',220],['shadowdemon',240],['shadowdemon',160]],
 12:[['shadowdemon',260],['shadowdemon',300],['shadowdemon',210],['shadowdemon',340],['blooddemon',340],['shadowdemon',340],['shadowdemon',210],['shadowdemon',300],['shadowdemon',260]],
 13:[['shadowdemon',330],['shadowdemon',400],['blooddemon',370],['shadowdemon',460],['shadowdemon',360],['shadowdemon',460],['blooddemon',370],['shadowdemon',400],['shadowdemon',330],['shadowdemon',420]],
 14:[['shadowdemon',420],['shadowdemon',550],['blooddemon',440],['shadowdemon',600],['blooddemon',570],['shadowdemon',650],['shadowdemon',340],['shadowdemon',600],['blooddemon',570],['shadowdemon',550],['shadowdemon',420]],
 15:[['roarboss',1500]],
 16:[['shadowdemon',510],['blooddemon',600],['shadowdemon',600],['blooddemon',660],['shadowdemon',600],['blooddemon',600],['shadowdemon',510]],
 17:[['shadowdemon',630],['blooddemon',720],['shadowdemon',650],['blooddemon',780],['shadowdemon',680],['blooddemon',780],['shadowdemon',650],['blooddemon',720],['shadowdemon',630]],
 18:[['shadowdemon',730],['blooddemon',850],['shadowdemon',780],['blooddemon',900],['shadowdemon',800],['blooddemon',900],['shadowdemon',780],['blooddemon',850],['shadowdemon',730],['shadowdemon',800]],
 19:[['shadowdemon',850],['blooddemon',950],['shadowdemon',900],['blooddemon',1050],['shadowdemon',950],['blooddemon',1150],['shadowdemon',950],['blooddemon',1050],['shadowdemon',900],['blooddemon',950],['shadowdemon',850]]
});
export const FINAL_WAVE=19;
export const WAVES=Object.freeze(Object.fromEntries(Object.entries(BASE_WAVES).map(([n,entries])=>[n,entries.map(([type,hp])=>[type,hp*3+(type==='roarboss'?1000:0)])])));

export function unitDamage(subject,aliveMs,number=1){
 const type=typeof subject==='string'?subject:subject?.type;
 const def=MONSTERS[type];
 if(!def)return 0;
 if(type==='greed')return typeof subject==='string'?0:3*(subject.damage||0);
 if(type==='stormboss'||type==='roarboss')return typeof subject==='string'?def.damage:(subject.damage||def.damage);
 const base=type==='goblin'?6*([1,1,1.25,1.5,1.75,2,2.2,2.4,2.6,2.8,3][number]??(3+.3*Math.max(0,number-10))):type==='warrior'?6*(number>=6?2.25+(number-5)*.25:number>=4?2.25:2):def.damage;
 return base*(type==='warrior'?Math.pow(1.01,Math.max(0,Math.floor(aliveMs/1000+1e-8))):1)+(typeof subject==='object'?subject.inheritedDamage||0:0);
}

