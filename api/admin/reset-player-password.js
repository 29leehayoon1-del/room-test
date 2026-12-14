import {initializeApp,getApps,cert} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getDatabase} from 'firebase-admin/database';
import {randomBytes} from 'node:crypto';

function services(){
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if(!raw)throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON in Vercel environment variables.');
  const serviceAccount=JSON.parse(raw);
  const app=getApps()[0]||initializeApp({
    credential:cert(serviceAccount),
    databaseURL:process.env.FIREBASE_DATABASE_URL||'https://room-test-98837-default-rtdb.firebaseio.com'
  });
  return {auth:getAuth(app),db:getDatabase(app)};
}
function reply(res,status,body){return res.status(status).json(body);}
function temporaryPassword(){return randomBytes(18).toString('base64url')+'aA1!';}
async function verifyRequest(req,auth,requireRecent=true){
  const header=req.headers.authorization||'';
  const token=header.startsWith('Bearer ')?header.slice(7):'';
  if(!token)throw Object.assign(new Error('Sign in again.'),{status:401});
  const decoded=await auth.verifyIdToken(token,true);
  const authTime=Number(decoded.auth_time||0),age=Date.now()/1000-authTime;
  if(!authTime||age<0||(requireRecent&&age>300))throw Object.assign(new Error('Admin verification expired. Re-enter your password and try again.'),{status:401});
  return decoded;
}
export default async function handler(req,res){
  if(req.method!=='POST')return reply(res,405,{error:'Method not allowed.'});
  try{
    const {auth,db}=services();
    const action=req.body?.action;
    const decoded=await verifyRequest(req,auth,action!=='complete');
    if(action==='reset'){
      const owner=(await db.ref('adminUid').get()).val();
      if(owner!==decoded.uid)return reply(res,403,{error:'Only the Belde admin can reset player passwords.'});
      const targetUid=String(req.body?.targetUid||'');
      if(!/^[A-Za-z0-9_-]{8,128}$/.test(targetUid)||targetUid===decoded.uid)return reply(res,400,{error:'Invalid player account.'});
      const profile=(await db.ref('profiles/'+targetUid).get()).val();
      if(!profile?.username||! /^[a-z0-9_]{3,24}$/.test(profile.username))return reply(res,404,{error:'Player account not found.'});
      const account=await auth.getUser(targetUid);
      if(account.email!==profile.username+'@room-test.example')return reply(res,409,{error:'Player profile and login identity do not match.'});
      const now=Date.now();
      const rateRef=db.ref('adminPasswordResetRate/'+decoded.uid);
      const rate=await rateRef.transaction(current=>current&&now-Number(current.at||0)<10000?undefined:{at:now});
      if(!rate.committed)return reply(res,429,{error:'Please wait a few seconds before issuing another temporary password.'});
      const password=temporaryPassword();
      await auth.updateUser(targetUid,{password});
      await auth.revokeRefreshTokens(targetUid);
      await db.ref('passwordResetRequired/'+targetUid).set(true);
      await db.ref('adminAudit').push({actor:decoded.uid,target:targetUid,action:'issue-temporary-player-password',at:now});
      return reply(res,200,{ok:true,username:profile.username,temporaryPassword:password,mustChangeAtNextLogin:true});
    }
    if(action==='complete'){
      const uid=decoded.uid;
      const pending=(await db.ref('passwordResetRequired/'+uid).get()).val();
      if(pending!==true)return reply(res,409,{error:'No password change is pending for this account.'});
      const account=await auth.getUser(uid);
      const password=String(req.body?.newPassword||'');
      if(password.length<8||password.length>128)return reply(res,400,{error:'Choose a password with at least 8 characters.'});
      const apiKey=process.env.FIREBASE_WEB_API_KEY;
      if(!apiKey)return reply(res,500,{error:'Missing FIREBASE_WEB_API_KEY in Vercel environment variables.'});
      const check=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(apiKey),{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:account.email,password,returnSecureToken:false})
      });
      const verified=await check.json().catch(()=>({}));
      if(!check.ok||verified.localId!==uid)return reply(res,403,{error:'The new password could not be verified. Please try again.'});
      await db.ref('passwordResetRequired/'+uid).remove();
      await db.ref('adminAudit').push({actor:uid,target:uid,action:'complete-temporary-password-change',at:Date.now()});
      return reply(res,200,{ok:true});
    }
    return reply(res,400,{error:'Unknown action.'});
  }catch(error){
    console.error('Belde password endpoint error:',error?.message||error);
    return reply(res,error.status||500,{error:error.status?error.message:'Password service unavailable. Check Vercel environment variables and deployment logs.'});
  }
}
