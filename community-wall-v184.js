const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
const formatTime=ms=>{const minutes=Math.floor(Math.max(0,Number(ms)||0)/60000);return Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m';};

export function createCommunityWall({db,ref,onValue,set,push,update,serverTimestamp}){
 const shop=document.getElementById('shopPage');
 if(!shop)return {connect(){},clear(){}};
 const style=document.createElement('style');
 style.textContent='.community-wall184{margin-top:20px;padding:20px;border:1px solid #4a4d56;border-radius:16px;background:linear-gradient(145deg,#20232d,#1a1d25);color:#f3f2ed}.cw-head184{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.cw-title184{font-size:20px;font-weight:800;letter-spacing:-.4px}.cw-kicker184{font-size:10px;letter-spacing:1.8px;color:#dfc58b;font-weight:800}.cw-lock184{margin-top:14px;padding:16px;border:1px solid #55515b;border-radius:12px;background:#171a21}.cw-lock184 h3{margin:0 0 6px;font-size:16px}.cw-lock184 p{margin:0;color:#aeb3bf;font-size:13px}.cw-progress184{display:grid;gap:12px;margin-top:16px}.cw-progress-row184{display:flex;justify-content:space-between;gap:12px;font-size:13px}.cw-track184{height:8px;background:#45464a;border-radius:99px;overflow:hidden;margin-top:6px}.cw-fill184{height:100%;width:0;background:#dfc58b;border-radius:99px;transition:width .2s}.cw-content184{margin-top:14px}.cw-editor184{padding:14px;border:1px solid #5a5142;border-radius:12px;background:#26242a;margin-bottom:16px}.cw-editor184 textarea{display:block;width:100%;min-height:94px;resize:vertical;padding:12px;border:1px solid #4c4e58;border-radius:9px;background:#15171d;color:#f5f3ec;font:inherit}.cw-editor-actions184{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px}.cw-editor-actions184 button,.cw-post-actions184 button{border:1px solid #706044;border-radius:8px;padding:8px 12px;background:#dec78f;color:#211e18;font-weight:750}.cw-editor-actions184 button.ghost,.cw-post-actions184 button.ghost{background:transparent;color:#e5d4a8}.cw-count184,.cw-status184{font-size:11px;color:#aeb3bf}.cw-posts184{display:grid;gap:10px}.cw-post184{padding:14px;border:1px solid #41444e;border-radius:12px;background:#171a21}.cw-post-head184{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.cw-post-author184{font-weight:800;color:#e6d19b}.cw-post-date184{font-size:11px;color:#9299a7}.cw-post-text184{margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}.cw-post-actions184{display:flex;gap:7px;margin-top:10px}.cw-post-actions184 button{font-size:11px;padding:5px 9px}.cw-empty184{font-size:13px;color:#aeb3bf;padding:12px 2px}.cw-admin-note184{font-size:11px;color:#b7ad98;margin-top:8px}';
 document.head.append(style);
 const root=node('section','community-wall184');root.hidden=true;
 const head=node('div','cw-head184'),heading=node('div','cw-title184','Belde Community Wall'),badge=node('span','cw-kicker184','OFFICIAL ANNOUNCEMENTS');head.append(heading,badge);
 const locked=node('div','cw-lock184'),lockTitle=node('h3','','🔒 Community Wall Locked'),lockText=node('p','','Beat Wave 20 and accumulate at least 1 hour of playtime to unlock announcements.');
 const progress=node('div','cw-progress184'),waveRow=node('div','cw-progress-row184'),waveLabel=node('span','','Wave 20 cleared'),waveValue=node('strong','','Not yet'),timeBlock=node('div'),timeRow=node('div','cw-progress-row184'),timeLabel=node('span','','Total playtime'),timeValue=node('strong','','0h 00m / 1h'),track=node('div','cw-track184'),fill=node('div','cw-fill184');
 waveRow.append(waveLabel,waveValue);timeRow.append(timeLabel,timeValue);track.append(fill);timeBlock.append(timeRow,track);progress.append(waveRow,timeBlock);locked.append(lockTitle,lockText,progress);
 const content=node('div','cw-content184');content.hidden=true;
 const editor=node('div','cw-editor184');editor.hidden=true;
 const textarea=document.createElement('textarea');textarea.maxLength=500;textarea.placeholder='Write an announcement for Belde players…';textarea.setAttribute('aria-label','Announcement message');
 const editorActions=node('div','cw-editor-actions184'),count=node('span','cw-count184','0 / 500'),buttons=node('div','cw-editor-actions184');
 const save=node('button','','Post announcement');save.type='button';const cancel=node('button','ghost','Cancel edit');cancel.type='button';cancel.hidden=true;
 buttons.append(save,cancel);editorActions.append(count,buttons);const messageStatus=node('p','cw-status184','');editor.append(textarea,editorActions,messageStatus);
 const postsList=node('div','cw-posts184');content.append(editor,postsList);root.append(head,locked,content);shop.append(root);
 let uid=null,username='belde',isAdmin=false,totalMs=0,wave20Cleared=false,posts={},stopTime=null,stopAchievement=null,stopPosts=null,editingId=null;
 function unlocked(){return isAdmin||(wave20Cleared&&totalMs>=3600000);}
 function renderPosts(){
  postsList.replaceChildren();
  const entries=Object.entries(posts||{}).sort((a,b)=>(Number(b[1]?.createdAt)||0)-(Number(a[1]?.createdAt)||0));
  if(!entries.length){postsList.append(node('p','cw-empty184','No announcements yet.'));return;}
  for(const [id,post] of entries){
   if(!post||typeof post.text!=='string')continue;
   const card=node('article','cw-post184'),top=node('div','cw-post-head184'),author=node('span','cw-post-author184','Belde Official');
   const stamp=Number(post.updatedAt||post.createdAt),date=node('time','cw-post-date184',stamp>0?new Date(stamp).toLocaleString():'Just now');
   top.append(author,date);const body=node('p','cw-post-text184',post.text);card.append(top,body);
   if(isAdmin){
    const actions=node('div','cw-post-actions184'),edit=node('button','ghost','Edit'),del=node('button','ghost','Delete');
    edit.type='button';del.type='button';
    edit.onclick=()=>{editingId=id;textarea.value=post.text;count.textContent=textarea.value.length+' / 500';save.textContent='Save changes';cancel.hidden=false;textarea.focus();};
    del.onclick=async()=>{if(!confirm('Delete this announcement?'))return;del.disabled=true;try{await set(ref(db,'communityWall/posts/'+id),null);if(editingId===id)resetEditor();}catch(e){messageStatus.textContent='Delete failed: '+(e.message||e);}finally{del.disabled=false;}};
    actions.append(edit,del);card.append(actions);
   }
   postsList.append(card);
  }
 }
 function resetEditor(){editingId=null;textarea.value='';count.textContent='0 / 500';save.textContent='Post announcement';cancel.hidden=true;messageStatus.textContent='';}
 function renderState(){
  if(!uid){root.hidden=true;return;}
  root.hidden=false;const open=unlocked();locked.hidden=open;content.hidden=!open;editor.hidden=!isAdmin;
  if(!open){
   waveValue.textContent=wave20Cleared?'Complete':'Not yet';
   timeValue.textContent=formatTime(totalMs)+' / 1h';
   fill.style.width=Math.min(100,Math.floor(totalMs/3600000*100))+'%';
  }else{
   badge.textContent=isAdmin?'ADMIN ACCESS':'UNLOCKED';
   if(!stopPosts)stopPosts=onValue(ref(db,'communityWall/posts'),s=>{posts=s.val()||{};renderPosts();},e=>{messageStatus.textContent='Could not load announcements: '+(e.message||e);});
  }
 }
 textarea.addEventListener('input',()=>{count.textContent=textarea.value.length+' / 500';});
 cancel.onclick=resetEditor;
 save.onclick=async()=>{
  const text=textarea.value.trim();if(!isAdmin||!uid||!text||text.length>500)return;
  save.disabled=true;messageStatus.textContent='Saving announcement…';
  try{
   if(editingId)await update(ref(db,'communityWall/posts/'+editingId),{text,updatedAt:serverTimestamp()});
   else{const dest=push(ref(db,'communityWall/posts'));await set(dest,{authorUid:uid,authorName:username,text,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});}
   resetEditor();messageStatus.textContent='Announcement published.';
  }catch(e){messageStatus.textContent='Could not save announcement: '+(e.message||e);}
  finally{save.disabled=false;}
 };
 function clear(){
  stopTime?.();stopTime=null;stopAchievement?.();stopAchievement=null;stopPosts?.();stopPosts=null;
  uid=null;username='belde';isAdmin=false;totalMs=0;wave20Cleared=false;posts={};editingId=null;resetEditor();postsList.replaceChildren();root.hidden=true;
 }
 function connect(nextUid,nextUsername,nextIsAdmin){
  clear();uid=nextUid;username=nextUsername||'belde';isAdmin=nextIsAdmin===true;root.hidden=false;
  stopTime=onValue(ref(db,'playtime/'+uid),s=>{totalMs=Number(s.val()?.totalMs)||0;renderState();},e=>{messageStatus.textContent='Playtime unavailable: '+(e.message||e);});
  stopAchievement=onValue(ref(db,'achievements/'+uid+'/wave20Cleared'),s=>{wave20Cleared=s.val()===true;renderState();},e=>{messageStatus.textContent='Achievement unavailable: '+(e.message||e);});
  renderState();
 }
 return {connect,clear};
}
