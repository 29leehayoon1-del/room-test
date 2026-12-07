// Coordinates are battlefield percentages, increasing toward the player's base.
export function deploymentPosition(cell,seat=0,coop=false,initial=false){
 const cols=coop?3:5,row=Math.floor(cell/cols),col=cell%cols;
 return {row,x:coop?25+(seat===1?3:0)*10+col*10:30+col*10,y:initial?63+row*7:73+row*2};
}
// Keep a clearance around the crystal, without restricting units on the far sides.
// The shoulders slope away from the base to avoid a sudden sideways boundary.
export function friendlyRearLimit(x){return Math.min(89,78.5+Math.max(0,Math.abs(x-50)-10)*1.5);}
export function keepClear(actor){
 if(!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.y))return actor;
 actor.y=Math.min(actor.y,friendlyRearLimit(actor.x));
 if(Number.isFinite(actor.postY))actor.postY=Math.min(actor.postY,friendlyRearLimit(Number.isFinite(actor.postX)?actor.postX:actor.x));
 return actor;
}
