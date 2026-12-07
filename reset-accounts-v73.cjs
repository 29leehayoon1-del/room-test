// Local administrator tool. Never run in a browser or put service credentials in Git.
// Dry run by default. --apply deletes all non-Belde Auth users and their account data.
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getDatabase}=require('firebase-admin/database');
const projectId='room-test-98837', databaseURL='https://room-test-98837-default-rtdb.firebaseio.com';
const apply=process.argv.includes('--apply');
(async()=>{
 const app=initializeApp({credential:applicationDefault(),projectId,databaseURL});
 const auth=getAuth(app),db=getDatabase(app);
 const keep=(await db.ref('adminUid').get()).val();
 if(typeof keep!=='string'||!keep)throw Error('No adminUid; refusing to delete anything.');
 const admin=await auth.getUser(keep);
 const profile=(await db.ref('profiles/'+keep).get()).val();
 if(admin.email?.toLowerCase()!=='belde@room-test.example'||profile?.username?.toLowerCase()!=='belde')throw Error('Belde identity could not be verified; refusing to delete anything.');
 let all=[],token;
 do{const page=await auth.listUsers(1000,token);all.push(...page.users);token=page.pageToken;}while(token);
 if(!all.some(u=>u.uid===keep))throw Error('Belde missing from user listing; aborting.');
 const remove=all.filter(u=>u.uid!==keep);
 const keys=['profiles','devices','progress','specialAccess'];
 const data=Object.fromEntries(await Promise.all(keys.map(async k=>[k,(await db.ref(k).get()).val()||{}])));
 const present=new Set(all.map(u=>u.uid));
 const orphan=new Set(keys.filter(k=>k!=='devices').flatMap(k=>Object.keys(data[k])).filter(uid=>uid!==keep&&!present.has(uid)));
 console.log('Project:',projectId,'\nPreserving verified Belde:',admin.email,'\nOther Auth accounts:',remove.length,'\nOrphan account data IDs:',orphan.size);
 for(const u of remove)console.log(' -',u.email||'(no email)',u.uid);
 if(!apply){console.log('DRY RUN ONLY. No changes made. Use --apply to proceed.');return;}
 const backup=path.join(os.homedir(),'Downloads','summoning-arena-account-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json');
 fs.writeFileSync(backup,JSON.stringify({projectId,keep,users:all.map(u=>({uid:u.uid,email:u.email,disabled:u.disabled})),data},null,2),{mode:0o600,flag:'wx'});
 console.log('Account metadata backup:',backup,'(does not contain passwords or restore deleted Auth identities).');
 const deleted=new Set(orphan),failed=[];
 for(let i=0;i<remove.length;i+=1000){const batch=remove.slice(i,i+1000);const res=await auth.deleteUsers(batch.map(u=>u.uid));const errors=new Map(res.errors.map(e=>[e.index,e.error]));batch.forEach((u,j)=>{if(errors.has(j))failed.push({uid:u.uid,reason:errors.get(j).message});else deleted.add(u.uid);});}
 const updates={};for(const uid of deleted)if(uid!==keep){for(const k of ['profiles','progress','specialAccess'])if(Object.hasOwn(data[k],uid))updates[k+'/'+uid]=null;}
 for(const [id,uid] of Object.entries(data.devices))if(uid!==keep&&deleted.has(uid))updates['devices/'+id]=null;
 if(Object.keys(updates).length)await db.ref().update(updates);
 console.log('Deleted Auth accounts:',remove.length-failed.length,'; removed account metadata paths:',Object.keys(updates).length,'; Belde preserved.');
 if(failed.length){console.error('Failed accounts retained:',failed);process.exitCode=1;}
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{setTimeout(()=>process.exit(process.exitCode||0),100);});
