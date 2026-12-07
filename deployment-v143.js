import {boardPosition} from './board-layout-v122.js';
export const MAX_LIVING_PER_PIECE=3;
export function initialPosition(cell,seat=0,coop=false){const pos=boardPosition(cell,seat,coop);return {...pos,y:65+pos.row*8};}
export const pieceIdentity=(unit)=>typeof unit.linkKey==='string'&&unit.linkKey.length?unit.linkKey:'legacy:'+unit.cell;
export function canDeployPiece(allies,owner,p){if(p.upgradeOnly||['waterbuy','waterqueen','looter','promise1','tempest','sniper'].includes(p.unitId))return true;return allies.filter(a=>a.owner===owner&&a.unitId===p.unitId&&a.hp>0&&pieceIdentity(a)===pieceIdentity(p)).length<MAX_LIVING_PER_PIECE;}
