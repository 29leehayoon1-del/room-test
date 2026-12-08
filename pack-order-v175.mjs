// Belde Tower card priority. Bulk summaries are best-first; manual reveals are worst-first.
const rarity={knight:1,sheepherder:1,sniper:2,looter:2,tempest:3,waterqueen:3,promise1:4};
const grades=['F-','F','F+','D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+','S-','S','S+','Z'];
const score=g=>grades.indexOf(g);

export function revealKey(card){
 const gs=(card.grades||[]).map(score).filter(n=>n>=0).sort((a,b)=>b-a);
 const hi=gs[0]??-1,lo=gs[1]??-1,r=rarity[card.unit]||0;
 let tier=r;
 if(r===4)tier=8; // Magic is above every other card, including Z.
 else if(hi===18)tier=7; // Z is above Mythic.
 else if(r===3)tier=6; // Mythic is above S-grade and Legendary.
 else if(hi>=15||(gs.length>1&&hi>=11))tier=3; // S family or double grade with B+ or higher.
 return [tier,hi,lo,r];
}
function decorate(cards){return cards.map((card,index)=>({card,index,key:revealKey(card)}));}
function compareKey(a,b,direction){
 for(let i=0;i<a.key.length;i++){
  if(a.key[i]!==b.key[i])return direction*(a.key[i]-b.key[i]);
 }
 return a.index-b.index;
}
export function sortReveals(cards){
 return decorate(cards).sort((a,b)=>compareKey(a,b,-1)).map(x=>x.card);
}
export function sortManualReveals(cards){
 return decorate(cards).sort((a,b)=>compareKey(a,b,1)).map(x=>x.card);
}
export function rarityLabel(card){return ['Common','Epic','Legendary','Mythic','Magic'][rarity[card.unit]||0];}
