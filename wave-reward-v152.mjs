export function waveReward(w){if(!Number.isInteger(w)||w<1||w>19)return 0;return w<5?1:w===5?6:w<10?2:w===10?12:w<15?3:w===15?18:5;}
export const totalReward=w=>Array.from({length:Math.max(0,Math.min(19,w|0))},(_,i)=>waveReward(i+1)).reduce((a,b)=>a+b,0);
