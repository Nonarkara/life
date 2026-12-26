import test from 'node:test';
import assert from 'node:assert/strict';
import {waitingStage,blocksAt,SHOW_AFTER,STAY} from '../../dist/course/waiting-drawing.js';
import {createRendererLoader} from '../../dist/course/renderer-loader.js';
const at=(now,shownAt,awaiting)=>waitingStage({since:0,shownAt,now,awaiting});

test('a quick load goes straight to the town; a slow one shows the first drawing',()=>{
 assert.equal(at(SHOW_AFTER-1,null,true),'nothing');
 assert.equal(at(SHOW_AFTER-1,null,false),'town');
 assert.equal(at(SHOW_AFTER,null,true),'drawing');
});
test('once shown the drawing is never a blink, and it never outstays a finished town',()=>{
 assert.equal(at(300,250,false),'drawing');
 assert.equal(at(250+STAY-1,250,false),'drawing');
 assert.equal(at(250+STAY,250,false),'town');
 assert.equal(at(60000,250,true),'drawing');
});
test('the dissolve takes every block of the drawing exactly once',()=>{
 const all=Array.from({length:8},(_,i)=>blocksAt(i));
 assert.ok(all.every(step=>step.length===8));
 assert.equal(new Set(all.flat().map(String)).size,64);
});
test('a slow town is still on its way; a failed one is not',async()=>{
 let resolve;const slow=createRendererLoader(()=>new Promise(r=>resolve=r),()=>{},()=>{},5);
 slow.request();await new Promise(r=>setTimeout(r,20));
 assert.equal(slow.pending,false);assert.equal(slow.awaiting,true);
 resolve({drawScene3D(){}});await new Promise(r=>setImmediate(r));assert.equal(slow.awaiting,false);
 const failed=createRendererLoader(()=>Promise.reject(new Error('offline')),()=>{},()=>{});
 failed.request();await new Promise(r=>setImmediate(r));assert.equal(failed.awaiting,false);
});
