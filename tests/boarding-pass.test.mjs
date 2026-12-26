import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyBoarding,VOID_BUDGET,VOID_MAX} from '../scripts/lib/boarding-pass.mjs';
import {hasBent,pathRows} from '../dist/course/life-path.js';
import {fitBeside,fitCamera,hull,project,touches,viewAxes} from '../dist/course/model-frame.js';

const rank=(rank,size,on=true)=>({rank,sel:'r'+rank,size,on,text:'text'});
const good=()=>({ranked:[rank(1,28),rank(2,20),rank(3,18)],loud:[{sel:'a',size:16,text:'2524'}],codes:[],covered:[],cut:[],faint:[],void:{share:.08,x:0,y:0,w:10,h:10}});
const rules=change=>{const b=good();change(b);return classifyBoarding(b,390).map(f=>{assert.equal(f.severity,'high');return f.rule.split(' · ')[1];});};

test('a ranked screen passes',()=>assert.deepEqual(rules(()=>{}),[]));
for(const [name,rule,change] of [
 ['no entry point','one entry point',b=>b.ranked.shift()],
 ['two entry points','one entry point',b=>b.ranked.push(rank(1,28))],
 ['an answer as loud as the question','one entry point',b=>b.ranked[1].size=27],
 ['nothing comes second','ranked answer',b=>b.ranked.length=1],
 ['an answer below the fold','first screen',b=>b.ranked[1].on=false],
 ['the way on larger than the answers','size follows rank',b=>b.ranked[2].size=22],
 ['a label louder than an answer','nothing outshouts an answer',b=>b.loud[0].size=19],
 ['a number without its word','a code is not a sentence',b=>b.codes.push({sel:'x',text:'+78'})],
 ['a control under a card','covered',b=>b.covered.push({sel:'select',by:'dialog',text:'Follow life'})],
 ['a clipped figure','cut',b=>b.cut.push({sel:'span',shown:.8,text:'฿5,402,452'})],
 ['text lost in the picture','faint',b=>b.faint.push({sel:'p',ratio:1.3,text:'caption'})],
 ['a dead quarter','empty space',b=>b.void.share=VOID_BUDGET+.01],
 ['an unmeasured screen','run',b=>delete b.void],
])test('red: '+name,()=>assert.ok(rules(change).includes(rule)));
test('the product budget never exceeds the owner\'s law',()=>assert.ok(VOID_BUDGET<=VOID_MAX));

test('the life path draws only recorded years, in order',()=>{
 const rows=pathRows({age:15,history:[{age:0,health:90,wellbeing:60},{age:10,health:88,wellbeing:61},{age:10,health:87,wellbeing:62},{age:20,health:1,wellbeing:1},{age:15,health:85}]});
 assert.deepEqual(rows.map(r=>[r.age,r.health]),[[0,90],[10,87]]);
});

test('a life that has not bent draws no chart',()=>{
 const flat=[0,10,15,20,25].map(age=>({age,health:90,wellbeing:60}));
 assert.equal(hasBent(flat),false);assert.equal(hasBent(flat.slice(0,2).concat({age:15,health:40,wellbeing:60})),false,'three records are a guess, not a path');
 assert.equal(hasBent([...flat,{age:30,health:75,wellbeing:60}]),true);
});

test('a card in an empty corner costs the model less than a card across it, and is never touched',()=>{
 const pts=[];for(const x of [-8,8])for(const z of [-8,8])for(const y of [0,3])pts.push([x,y,z]);
 const axes=viewAxes([1,.8,1]),lens={width:1400,height:860,fov:9},canvas={left:0,top:0,right:1400,bottom:860};
 const card={left:950,top:560,right:1384,bottom:844},whole=fitCamera(pts,axes,{x0:0,y0:0,x1:1400,y1:860},lens);
 const fit=fitBeside(pts,axes,canvas,[card],lens),shape=hull(project(pts,axes,fit,lens));
 assert.equal(touches(shape,{x0:card.left,y0:card.top,x1:card.right,y1:card.bottom}),false);
 assert.ok(shape.every(([x,y])=>x>=-1&&x<=1401&&y>=-1&&y<=861),'the whole model stays in the picture');
 assert.ok(fit.dist>=whole.dist*.999);
 assert.deepEqual(fitBeside(pts,axes,canvas,[],lens),whole);
});
