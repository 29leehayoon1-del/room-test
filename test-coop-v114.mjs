import assert from 'node:assert/strict';
import * as old from './monsters-v99.js';
import * as next from './monsters-v114.js';
import {createCombat as oldCombat,addDeployment as oldDeploy} from './combat-v100.js';
import {createCombat,addDeployment} from './combat-v114.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
assert.equal(next.coopScale(true),1.125);assert.equal(next.coopScale(false),1);
for(let wave=1;wave<=next.FINAL_WAVE;wave++){
 for(const coop of [true,false]){
  const factor=coop?.75:1, prior=old.waveEntries(wave,coop), entries=next.waveEntries(wave,coop);
  const formation={spawn:entries.map((_,i)=>30+i*3),target:entries.map(()=>50),y:entries.map(()=>85)};
  const a=oldCombat(wave,formation,prior,old.MONSTERS,500,{},{},{},coop);
  const b=createCombat(wave,formation,entries,next.MONSTERS,500,{},{},{},coop);
  for(let i=0;i<entries.length;i++){
   assert.equal(entries[i][0],prior[i][0]);close(entries[i][1],prior[i][1]*factor);
   for(const key of ['hp','maxHp','baseMaxHp','damage','baseDamage'])close(b.enemies[i][key],a.enemies[i][key]*factor);
   close(next.unitDamage(b.enemies[i],20000,wave),old.unitDamage(a.enemies[i],20000,wave)*factor);
  }
  close(next.enemyPower(wave,coop),old.enemyPower(wave,coop)*factor);
  for(const key of Object.keys(old.ENEMY_SKILL))close(next.ENEMY_SKILL[key]*next.enemyPower(wave,coop),old.ENEMY_SKILL[key]*old.enemyPower(wave,coop)*factor);
  for(const key of ['fireDamage','fireBaseDamage'])close(next.MONSTERS.dragon[key]*next.enemyPower(wave,coop),old.MONSTERS.dragon[key]*old.enemyPower(wave,coop)*factor);
  const plan=[{unitId:'knight',rank:1,level:1,form:'assassin',cell:0}];oldDeploy(a,'test',0,plan,0,coop);addDeployment(b,'test',0,plan,0,coop);
  for(const key of ['hp','maxHp','damage'])close(b.allies[0][key],a.allies[0][key]);
 }
}
console.log('PASS: all 19 waves, exact co-op reduction, solo parity, basic/base/skill damage, enemy health, friendly stats');
