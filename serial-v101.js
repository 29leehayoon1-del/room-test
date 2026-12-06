export const SERIAL_LIMIT=10;
export function findSerial(registry,uid){for(let i=1;i<=SERIAL_LIMIT;i++)if(registry?.[i]===uid)return i;return null;}
export async function ensureSerial({uid,read,claim}){
 let registry=await read()||{};let existing=findSerial(registry,uid);if(existing)return existing;
 for(let i=1;i<=SERIAL_LIMIT;i++){
  if(registry[i]!=null)continue;
  try{await claim(i,uid);}catch(error){registry=await read()||{};existing=findSerial(registry,uid);if(existing)return existing;if(registry[i]==null)throw error;continue;}
  registry=await read()||{};existing=findSerial(registry,uid);if(existing)return existing;
 }
 return findSerial(await read(),uid);
}
export function serialLabel({access,admin,serial,status}){return admin?'Admin copy • exempt':!access?'Limited edition • /10':serial?`Serial ${serial} • 1 of 10`:status==='full'?'Edition full • 10/10 claimed':status==='error'?'Serial unavailable':status==='view'?'Serial not assigned':'Checking serial…';}
export function paintSerial(value){document.documentElement.dataset.promiseSerial=value;for(const card of document.querySelectorAll('.layout-unit.promise1,.promise-option.promise1')){let badge=card.querySelector('.serial101');if(!badge){badge=document.createElement('small');badge.className='serial101';card.append(badge);}badge.textContent=value;}}
