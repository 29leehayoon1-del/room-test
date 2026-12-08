export function waveReward(w){if(!Number.isInteger(w)||w<1||w>20)return 0;return w<=14?300:600;}
export const totalReward=w=>Array.from({length:Math.max(0,Math.min(20,w|0))},(_,i)=>waveReward(i+1)).reduce((a,b)=>a+b,0);
