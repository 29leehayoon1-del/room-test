import {preparationActors as original} from './preview-v145.js';
import {deploymentPosition,keepClear} from './crystal-zone-v160.mjs';
export function preparationActors(match,...args){
 return original(match,...args).map(a=>{
  const seat=match.players.indexOf(a.owner);
  if(a.unitId!=='recruit-dragon'&&Number.isInteger(a.cell)){
   const {x,y}=deploymentPosition(a.cell,seat,match.kind==='coop',true);a.x=x;a.y=y;
  }
  return keepClear(a);
 });
}
