import {bestGrades,SERIAL_LIMIT} from './grade-v144.mjs';
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export function releaseAdminSerials(root){
 const admin=root?.adminUid;if(typeof admin!=='string'||!admin)return false;
 let changed=false;const registry=root.promise1Serials;
 if(registry&&typeof registry==='object'){
  for(let i=1;i<=SERIAL_LIMIT;i++)if(registry[i]===admin){if(!changed)root.promise1Serials={...registry};delete root.promise1Serials[i];changed=true;}
 }
 const cards=root.cards144?.[admin]?.cards;
 for(const c of Object.values(cards||{})){if(!c||typeof c!=='object')continue;if(Object.hasOwn(c,'serial')){delete c.serial;changed=true;}if(c.unit==='promise1'&&c.admin!==true){c.admin=true;changed=true;}}
 return changed;
}
export function openingCards(account,id){const ids=account?.openings?.[id]?.ids;if(!Array.isArray(ids)||!ids.length)return null;const cards=ids.map(k=>account.cards?.[k]);return cards.every(c=>c&&typeof c==='object')?cards:null;}
export function applyPack(root,uid,id,roll,time){
 if(!root?.profiles?.[uid])return;
 const admin=uid===root.adminUid;
 releaseAdminSerials(root);
 root.cards144=record(root.cards144);const account=root.cards144[uid]=record(root.cards144[uid]);account.cards=record(account.cards);account.openings=record(account.openings);
 if(account.openings[id])return openingCards(account,id)?root:undefined;
 const wallet=root.wallets133?.[uid];if(!wallet||!Number.isSafeInteger(wallet.packs)||wallet.packs<1)return;
 const cards=roll.cards.map(c=>({...c,grades:[...c.grades]}));
 if(roll.chase){
  if(admin){cards[roll.chaseSlot]={...cards[roll.chaseSlot],unit:'promise1',admin:true};}
  else if(!Object.values(account.cards).some(c=>c?.unit==='promise1')){
   const registry=root.promise1Serials={...root.promise1Serials};let serial=null;
   for(let i=1;i<=SERIAL_LIMIT;i++)if(registry[i]===uid){serial=i;break;}
   if(!serial)for(let i=1;i<=SERIAL_LIMIT;i++)if(registry[i]==null){serial=i;registry[i]=uid;break;}
   if(serial){cards[roll.chaseSlot]={...cards[roll.chaseSlot],unit:'promise1',serial};root.specialAccess=record(root.specialAccess);root.specialAccess[uid]=record(root.specialAccess[uid]);root.specialAccess[uid].promise=true;}
  }
 }
 const ids=cards.map((c,i)=>{const key=id+'-'+i;account.cards[key]={...c,id:key,openedAt:time};return key;});
 wallet.packs--;account.openings[id]={ids,openedAt:time};root.cardGrades144=record(root.cardGrades144);root.cardGrades144[uid]=bestGrades(account.cards);return root;
}
