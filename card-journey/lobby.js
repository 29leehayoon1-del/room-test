// Headless Card Journey multiplayer. No UI, audio, assets or gameplay.
// Import connectMultiplayer() only when a future screen needs multiplayer.
import {initializeApp,getApps,getApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getDatabase,ref,get,onValue,runTransaction,serverTimestamp,push,query,orderByChild,equalTo} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import {roomProtocol} from "./room-protocol.mjs";
const config={
  "apiKey": "AIzaSyC6xP26eUy1FIBZuzOqq8hPqi9UjymB0sg",
  "authDomain": "room-test-98837.firebaseapp.com",
  "databaseURL": "https://room-test-98837-default-rtdb.firebaseio.com",
  "projectId": "room-test-98837",
  "storageBucket": "room-test-98837.firebasestorage.app",
  "messagingSenderId": "27792834557",
  "appId": "1:27792834557:web:b3e7fd1a5e4a1f78c46394"
};
export const collections=Object.freeze({public:"cardJourneyPublicRoomsV2",private:"cardJourneyPrivateRoomsV2"});
const savedKey="card-journey-room-v2";
let singleton;
export function connectMultiplayer(){
  if(singleton)return singleton;
  const app=getApps().some(a=>a.name==="[DEFAULT]")?getApp():initializeApp(config);
  if(app.options.projectId!==config.projectId)throw Error("Wrong Firebase project");
  const auth=getAuth(app),db=getDatabase(app);
  const listeners=new Set();
  let me=null,connected=false,clockReady=false,authReady=false,offset=0,busy=false,current=null,room=null,rooms={},error=null;
  let stopList=null,stopRoom=null,closed=false,authVersion=0;
  const protocol=roomProtocol(()=>Date.now()+offset,serverTimestamp);
  const matchRef=(kind,id)=>ref(db,collections[kind]+"/"+id);
  const validKind=kind=>Object.prototype.hasOwnProperty.call(collections,kind);
  function getSaved(){try{return JSON.parse(localStorage.getItem(savedKey)||"null")}catch{return null}}
  function save(value){try{if(value)localStorage.setItem(savedKey,JSON.stringify(value));else localStorage.removeItem(savedKey)}catch{}}
  function snapshot(){return {user:me&&{...me},connected,authReady,clockReady,busy,current:current&&{...current},room:room&&{...room},publicRooms:Object.entries(rooms).filter(([,r])=>protocol.joinable(r)&&!protocol.members(r).includes(me?.uid)).sort((a,b)=>b[1].createdAt-a[1].createdAt).map(([id,r])=>({...r,id})),expiresInMs:room?.state==="waiting"?Math.max(0,protocol.ttl-(Date.now()+offset-room.createdAt)):null,error};}
  function emit(){if(closed)return;for(const fn of [...listeners]){try{fn(snapshot())}catch(e){console.error(e)}}}
  function fail(e){error=e?.message||String(e);emit();}
  function clearRoom(forget=true){stopRoom?.();stopRoom=null;current=null;room=null;if(forget)save(null);emit();}
  function watch(kind,id,data){
    stopRoom?.();current={kind,id,uid:me.uid};room=data;save(current);emit();
    stopRoom=onValue(matchRef(kind,id),s=>{if(current?.id!==id||current.kind!==kind)return;const next=s.val();if(!next||!protocol.members(next).includes(me?.uid)){clearRoom();return}room=next;emit()},fail);
  }
  function browse(){stopList?.();stopList=null;rooms={};if(me)stopList=onValue(query(ref(db,collections.public),orderByChild("state"),equalTo("waiting")),s=>{rooms=s.val()||{};emit()},fail);emit();}
  async function resume(){
    const saved=getSaved(),uid=me?.uid;
    if(!saved||saved.uid!==uid||!validKind(saved.kind)||typeof saved.id!=="string"||!saved.id||current)return false;
    const data=(await get(matchRef(saved.kind,saved.id))).val();
    if(closed||me?.uid!==uid||current)return false;
    if(data&&protocol.members(data).includes(uid)&&(data.state==="active"||protocol.waiting(data))){watch(saved.kind,saved.id,data);return true}
    save(null);return false;
  }
  function ready(){if(closed)throw Error("Multiplayer disconnected");if(!me)throw Error("Sign in and create a profile on the home site first");if(!connected||!clockReady)throw Error("Connecting to Firebase. Try again");}
  async function action(fn){ready();if(busy)throw Error("Another room operation is in progress");busy=true;error=null;emit();try{return await fn(me)}catch(e){fail(e);throw e}finally{busy=false;emit()}}
  function sameUser(user){if(closed||me?.uid!==user.uid)throw Error("Account changed during room operation");}
  function code(){const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";return Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>alphabet[b%32]).join("")}
  async function createRoom(kind,name){return action(async user=>{
    if(current)throw Error("Leave your current room first");if(!validKind(kind))throw Error("Invalid room type");
    name=String(name??"").trim();if(!name||name.length>32)throw Error("Room name must be 1–32 characters");
    for(let i=0;i<5;i++){
      const id=kind==="private"?code():push(ref(db,collections.public)).key,rr=matchRef(kind,id);await get(rr);sameUser(user);
      const result=await runTransaction(rr,r=>r?undefined:{host:user.uid,hostName:user.name,roomName:name,createdAt:serverTimestamp(),state:"waiting"},{applyLocally:false});
      sameUser(user);if(result.committed){watch(kind,id,result.snapshot.val());return snapshot()}
    }throw Error("Could not reserve a room");
  })}
  async function joinRoom(kind,id){return action(async user=>{
    if(current)throw Error("Leave your current room first");if(!validKind(kind))throw Error("Invalid room type");
    id=String(id??"").trim();if(kind==="private"){id=id.toUpperCase();if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id))throw Error("Invalid 8-character room code")}else if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error("Invalid room ID");
    const rr=matchRef(kind,id),before=(await get(rr)).val();sameUser(user);
    if(before&&protocol.members(before).includes(user.uid)&&(protocol.waiting(before)||before.state==="active")){watch(kind,id,before);return snapshot()}
    const result=await runTransaction(rr,r=>protocol.addGuest(r,user),{applyLocally:false});
    sameUser(user);if(!result.committed)throw Error("Room not found, full, started or expired");watch(kind,id,result.snapshot.val());return snapshot();
  })}
  async function leaveRoom(){return action(async user=>{
    if(!current)return;const {kind,id}=current;
    const result=await runTransaction(matchRef(kind,id),r=>protocol.removeMember(r,user.uid),{applyLocally:false});sameUser(user);
    if(!result.committed&&protocol.members(result.snapshot.val()).includes(user.uid))throw Error("Could not leave room");
    clearRoom();
  })}
  async function startRoom(){return action(async user=>{
    if(!current)throw Error("No current room");
    const result=await runTransaction(matchRef(current.kind,current.id),r=>protocol.startCrew(r,user.uid),{applyLocally:false});
    sameUser(user);if(!result.committed)throw Error("Only the host can start a waiting room with 2–4 players");room=result.snapshot.val();emit();return snapshot();
  })}
  const offConnected=onValue(ref(db,".info/connected"),s=>{connected=s.val()===true;emit()},fail);
  const offClock=onValue(ref(db,".info/serverTimeOffset"),s=>{if(typeof s.val()==="number"){offset=s.val();clockReady=true;emit()}},fail);
  const offAuth=onAuthStateChanged(auth,async user=>{
    const version=++authVersion;authReady=false;me=null;error=null;clearRoom(false);browse();
    if(!user){authReady=true;emit();return}
    try{
      const profile=(await get(ref(db,"profiles/"+user.uid))).val();
      if(closed||version!==authVersion)return;
      if(!profile?.username)throw Error("Create your account on the home screen first");
      me={uid:user.uid,name:profile.username};authReady=true;browse();await resume();
    }catch(e){if(!closed&&version===authVersion){authReady=true;fail(e)}}
  },fail);
  const timer=setInterval(()=>{emit();if(current&&room?.state==="waiting"&&!protocol.waiting(room)&&me&&connected&&clockReady&&!busy)leaveRoom().catch(()=>{})},1000);
  singleton=Object.freeze({snapshot,subscribe(fn){if(closed)throw Error("Multiplayer disconnected");listeners.add(fn);fn(snapshot());return()=>listeners.delete(fn)},createRoom,joinRoom,startRoom,leaveRoom,resume,disconnect(){if(closed)return;closed=true;authVersion++;clearInterval(timer);offConnected();offClock();offAuth();stopList?.();stopRoom?.();listeners.clear();singleton=undefined;}});
  return singleton;
}
