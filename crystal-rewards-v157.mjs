const bossDrops=Object.freeze({dragon:5,summoner:5,stormboss:15,roarboss:20,riftfiend:30});
export const crystalDrop=type=>Object.hasOwn(bossDrops,type)?bossDrops[type]:1;
export const rewardAmount=r=>Number.isSafeInteger(r?.crystals)&&r.crystals>0&&r.crystals<=30?r.crystals:1;
export function awardKill(s,wave,enemyId,amount=1){if(!Number.isInteger(wave)||wave<1||enemyId==null)return false;const key=`${wave}:${enemyId}`;if(s.kills.has(key))return false;s.kills.add(key);s.crystals+=rewardAmount({crystals:amount});return true;}
