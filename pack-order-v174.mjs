// Reveal priority is ordered from best to worst. Keep equal-priority cards stable.
const rarity={knight:1,sheepherder:1,sniper:2,looter:2,tempest:3,waterqueen:3,promise1:4};
const grades=['F-','F','F+','D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+','S-','S','S+','Z'];
const score=g=>grades.indexOf(g);
export function revealKey(c){
 const gs=(c.grades||[]).map(score).sort((a,b)=>b-a),hi=gs[0]??-1,lo=gs[1]??-1,r=rarity[c.unit]||0;
 let tier=r;
 if(hi===18)tier=7;                 // Z grade: special final-tier card
 else if(r===3)tier=6;              // Mythic units retain their dedicated tier
 else if(r===4)tier=5;              // Magic chase cards
 else if(hi>=15||(gs.length>1&&hi>=11))tier=3; // S family or double grade above B
 return [tier,hi,lo,r];
}
export function sortReveals(cards){
 return cards.map((c,i)=>({c,i,k:revealKey(c)})).sort((a,b)=>{
  for(let i=0;i<a.k.length;i++)if(a.k[i]!==b.k[i])return b.k[i]-a.k[i];
  return a.i-b.i;
 }).map(x=>x.c);
}
export function rarityLabel(c){return ['Common','Epic','Legendary','Mythic','Magic'][rarity[c.unit]||0];}
