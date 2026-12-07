export const LOOT_ROOT='assets/units/v127/looter/'; // unchanged art source, higher-res render
export const LOOTER_TIMING=Object.freeze({opening:2,kneel:.7,stand:1,turn:.7,bottle:.9,charm:.9,upgrade:.6,recover:.7});
export const LOOTER=Object.freeze({id:'looter',name:'Looter',rarity:'legendary',icon:'assets/units/v123/looter/portrait.webp',hp:25,damage:30,ability:'Searches backpack for 3–15s after a 2s opening delay. 70% electric bottle, 20% lucky charm, 10% both plus half a merge level.'});
export function looterStats(rank=1){const r=Math.max(0,Math.floor(rank)-1);return {maxHp:25+5*r,damage:30*(1+.3*r),buffDamage:.2+.025*r,buffSpeed:.5+.05*r,speed:0};}
export function searchDuration(rng=Math.random){const n=rng();return n<.45?3+rng()*3:n<.8?6+rng()*4:10+rng()*5;}
export function lootOutcome(rng=Math.random){const n=rng();return n<.7?'bottle':n<.9?'charm':'both';}
export function applyLuckyCooldown(a,t,dt){if(!(a.luckyUntil>t-dt)||!Number.isFinite(a.next)||a.next<=t-dt)return;const active=Math.min(dt,Math.max(0,a.luckyUntil-(t-dt)));a.next=Math.max(t-dt,a.next-active*(a.luckySpeed||0));}

const T=LOOTER_TIMING;
function selectAlly(a,aliveA,rng){const all=aliveA().filter(b=>b!==a&&b.unitId!=='looter');const linked=all.filter(b=>b.owner===(a.partnerAbility?.owner??a.owner)&&b.cell===(a.partnerAbility?.cell??a.lootCell)&&b.unitId===(a.partnerAbility?.unit??a.lootUnit)&&(!a.partnerAbility||b.linkKey===a.partnerAbility.key)).sort((x,y)=>String(x.id).localeCompare(String(y.id)))[0];const own=all.filter(b=>b.owner===a.owner);return linked||own[Math.floor(rng()*own.length)];}
export function stepLooter(s,a,{strike,emit,aliveE,aliveA,dist},rng=Math.random){
 const t=s.t;if(t+1e-8<a.next)return;const phase=a.lootPhase;
 const enter=(phase,pose,seconds)=>{a.lootPhase=phase;a.pose=pose;a.poseAt=t;a.next=t+seconds;};
 const turn=()=>enter('turn',a.lootResult==='charm'?'turn-charm':a.lootResult==='both'?'turn-token':'turn-bottle',T.turn);
 const recover=()=>enter('recover','return',T.recover);
 const closest=()=>aliveE().sort((x,y)=>dist(a,x)-dist(a,y)||String(x.id).localeCompare(String(y.id)))[0];
 const bottle=()=>{const e=closest();a.lootTarget=e?.id||null;enter('bottle','bottle',T.bottle);if(e)emit(s,{kind:'lootBottle',source:a.id,target:e.id,x:a.x,y:a.y,tx:e.x,ty:e.y,duration:.36,delay:.54});};
 const charm=()=>{const b=selectAlly(a,aliveA,rng);a.charmTarget=b?.id||null;enter('charm','charm',T.charm);if(b)emit(s,{kind:'lootCharm',source:a.id,target:b.id,x:a.x,y:a.y,tx:b.x,ty:b.y,duration:.36,delay:.54});};
 if(phase==='wait'||phase==='kneel'){enter('search','search',searchDuration(rng));return;}
 if(phase==='recover'){enter('kneel','kneel',T.kneel);return;}
 if(phase==='search'){
  a.lootResult=lootOutcome(rng);a.fullLootUpgrade=false;
  if(a.lootResult==='both'){
   const old=a.rank,oldHp=a.maxHp;a.rank=Math.min(10,old+.5);s.looterRanks??={};s.looterRanks[a.owner]=a.rank;
   const st=looterStats(a.rank);const mult=a.gradeFactor||1;a.maxHp=st.maxHp*mult;a.hp=Math.min(a.maxHp,a.hp+(a.maxHp-oldHp));a.damage=Math.max(0,st.damage*mult-(a.stolenDamage||0));
   a.fullLootUpgrade=Math.floor(a.rank)>Math.floor(old);
   if(a.rank>old&&!a.fullLootUpgrade)emit(s,{kind:'lootProgress',source:a.id,x:a.x,y:a.y,rank:a.rank,delay:.8});
  }
  enter('reveal',a.lootResult==='both'?'reveal-token':'reveal-'+a.lootResult,T.stand);return;
 }
 if(phase==='reveal'){if(a.fullLootUpgrade){emit(s,{kind:'lootUpgrade',source:a.id,x:a.x,y:a.y,rank:a.rank,duration:T.upgrade});enter('celebrate','hold-token',T.upgrade);return;}turn();return;}
 if(phase==='celebrate'){turn();return;}
 if(phase==='turn'){if(a.lootResult==='charm')charm();else bottle();return;}
 if(phase==='bottle'){
  const live=aliveE(),e=live.find(e=>e.id===a.lootTarget)||closest();if(e){const victims=[e,...live.filter(v=>v!==e).sort((x,y)=>dist(e,x)-dist(e,y)||String(x.id).localeCompare(String(y.id))).slice(0,2)];for(const v of victims){strike(a,v,a.damage,s);emit(s,{kind:'lootLightning',source:a.id,x:e.x,y:e.y,tx:v.x,ty:v.y,target:v.id});}}
  if(a.lootResult==='both'){charm();return;}recover();return;
 }
 if(phase==='charm'){
  const b=aliveA().find(b=>b.id===a.charmTarget&&b!==a&&b.unitId!=='looter'&&(b.owner===a.owner||a.partnerAbility?.owner===b.owner&&a.partnerAbility.key===b.linkKey))||selectAlly(a,aliveA,rng);if(b){const st=looterStats(a.rank);b.luckyUntil=t+3.5;b.luckyDamage=st.buffDamage;b.luckySpeed=st.buffSpeed;emit(s,{kind:'lootBless',source:a.id,target:b.id,x:b.x,y:b.y});}recover();return;
 }
}
export const looterPath=()=>LOOT_ROOT+'idle.webp';
const ANIM=Object.freeze({idle:{count:96,seconds:4.8,loop:true},kneel:{count:56,seconds:T.kneel},search:{count:144,seconds:2.4,loop:true},'reveal-bottle':{count:60,seconds:T.stand},'reveal-charm':{count:60,seconds:T.stand},'reveal-token':{count:60,seconds:T.stand},turn:{count:42,seconds:T.turn},'turn-bottle':{count:42,seconds:T.turn},'turn-charm':{count:42,seconds:T.turn},'turn-token':{count:42,seconds:T.turn},return:{count:42,seconds:T.recover},bottle:{count:72,seconds:T.bottle},charm:{count:72,seconds:T.charm}});
export function looterFrame(pose,age){if(pose==='hold-token')return {kind:'reveal-token',index:59,count:60};const kind=Object.hasOwn(ANIM,pose)?pose:'idle',a=ANIM[kind],step=Math.max(0,Math.floor((Number.isFinite(age)?age:0)/a.seconds*a.count));return {kind,index:a.loop?step%a.count:Math.min(a.count-1,step),count:a.count};}
let atlas;const painted=new WeakMap();
export function preloadLooter(){if(atlas||typeof Image==='undefined')return;atlas={};for(const k of [...Object.keys(ANIM),'fx-lightning','fx-blessing','fx-glow']){const im=new Image();atlas[k]=im;im.src=(['kneel','search','bottle','charm'].includes(k)?'assets/units/v128/looter/':LOOT_ROOT)+k+'-atlas.webp';}}
function paintAtlas(c,k,i,size){const im=atlas?.[k];if(!im?.complete||!im.naturalWidth)return false;const key=k+':'+i;if(painted.get(c)!==key){const out=size*2,ctx=c.getContext('2d');if(ctx){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.clearRect(0,0,out,out);ctx.drawImage(im,(i%8)*size,Math.floor(i/8)*size,size,size,0,0,out,out);}painted.set(c,key);}return true;}
export function paintLooter(n,a,t,prep,prepClock=0){preloadLooter();if(!n.lootCanvas){const c=document.createElement('canvas');c.width=c.height=384;c.className='looter-canvas122';c.hidden=true;n.img.after(c);n.lootCanvas=c;}const c=n.lootCanvas,age=prep?prepClock:Math.max(0,t-(a.poseAt??a.ready??t)),{kind,index}=looterFrame(prep?'idle':a.pose,age);if(paintAtlas(c,kind,index,192)){c.hidden=false;n.img.hidden=true;}else if(!painted.has(c)){c.hidden=true;n.img.hidden=false;}}
export function paintLuckyMark(n,a,t,prep){const show=!prep&&a.luckyUntil>t;if(!show&&!n.luckyMark)return;if(!n.luckyMark){const im=new Image();im.className='lucky-mark122';im.src=LOOT_ROOT+'charm.webp';im.alt='Lucky Charm active';n.el.append(im);n.luckyMark=im;}n.luckyMark.hidden=!show;}
export function clearLooterEffects(layer){for(const node of layer.querySelectorAll('.loot-fx122'))node.remove();layer._lootEffects122?.clear();}
const clamp=x=>Math.max(0,Math.min(1,x));
export function paintLooterEffects(layer,state,t){preloadLooter();const map=layer._lootEffects122??(layer._lootEffects122=new Map()),active=new Set();for(const f of Object.values(state?.effects||{})){if(!f?.kind?.startsWith('loot'))continue;const age=t-f.at,ttl=f.kind==='lootBottle'||f.kind==='lootCharm'?.9:f.kind==='lootUpgrade'?.6:f.kind==='lootProgress'?1.5:.5;if(age<0||age>=ttl)continue;active.add(f.id);let e=map.get(f.id);
  if(!e){e=document.createElement('div');e.className='loot-fx122 '+f.kind;layer.append(e);map.set(f.id,e);
   if(f.kind==='lootLightning'){e.innerHTML='<svg viewBox="0 0 1000 1157" preserveAspectRatio="none"><path/><path/></svg>';const c=document.createElement('canvas');c.width=c.height=256;c.className='loot-hit127';e.append(c);e.fx=c;}
   else if(f.kind==='lootUpgrade'||f.kind==='lootBless'){const c=document.createElement('canvas');c.width=c.height=256;e.append(c);e.fx=c;if(f.kind==='lootUpgrade'){const label=document.createElement('span');label.textContent='Lv. '+f.rank;e.append(label);}}
   else if(f.kind==='lootProgress'){e.textContent='Lv. '+f.rank;}
   else{const im=new Image();im.src=LOOT_ROOT+(f.kind==='lootBottle'?'bottle.webp':'charm.webp');im.alt='';e.append(im);}
  }
  if(f.kind==='lootLightning'){const q=age/ttl,i=Math.min(29,Math.floor(q*30)),x=f.x*10,y=(f.y-3)*11.57,tx=f.tx*10,ty=(f.ty-3)*11.57,dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),p=[];for(let j=0;j<=6;j++){const u=j/6,offset=j===0||j===6?0:Math.sin(i*1.9+j*4.7)*Math.min(16,len*.14);p.push(`${x+dx*u-(dy/(len||1))*offset} ${y+dy*u+(dx/(len||1))*offset}`);}const d=len<1?'':'M'+p.join(' L');for(const path of e.querySelectorAll('path'))path.setAttribute('d',d);e.fx.style.left=f.tx+'%';e.fx.style.top=(f.ty-3)+'%';paintAtlas(e.fx,'fx-lightning',i,128);e.style.opacity=String(1-q*.55);continue;}
  let x=f.x,y=f.y-5;
  if(f.kind==='lootBottle'||f.kind==='lootCharm'){const q=clamp((age-(f.delay||0))/(f.duration||.36)),target=(f.kind==='lootBottle'?state.enemies:state.allies)?.find(v=>v.id===f.target),tx=target?.x??f.tx,ty=target?.y??f.ty;x+=(tx-f.x)*q;y+=(ty-f.y)*q-Math.sin(q*Math.PI)*(f.kind==='lootCharm'?12:7);e.style.visibility=age<(f.delay||0)?'hidden':'visible';e.style.rotate=(q*(f.kind==='lootBottle'?300:90))+'deg';}
  else if(f.kind==='lootUpgrade'||f.kind==='lootBless'){const i=Math.min(29,Math.floor(age/ttl*30));paintAtlas(e.fx,f.kind==='lootUpgrade'?'fx-glow':'fx-blessing',i,128);y=f.y-2;}
  else if(f.kind==='lootProgress'){e.style.visibility=age<(f.delay||0)?'hidden':'visible';y-=Math.max(0,age-(f.delay||0))*7;}
  e.style.left=x+'%';e.style.top=y+'%';e.style.opacity=String(Math.min(1,(ttl-age)*8));
 }
 for(const [id,e] of map)if(!active.has(id)){e.remove();map.delete(id);}}
