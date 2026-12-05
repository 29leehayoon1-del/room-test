import {recruitmentRoute,recruitIndex} from './promise-v100.js';
import {WAVES} from './monsters-v99.js';
// Host creates one immutable timeline. All clients use server-adjusted wall time.
export function makeWaveFinish(wave,live,formation,players,now,coop=false,rng=Math.random){
 const actors=players.map(owner=>live.allies.find(a=>a.owner===owner&&a.unitId==='promise1'&&a.hp>0)).filter(Boolean);
 const count=formation.spawn.length,scouts=[];
 for(const [i,a] of actors.entries()){
  const selected=recruitIndex(wave,WAVES[wave],rng);
  const route=recruitmentRoute(formation,selected,{x:a.x,y:a.y},i===0?-1:1);
  scouts.push({owner:a.owner,actor:{id:a.id,owner:a.owner,unitId:'promise1',hp:a.hp,maxHp:a.maxHp,rank:a.rank,level:a.level,ready:a.ready,damage:a.damage,x:a.x,y:a.y,pose:'idle',form:'assassin'},route});
 }
 // Identical stand, look, point and choice times. Shorter paths walk slightly slower.
 const walkEnd=scouts.length?Math.max(...scouts.map(s=>s.route.segments[0].end)):0;
 for(const {route} of scouts){route.segments[0].end=walkEnd;route.duration=walkEnd+route.lookDuration+route.pointDuration+.65;}
 const startAt=now+(coop?1200:100),chooseAt=scouts.length?startAt+Math.ceil((walkEnd+scouts[0].route.lookDuration+scouts[0].route.pointDuration)*1000):startAt;
 const endAt=scouts.length?startAt+Math.ceil(scouts[0].route.duration*1000)+(coop?1000:400):now+3200;
 return {wave,startAt,chooseAt,endAt,scouts};
}
export const scoutsOf=finish=>Object.values(finish?.scouts||{});
export function ownRecruit(finish,owner,now){return finish&&now>=finish.chooseAt?scoutsOf(finish).find(s=>s.owner===owner)||null:null;}
export function canAdvanceWave(finish,now){return !!finish&&now>=finish.endAt;}
export function waitForInitialDeployments(sim,players,now,go,grace=2500){return sim.t===0&&now<go+grace&&players.some(owner=>!sim.deployed[owner+':0']);}
