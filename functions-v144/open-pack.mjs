import {bestGrades,SERIAL_LIMIT} from './grade-v144.mjs';
export function applyPack(root,uid,id,roll,time){
  if(!root?.profiles?.[uid]){return;}
  root.cards144??={}; const account=root.cards144[uid]??={};account.cards??={};account.openings??={};
  if(account.openings[id])return root;
  const wallet=root.wallets133?.[uid];if(!wallet||!Number.isSafeInteger(wallet.packs)||wallet.packs<1)return;
  const cards=roll.cards.map(c=>({...c,grades:[...c.grades]}));
  if(roll.chase){root.promise1Serials??={};const registry=root.promise1Serials;let serial=null;for(let i=1;i<=SERIAL_LIMIT;i++)if(registry[i]===uid){serial=i;break;}
   if(!serial&&!Object.values(account.cards).some(c=>c.unit==='promise1'))for(let i=1;i<=SERIAL_LIMIT;i++)if(registry[i]==null){serial=i;registry[i]=uid;break;}
   if(serial&&!Object.values(account.cards).some(c=>c.unit==='promise1')){cards[roll.chaseSlot]={...cards[roll.chaseSlot],unit:'promise1',serial};root.specialAccess??={};root.specialAccess[uid]??={};root.specialAccess[uid].promise=true;}
  }
  const ids=cards.map((c,i)=>{const key=id+'-'+i;account.cards[key]={...c,id:key,openedAt:time};return key;});
  wallet.packs--;account.openings[id]={ids,openedAt:time};root.cardGrades144??={};root.cardGrades144[uid]=bestGrades(account.cards);return root;

}
