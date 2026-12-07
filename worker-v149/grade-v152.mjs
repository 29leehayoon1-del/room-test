export const GRADES=Object.freeze({'F-':70,F:75,'F+':80,'D-':85,D:90,'D+':95,'C-':100,C:105,'C+':110,'B-':115,B:120,'B+':125,'A-':130,A:140,'A+':150,'S-':160,S:170,'S+':180,Z:200});
export const FAMILIES=Object.freeze([['F',40000],['D',27000],['C',15000],['B',12500],['A',5000],['S',499],['Z',1]]);
export const UNITS=Object.freeze(['knight','promise2','promise3','sniper','spear','sheepherder','looter']);
export const NAMES=Object.freeze({knight:'Knight',promise2:'Shield Master',promise3:'Absorber',sniper:'Sniper',spear:'Spear Thrower',sheepherder:'Sheep Herder',looter:'Looter',promise1:'Promise 1'});
export const PACK_SIZE=1, SERIAL_LIMIT=10;
export function gradeRoll(draw){let n=draw(100000),f='Z';for(const [k,w] of FAMILIES){if(n<w){f=k;break;}n-=w;}if(f==='Z')return f;const v=draw(100);return f+(v<50?'-':v<85?'':'+');}
export function rollGrades(draw,kind='regular'){const first=gradeRoll(draw);return draw(100)<(kind==='double'?5:1)?[first,gradeRoll(draw)]:[first];}
export function validGrades(g){return Array.isArray(g)&&g.length>=1&&g.length<=2&&g.every(v=>Object.hasOwn(GRADES,v));}
export function factor(g){if(!validGrades(g))return 1;return (GRADES[g[0]]+(g.length===2?GRADES[g[1]]/1.1:0))/100;}
export const RARITIES=Object.freeze({common:['promise2','promise3','spear'],epic:['knight','sheepherder'],legendary:['sniper','looter']});
export function unitRoll(draw){const n=draw(100),pool=n<80?RARITIES.common:n<98?RARITIES.epic:RARITIES.legendary;return pool[draw(pool.length)];}
export function makePack(draw,kind='regular'){const chase=draw(10000)===0;return {cards:[{unit:unitRoll(draw),grades:rollGrades(draw,kind)}],chase,chaseSlot:0};}
export function bestGrades(cards){const out={};for(const c of Object.values(cards||{})){if(!c||!(UNITS.includes(c.unit)||c.unit==='promise1')||!validGrades(c.grades))continue;if(!out[c.unit]||factor(c.grades)>factor(out[c.unit]))out[c.unit]=c.grades;}return out;}
export function badgePath(g){return 'assets/ui/v144/'+g.replace('+','-plus').replace(/^-$/,'minus').replace(/([FDCBAS])-$/,'$1-minus')+'.webp';}

export const PACK_COST=Object.freeze({regular:10,double:30});
export const packField=kind=>kind==='double'?'doublePacks':'packs';
export function validKind(kind){return kind==='regular'||kind==='double';}
export function ownedGradeOptions(cards,unit){const groups=new Map();for(const [id,c] of Object.entries(cards||{})){if(c?.unit!==unit||!validGrades(c.grades))continue;const k=c.grades.join('|'),v=groups.get(k);if(v)v.count++;else groups.set(k,{id,grades:c.grades,count:1,factor:factor(c.grades)});}return [...groups.values()].sort((a,b)=>b.factor-a.factor||a.grades.join('|').localeCompare(b.grades.join('|')));}
export function activeGrades(account){const cards=account?.cards||{},out={};for(const [unit,id] of Object.entries(account?.selectedGrades151||{})){const c=cards[id];if(c?.unit===unit&&validGrades(c.grades))out[unit]=c.grades;}return out;}
