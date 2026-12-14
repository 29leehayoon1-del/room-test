// Keep transactions small. Child IDs make retries and partial batches idempotent.
const DEFAULT_CHUNK_SIZE=100;
const SAFE_CHUNK_SIZE=20;
export async function packBatch(call,data){
 if(!['buy','open'].includes(data.action))return call(data);
 if(!Number.isSafeInteger(data.count)||data.count<1)throw Error('Invalid quantity');
 const requestedSize=data.batchSize;
 const chunkSize=Number.isSafeInteger(requestedSize)&&requestedSize>=1&&requestedSize<=100?requestedSize:DEFAULT_CHUNK_SIZE;
 if(data.action==='buy'){
  if(data.count<=chunkSize)return call(data);
  let result;
  for(let start=0;start<data.count;start+=chunkSize){
   const count=Math.min(chunkSize,data.count-start),id=data.id+'-'+(start/chunkSize);
   result=await call({...data,count,id});
  }
  return result;
 }
 // Legacy pending openings were split into 100-pack chunks. If one of those
 // requests fails, retry the SAME child ID with 20 packs. The Supabase wallet function first
 // checks the opening receipt: it returns the original 100 cards if already
 // committed, or safely commits the smaller 20-pack segment if not.
 async function openChunk(id,count){
  let result;
  try{
   result=await call({...data,count,id});
  }catch(error){
   if(count<=SAFE_CHUNK_SIZE)throw error;
   result=await call({...data,count:SAFE_CHUNK_SIZE,id});
  }
  const cards=Array.isArray(result?.data?.cards)?result.data.cards.slice():[];
  if(!cards.length)throw Error('The Supabase wallet function returned no cards for opening '+id+'. Retry the same opening.');
  // A previous 100-pack request may have committed before its response was lost.
  // The receipt then returns all 100 cards even though the recovery asks for 20.
  while(cards.length<count){
   const offset=cards.length,nextCount=Math.min(SAFE_CHUNK_SIZE,count-offset);
   const partId=id+'-part-'+Math.floor(offset/SAFE_CHUNK_SIZE);
   const part=await call({...data,count:nextCount,id:partId});
   const partCards=part?.data?.cards;
   if(!Array.isArray(partCards)||!partCards.length)throw Error('Incomplete card batch at '+partId+'. Retry the same opening.');
   cards.push(...partCards);
  }
  return {...result,data:{...result.data,cards}};
 }
 if(data.count<=chunkSize)return openChunk(data.id,data.count);
 let result,cards=[];
 for(let start=0;start<data.count;start+=chunkSize){
  const count=Math.min(chunkSize,data.count-start),id=data.id+'-'+(start/chunkSize);
  result=await openChunk(id,count);
  cards.push(...(result.data.cards||[]));
 }
 return {...result,data:{...result.data,cards}};
}
export function auraGrade(grades=[]){const order=['F','D','C','B','A','S','Z'];return grades.map(g=>g[0]).sort((a,b)=>order.indexOf(b)-order.indexOf(a))[0]||'F';}
export function batchRarity(cards=[]){const rank={common:0,epic:1,legendary:2,mythic:3,magic:4},unit={knight:'epic',sheepherder:'epic',sniper:'legendary',looter:'legendary',tempest:'mythic',waterqueen:'mythic',promise1:'magic'};return cards.reduce((best,c)=>rank[unit[c.unit]||'common']>rank[best]?unit[c.unit]:best,'common');}
