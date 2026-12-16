import test from 'node:test';
import assert from 'node:assert/strict';
import {paceWatch} from '../../dist/course/render-post.js';
const run=(gaps,pace)=>{const w=paceWatch(30);let now=1;w(now,pace);return gaps.map(g=>w(now+=g,pace)).filter(Boolean);};
test('a steady 30 frames a second is on time, and reading a page is not slowness',()=>{
 assert.deepEqual([...new Set(run(Array(120).fill(33.4)))],['easy']);
 assert.deepEqual([...new Set(run(Array.from({length:240},(_,i)=>i%2?3000:33.4)))],['easy'],'pauses must not count as frames');
 assert.deepEqual([...new Set(run(Array(120).fill(100),100))],['easy'],'a close-up that only breathes is meant to paint slowly');
});
test('a phone that really is slow is noticed',()=>assert.deepEqual([...new Set(run(Array(120).fill(80)))],['slow']));
test('a phone that cannot manage two frames a second is noticed too',()=>assert.ok(run(Array(20).fill(700)).includes('slow')));
