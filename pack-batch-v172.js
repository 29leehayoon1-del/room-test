// Keep each operation small, with stable child request IDs. Retrying a partially completed order cannot charge twice.
export async function packBatch(call,data){
 if(!['buy','open'].includes(data.action)||data.count<=100)return call(data);
 if(!Number.isSafeInteger(data.count)||data.count<1)throw Error('Invalid quantity');
 let result,cards=[];for(let start=0;start<data.count;start+=100){const count=Math.min(100,data.count-start),id=data.id+'-'+(start/100);result=await call({...data,count,id});if(data.action==='open')cards.push(...(result.data.cards||[]));}
 return data.action==='open'?{...result,data:{...result.data,cards}}:result;
}
export function auraGrade(grades=[]){const order=['F','D','C','B','A','S','Z'];return grades.map(g=>g[0]).sort((a,b)=>order.indexOf(b)-order.indexOf(a))[0]||'F';}
export function batchRarity(cards=[]){const rank={common:0,epic:1,legendary:2,mythic:3,magic:4},unit={knight:'epic',sheepherder:'epic',sniper:'legendary',looter:'legendary',tempest:'mythic',waterqueen:'mythic',promise1:'magic'};return cards.reduce((best,c)=>rank[unit[c.unit]||'common']>rank[best]?unit[c.unit]:best,'common');}
