import {initialPosition} from './deployment-v143.js';
import {boardPosition,boardCapacity,pieceLinkKey} from './board-layout-v133.js';
import {boardUnitStats} from './summon-board-v158.js';
import {canonicalRecruitId,dragonPlacement} from './promise-v116.js';
// Rendering only: never mutates a board, spawns combat actors, or awards crystals.
export function preparationActors(match,own,peer,water={levels:{}}){
 const coop=match.kind==='coop',result=[];
 for(const [seat,owner] of match.players.entries()){
  const local=owner===match.self;if(!local&&!coop)continue;
  const board=local?own:peer;if(!board?.cells)continue;
  const w=local?water:board.water||{levels:{}};
  for(let cell=0;cell<Math.min(board.cells.length,boardCapacity(coop));cell++){
   const c=board.cells[cell];if(!c)continue;
   const first=match.tripletFirstWave?.[owner]??board.tripletPlaced164;const waves=Number.isInteger(first)?Math.max(0,(match.tripletPreviewWave164??first)-first):0;const st=boardUnitStats({...board,tripletWaves164:waves},cell,w,match.grades?.[owner]||{});if(!st||!Number.isFinite(st.hp)||st.hp<=0)continue;
   const pos=initialPosition(cell,seat,coop),unitId=canonicalRecruitId(c.id),paired=!!st.dragon;
   const id=['spear','looter'].includes(unitId)?owner+'-0-'+cell:'prep:'+owner+':'+cell+':'+unitId;
   // Spread the three preview rows across the friendly area, rather than overlapping at the base.
   const a={id,owner,linkKey:local?pieceLinkKey(c):c.linkKey,unitId:paired?'recruit-summoner':unitId,cell,rank:c.rank,level:board.levels[unitId]||1,form:unitId==='tempest'?board.form:'assassin',...(unitId==='tempest'?{tripletWaves:waves}:{}),hp:st.hp,maxHp:st.hp,damage:st.damage,x:pos.x,y:pos.y,pose:unitId==='sheepherder'?'human':'idle',ready:0,attackUntil:0,attacks:0,shields:0};
   result.push(a);
   if(paired){const d=st.dragon;const p=dragonPlacement(c.dragonCell??27);result.push({...a,id:id+':dragon',unitId:'recruit-dragon',x:p.x,y:p.y,hp:d.hp,maxHp:d.hp,damage:d.damage,pose:'idle'});}
  }
 }
 return result;
}
