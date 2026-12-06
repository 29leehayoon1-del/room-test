import assert from 'node:assert/strict';
import {roomEffects} from './effects-setting-v128.js';
const plans={},players=['a','b'];let at=0;
function cmd(owner,key,action,request){((plans[owner]??={})['0']??={})[key]={kind:'effects',action,at:++at,...(request?{request}:{})};}
const state=()=>roomEffects(plans,players);
assert.equal(state().off,false);cmd('a','01','request');assert.equal(state().pending.id,'a:01');assert.equal(state().off,false);
cmd('a','02','accept','a:01');assert.equal(state().off,false);cmd('b','03','accept','a:wrong');assert.equal(state().off,false);
cmd('outsider','04','accept','a:01');assert.equal(state().off,false);cmd('b','05','decline','a:01');assert.equal(state().pending,null);assert.equal(state().off,false);
cmd('b','06','request');cmd('a','07','request');assert.equal(state().pending.id,'b:06');cmd('a','08','cancel','b:06');assert.equal(state().pending.id,'b:06');cmd('b','09','cancel','b:06');assert.equal(state().pending,null);
cmd('a','10','request');cmd('b','11','accept','a:10');assert.equal(state().off,true);assert.equal(state().pending,null);assert.deepEqual(roomEffects(plans,['b','a']),state());cmd('b','12','enable');assert.equal(state().off,false);cmd('a','13','request');cmd('b','14','accept','a:10');assert.equal(state().off,false);cmd('b','15','accept','a:13');assert.equal(state().off,true);
console.log('PASS: co-op request, consent, rejection, cancellation, re-enable, outsider/self/stale response rejection, deterministic peer state');
