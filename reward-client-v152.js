// Persist reward requests until the wallet explicitly acknowledges them.
export function createRewardClient(call,identity,{onStatus=()=>{},onWallet=()=>{}}={}){
 let busy=false,timer=null,flight=null;const memory=new Map(),errors=new Map();const key=u=>'sa-pending-reward152:'+u;
 const same=(a,b)=>a.action===b.action&&a.mode===b.mode&&a.run===b.run&&a.roomKind===b.roomKind&&a.wave===b.wave;
 const group=i=>i.mode+':'+(i.roomKind||'')+':'+i.run;
 function read(u){try{const raw=localStorage.getItem(key(u));if(raw===null)return memory.get(u)||[];const q=JSON.parse(raw);return Array.isArray(q)?q:[];}catch{return memory.get(u)||[];}}
 function save(u,q){memory.set(u,q);try{localStorage.setItem(key(u),JSON.stringify(q));}catch{}}
 function report(u){if(identity()?.uid!==u)return;const q=read(u);onStatus({pending:q.filter(i=>i.action==='waveReward').length,registering:q.some(i=>i.action==='beginRun'),busy,error:errors.get(u)||''});}
 function retry(){if(timer)return;timer=setTimeout(()=>{timer=null;flush();},5000);}
 function flush(){const u=identity()?.uid;if(!u)return Promise.resolve();if(busy)return flight||Promise.resolve();busy=true;report(u);
  flight=(async()=>{const blocked=new Set();let lastError='';
   try{for(const item of read(u)){
    if(identity()?.uid!==u)break;
    if(blocked.has(group(item)))continue;
    try{const r=await call(item);if(!r?.data?.wallet||!Number.isSafeInteger(r.data.wallet.belde))throw Error('Wallet did not confirm reward.');if(identity()?.uid!==u)break;
     save(u,read(u).filter(x=>!same(x,item)));onWallet(u,r);
    }catch(e){lastError=String(e?.message||e);blocked.add(group(item));console.warn('Belde reward retained:',lastError);}
   }}finally{busy=false;flight=null;if(lastError)errors.set(u,lastError);else if(!read(u).length)errors.delete(u);report(u);if(identity()?.uid&&read(identity().uid).length)retry();}
  })();return flight;
 }
 function push(m,action,wave){const u=identity()?.uid;if(!u||u!==m.self)return;const item={action,mode:m.kind,run:m.rewardRun152,...(m.kind==='coop'?{roomKind:m.roomKind}:{}),...(wave?{wave}:{})};const q=read(u);if(!q.some(x=>same(x,item)))save(u,[...q,item]);report(u);}
 function recover(m){if(m.kind==='solo')push(m,'beginRun');for(const w of [...(m.rewardPending152||[])].sort((a,b)=>a-b))push(m,'waveReward',w);return flush();}
 return {start(m){if(m.kind==='solo')push(m,'beginRun');return flush();},clear(m,w){push(m,'waveReward',w);return flush();},recover,flush};
}
