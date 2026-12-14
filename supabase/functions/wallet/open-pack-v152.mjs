import {activeGrades,validGrades,packField,SERIAL_LIMIT} from './grade-v152.mjs';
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
// Preserve manual choices; equip the first owned card even below 100%.
function migrateSelection(root,uid,account){if(account.manualGrades152===true)return;account.selectedGrades151=record(account.selectedGrades151);for(const [unit,grades] of Object.entries(root.cardGrades144?.[uid]||{})){if(account.selectedGrades151[unit])continue;const found=Object.entries(account.cards||{}).find(([,c])=>c?.unit===unit&&JSON.stringify(c.grades)===JSON.stringify(grades));if(found)account.selectedGrades151[unit]=found[0];}account.manualGrades152=true;}
export function ensureFirstGrades182(root,uid){
 const account=root?.cards144?.[uid];if(!account)return root;
 migrateSelection(root,uid,account);
 account.selectedGrades151=record(account.selectedGrades151);
 const entries=Object.entries(account.cards||{}).filter(([,c])=>c&&validGrades(c.grades)).sort(([a,x],[b,y])=>(Number(x.openedAt)||0)-(Number(y.openedAt)||0)||a.localeCompare(b,undefined,{numeric:true}));
 for(const [id,c] of entries){const old=account.cards[account.selectedGrades151[c.unit]];if(old?.unit!==c.unit||!validGrades(old.grades))account.selectedGrades151[c.unit]=id;}
 account.autoGrades182=true;root.cardGrades144=record(root.cardGrades144);root.cardGrades144[uid]=activeGrades(account);return root;
}
export function applyBatch(root,uid,id,kind,rolls,time){
 if(!root?.profiles?.[uid])return;
 const admin=uid===root.adminUid;releaseAdminSerials(root);
 root.cards144=record(root.cards144);const account=root.cards144[uid]=record(root.cards144[uid]);account.cards=record(account.cards);account.openings=record(account.openings);
 if(account.openings[id])return openingCards(account,id)?root:undefined;
 const wallet=root.wallets133?.[uid],field=packField(kind),balance=wallet?.[field]??0;
 if(!wallet||!Number.isSafeInteger(balance)||balance<rolls.length)return;
 if(account.autoGrades182!==true)ensureFirstGrades182(root,uid);else migrateSelection(root,uid,account);
 account.selectedGrades151=record(account.selectedGrades151);
 const ids=[];
 for(const [i,roll] of rolls.entries()){
  let card={...roll.cards[0],grades:[...roll.cards[0].grades]};
  if(roll.chase){if(admin)card={...card,unit:'promise1',admin:true};
   else if(!Object.values(account.cards).some(c=>c?.unit==='promise1')){
    const registry=root.promise1Serials={...root.promise1Serials};let serial=null;
    for(let j=1;j<=SERIAL_LIMIT;j++)if(registry[j]===uid){serial=j;break;}
    if(!serial)for(let j=1;j<=SERIAL_LIMIT;j++)if(registry[j]==null){serial=j;registry[j]=uid;break;}
    if(serial){card={...card,unit:'promise1',serial};root.specialAccess=record(root.specialAccess);root.specialAccess[uid]=record(root.specialAccess[uid]);root.specialAccess[uid].promise=true;}
   }
  }
  if(['tempest','waterqueen'].includes(card.unit)){root.specialAccess=record(root.specialAccess);const flags=root.specialAccess[uid]=record(root.specialAccess[uid]);flags[card.unit==='tempest'?'mythicTempest':'mythicTide']=true;}
  const key=id+'-'+i;account.cards[key]={...card,id:key,openedAt:time,packKind:kind};const selected=account.cards[account.selectedGrades151[card.unit]];if(selected?.unit!==card.unit||!validGrades(selected.grades))account.selectedGrades151[card.unit]=key;ids.push(key);
 }
 wallet[field]=balance-rolls.length;account.openings[id]={ids,openedAt:time,kind,count:rolls.length};root.cardGrades144=record(root.cardGrades144);root.cardGrades144[uid]=activeGrades(account);return root;
}
export function applySelection(root,uid,unit,id){const account=root?.cards144?.[uid],card=account?.cards?.[id];if(!card||card.unit!==unit||!validGrades(card.grades))return;migrateSelection(root,uid,account);account.selectedGrades151=record(account.selectedGrades151);account.selectedGrades151[unit]=id;root.cardGrades144=record(root.cardGrades144);root.cardGrades144[uid]=activeGrades(account);return root;}

// v171: one-time, persistent starter grant for the existing new-player cohort.
export const STARTER_FROM171=1796628921801;
export const STARTERS171=Object.freeze(['knight','promise2','spear']);
export function starterEligible171(profile,admin=false){return !admin&&Number(profile?.createdAt)>=STARTER_FROM171;}
export function applyStarter171(root,uid,time){
 if(!starterEligible171(root?.profiles?.[uid],root?.adminUid===uid))return;
 root.cards144=record(root.cards144);const account=root.cards144[uid]=record(root.cards144[uid]);
 if(account.starter171===true)return root;
 account.cards=record(account.cards);migrateSelection(root,uid,account);
 account.selectedGrades151=record(account.selectedGrades151);
 for(const unit of STARTERS171){
  let id=Object.keys(account.cards).find(k=>account.cards[k]?.unit===unit&&JSON.stringify(account.cards[k].grades)===JSON.stringify(['F-']));
  if(!id){id='starter-v171-grant-'+unit;const previous=account.cards[id];if(previous)throw Error('Starter card ID conflict');account.cards[id]={id,unit,grades:['F-'],openedAt:time,packKind:'regular'};}
  const selected=account.cards[account.selectedGrades151[unit]];
  if(selected?.unit!==unit||!validGrades(selected.grades))account.selectedGrades151[unit]=id;
 }
 account.starter171=true;root.cardGrades144=record(root.cardGrades144);root.cardGrades144[uid]=activeGrades(account);return root;
}
