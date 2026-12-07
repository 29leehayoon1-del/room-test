export function createRewardClient(call,identity){
 let busy=false,timer=null;const memory=new Map();const key=u=>'sa-pending-reward152:'+u;
 function read(u){try{const q=JSON.parse(localStorage.getItem(key(u))||'[]');return Array.isArray(q)?q:[];}catch{return memory.get(u)||[];}}
 function save(u,q){memory.set(u,q);try{localStorage.setItem(key(u),JSON.stringify(q));}catch{}}
 function retry(){if(timer)return;timer=setTimeout(()=>{timer=null;flush();},3000);}
 async function flush(){const u=identity()?.uid;if(!u||busy)return;busy=true;try{let q=read(u);while(q.length&&identity()?.uid===u){const item=q[0];try{await call(item);}catch(e){console.warn('Belde reward pending:',e.message);if(['permission-denied','invalid-argument'].includes(e.code)){save(u,read(u).filter(x=>JSON.stringify(x)!==JSON.stringify(item)));q=read(u);continue;}retry();break;}q=read(u).filter(x=>JSON.stringify(x)!==JSON.stringify(item));save(u,q);}}finally{busy=false;if(identity()?.uid&&identity()?.uid!==u)retry();}}
 function push(m,action,wave){const u=identity()?.uid;if(!u||u!==m.self||identity()?.isAdmin&&m.kind==='solo')return;const item={action,mode:m.kind,run:m.rewardRun152,...(m.kind==='coop'?{roomKind:m.roomKind}:{}),...(wave?{wave}:{})};const q=read(u);if(!q.some(x=>JSON.stringify(x)===JSON.stringify(item)))save(u,[...q,item]);flush();}
 return {start(m){if(m.kind==='solo')push(m,'beginRun');else flush();},clear(m,w){push(m,'waveReward',w);},flush};
}
