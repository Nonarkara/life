// Going back: every review of a life is kept exactly as it stood, and returning to one replays the same luck.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {newLife,begin,live,configureLife,rand,validate} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter,setFamiliar,familiarIds} from '../../dist/course/encounters.js';
import {relive} from '../../dist/course/life-reading.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {keepPoint,forgetAfter,metFor,pointAges,goBack,timesBack,readPoints} from '../../dist/course/checkpoints.js';
import {SAVE_KEY,saveSession} from '../../dist/course/save.js';
import {translate} from '../../dist/course/i18n.js';

const box=(limit=Infinity)=>{const m=new Map();return {limit,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){if(v.length>this.limit)throw new Error('quota');m.set(k,v);},removeItem:k=>m.delete(k)};};
// One life, played by a rule: `pick` chooses among the open answers.
const settle=(s,pick)=>{for(let n=0;n<12;n++){const list=pendingPivots(s);if(!list.length)break;const q=list[0],open=openOptions(q,s),next=applyPivot(s,q,open[pick(open.length,'p'+q.id,s)].id);if(next===s)break;s=next;}
 while(s.story?.pending){const e=encounterById(s.story.pending.id),open=e.options.filter(o=>choiceAvailable(s,o)),list=open.length?open:e.options;s=resolveEncounter(s,list[pick(list.length,'e'+e.id,s)].id,.5);}return s;};
const first=()=>0,last=n=>n-1;
const play=(storage,start,pick,until=80)=>{let s=start;const arrivals=[];s=settle(s,pick);for(let g=0;g<30&&s.stage==='review'&&s.age<until;g++){const next=live(s);if(next===s)break;s=next;if(s.stage==='review'){keepPoint(storage,s);arrivals.push(s);}s=settle(s,pick);}return {s,arrivals};};
const born=(seed=7919+1970)=>begin(configureLife(newLife(seed),{class:'middle_class',sex:'female',birthYear:1970}));

test('every review is kept as it stood on arrival, and the kept life is a valid save',()=>{
 const st=box(),start=born();keepPoint(st,start,true);const {s,arrivals}=play(st,start,first);
 assert.ok(arrivals.length>=5,'a life of '+arrivals.length+' reviews');
 const p=readPoints(st,start.seed);assert.deepEqual(Object.keys(p.points).map(Number),[10,...arrivals.map(a=>a.age)]);
 for(const a of arrivals){const kept=p.points[a.age];assert.deepEqual(kept,JSON.parse(JSON.stringify(a)),'age '+a.age+' is the arrival, before any answer');assert.equal(validate(kept),true);}
 assert.deepEqual(pointAges(st,s),[...arrivals.map(a=>a.age).reverse(),10].filter(a=>a<s.age||s.stage==='recap'));
 assert.equal(pointAges(st,{...s,seed:s.seed+1}).length,0,'another birth has none of these');
});

test('going back returns that exact moment: the same answers replay the same life, a different answer a different one',()=>{
 const st=box(),start=born();keepPoint(st,start,true);const {s:end,arrivals}=play(st,start,first),age=arrivals[2].age;
 const point=goBack(st,end,age),{checkpointBranch,...arrival}=point;
 assert.deepEqual(arrival,JSON.parse(JSON.stringify(arrivals[2])));
 assert.equal(checkpointBranch.backs,1);
 assert.equal(timesBack(st,point),1);assert.deepEqual(pointAges(st,{...point,age:99}),arrivals.filter(a=>a.age<=age).map(a=>a.age).reverse().concat(10),'the years after it have not happened yet');
 const same=play(box(),point,first).s;assert.deepEqual(same.history.map(r=>[r.age,r.wellbeing,r.health]),end.history.map(r=>[r.age,r.wellbeing,r.health]),'same luck, same answers, same life');
 assert.equal(same.death?.age,end.death?.age);
 const other=play(box(),point,last).s;assert.notDeepEqual(other.history.map(r=>[r.age,r.wellbeing,r.health]),end.history.map(r=>[r.age,r.wellbeing,r.health]),'other answers, another life');
 // The row of the review itself takes the new answers; everything before it is as it was.
 const flat=x=>JSON.parse(JSON.stringify(x));assert.deepEqual(flat(other.history.filter(r=>r.age<age)),flat(end.history.filter(r=>r.age<age)),'and the years before it are untouched');
 assert.equal(validate(JSON.parse(JSON.stringify(other))),true);
});

test('going back is counted, refuses what it does not hold, and a new life starts a new record',()=>{
 const st=box(),start=born();keepPoint(st,start,true);const {s:end,arrivals}=play(st,start,first);
 assert.equal(goBack(st,end,12),null);assert.equal(goBack(st,{...end,seed:end.seed+1},arrivals[0].age),null);assert.equal(timesBack(st,end),0);
 const earlier=goBack(st,end,arrivals[3].age),second=goBack(st,earlier,arrivals[1].age);assert.equal(timesBack(st,second),2);
 assert.equal(goBack(st,second,arrivals[3].age),null,'a later review was dropped by going further back');
 keepPoint(st,start,true);assert.equal(timesBack(st,start),0);assert.deepEqual(pointAges(st,{...start,age:99}),[10]);
 assert.equal(keepPoint(st,{...start,stage:'recap'}),false);assert.equal(keepPoint(null,start),false);assert.deepEqual(pointAges(null,start),[]);assert.equal(goBack(null,start,10),null);
 const broken={getItem:()=>'{not json',setItem(){}};assert.deepEqual(pointAges(broken,start),[]);
});

test('when the device runs out of room the earliest reviews go first, and the latest is never given up',()=>{
 const start=born(),dry=play(box(),start,first).arrivals,biggest=Math.max(...dry.map(a=>JSON.stringify(a).length)),st=box(Math.round(biggest*2.5));keepPoint(st,start,true);const {s,arrivals}=play(st,start,first);
 const ages=pointAges(st,{...s,age:99});assert.ok(ages.length>=1&&ages.length<arrivals.length+1,'some were dropped: '+ages);
 assert.equal(ages[0],arrivals.at(-1).age,'the latest review is kept');assert.ok(!ages.includes(10),'the earliest went first');
 // Room for less than one state: nothing is written, the call says so, and what was kept before stays.
 const tight=box();keepPoint(tight,start,true);keepPoint(tight,dry[0]);tight.limit=300;
 assert.equal(keepPoint(tight,dry[1]),false);assert.deepEqual(pointAges(tight,{...s,age:99}),[dry[0].age,10]);
 // A device that refuses every write: going back is refused, not half done, and the abandoned years are not offered as if kept.
 const proposed=goBack(tight,s,10);assert.equal(saveSession(tight,validate).write(proposed),'unavailable');assert.equal(timesBack(tight,s),0);assert.deepEqual(pointAges(tight,{...s,age:99}),[dry[0].age,10]);
});

test('a what-if that resumes at an answered review keeps that review as it arrived, and forgets what came after',()=>{
 const st=box(),start=born();keepPoint(st,start,true);const {s:end,arrivals}=play(st,start,first);
 const fork=end.history.flatMap(r=>(r.pivots??[]).map(p=>({...p,age:r.from}))).find(p=>p.age>=15&&arrivals.some(a=>a.age===p.age));assert.ok(fork,'this life answered a question at a review');
 const branch=relive(end,fork.pivot,fork.choice,true),arrival=JSON.parse(JSON.stringify(arrivals.find(a=>a.age===branch.age)));
 const chosen=forgetAfter(st,branch,end);assert.ok(chosen);
 assert.deepEqual(readPoints(st,end.seed).points[branch.age],arrival,'the arrival at '+branch.age+' is still unanswered');
 assert.deepEqual(pointAges(st,{...chosen,age:99}),arrivals.filter(a=>a.age<=branch.age).map(a=>a.age).reverse().concat(10));
 assert.equal(goBack(st,end,branch.age,()=>false),null,'a state the game refuses is not played');assert.equal(timesBack(st,end),0,'and is not counted');
});

test('persistent quota refusal preserves both stored values and does not spend a rewind',()=>{
 const start=born(),storage=box(),{s:end}=play(storage,start,first,20);
 const key='life-checkpoints-v1';
 storage.setItem(SAVE_KEY,JSON.stringify(end));
 const writer=saveSession(storage,validate),before=storage.getItem(key),oldSave=storage.getItem(SAVE_KEY);
 const prior=pointAges(storage,end);
 const set=storage.setItem;
 let writes=0;
 storage.setItem=()=>{writes++;throw new Error('quota');};
 storage.removeItem=()=>{writes++;throw new Error('quota');};
 for(const next of [goBack(storage,end,15,validate),forgetAfter(storage,start,end)]){
  assert.ok(next);
  assert.equal(writer.write(next),'unavailable');
  assert.equal(storage.getItem(key),before);
  assert.equal(storage.getItem(SAVE_KEY),oldSave);
  assert.deepEqual(pointAges(storage,writer.initial.life),prior);
  assert.equal(timesBack(storage,writer.initial.life),0);
 }
 assert.equal(writes,2,'only the active save is attempted');
 storage.setItem=set;
 assert.equal(writer.write(goBack(storage,end,15,validate)),'saved');
 const reloaded=saveSession(storage,validate).initial.life;
 assert.equal(reloaded.age,15);
 assert.equal(timesBack(storage,reloaded),1);
 assert.equal(goBack(storage,reloaded,20),null);
 const advanced=play(storage,reloaded,first,20).s;
 assert.equal(goBack(storage,{...advanced,stage:'recap'},20).age,20);
 assert.equal(timesBack(storage,advanced),1);
});

test('a newer tab keeps its save and checkpoint when the original tab attempts a rewind',()=>{
 const start=born(),storage=box(),{s:end}=play(storage,start,first,20);
 storage.setItem(SAVE_KEY,JSON.stringify(end));
 const stale=saveSession(storage,validate),other=saveSession(storage,validate);
 const branch=goBack(storage,end,15,validate);
 const newer={...end,progressAge:end.age};
 assert.equal(other.write(newer),'saved');
 assert.ok(keepPoint(storage,newer,true));
 const before=storage.getItem('life-checkpoints-v1'),active=storage.getItem(SAVE_KEY);
 assert.equal(stale.write(branch),'changed');
 assert.equal(storage.getItem('life-checkpoints-v1'),before);
 assert.equal(storage.getItem(SAVE_KEY),active);
});

test('a checkpoint written by another tab during a quota failure is never restored over',()=>{
 const storage=box(),start=born(),{s:end}=play(storage,start,first,20);
 const key='life-checkpoints-v1',newer=JSON.stringify({seed:999,backs:0,points:{}});
 storage.setItem(SAVE_KEY,JSON.stringify(end));
 const writer=saveSession(storage,validate),set=storage.setItem.bind(storage);
 storage.setItem=(name,value)=>{
  if(name===SAVE_KEY){set(key,newer);throw new Error('quota');}
  set(name,value);
 };
 assert.equal(writer.write(goBack(storage,end,15,validate)),'unavailable');
 assert.equal(storage.getItem(key),newer);
});

test('the scene memory a life began with is kept, so going back after a reload meets the same scenes',()=>{
 const pass=(met,start,storage)=>{setFamiliar(met);return play(storage,start,first);};
 const start={...born(31*7919+1981),novelty:true},st=box();setFamiliar(['flood_help','bully']);keepPoint(st,start,true,familiarIds());
 assert.deepEqual(metFor(st,start.seed),['flood_help','bully']);
 const one=pass(metFor(st,start.seed),start,st),scenes=x=>x.story.seen.map(e=>e.age+':'+e.id).join(' ');
 const point=goBack(st,one.s,one.arrivals[1].age);assert.deepEqual(metFor(st,start.seed),['flood_help','bully'],'going back keeps it');
 // After a reload the device remembers this life's own scenes too. Played with that memory the scenes can change; with the kept memory they do not.
 const same=pass(metFor(st,start.seed),point,box());assert.equal(scenes(same.s),scenes(one.s));
 let drift=0;for(let i=1;i<=40;i++){const b={...born(i*7919+1981),novelty:true},a=pass([],b,box()),again=pass(a.s.story.seen.map(e=>e.id),a.arrivals[1]??b,box());if(scenes(again.s)!==scenes(a.s))drift++;}
 assert.ok(drift>0,'without the kept memory some lives do drift, which is what this guards');setFamiliar([]);
 assert.equal(metFor(box(),1),null);
});

test('the ending offers the way back, in every language',()=>{
 const game=readFileSync(new URL('../../dist/course/game.js',import.meta.url),'utf8');
 for(const part of ["render();keepCurrentPoint(true,familiarIds());","render();keepCurrentPoint();focusChapter();","forgetAfter(store,detail,state)","goBack(store,state,age,validate)","const met=metFor(store,state.seed,state);if(met)setFamiliar(met);"])assert.ok(game.includes(part),part);
 for(const lang of ['th','zh-CN','ja','ko'])for(const key of ['Go back to age {n} and choose again →','Go back to another age','That review is no longer kept on this device.','You went back once in this life.','You went back {n} times in this life.']){const said=translate(key,lang);assert.notEqual(said,key);if(key.includes('{n}'))assert.ok(said.includes('{n}'));}
});

test('a corrupt kept point is dropped, not interrogated: every read tolerates it',()=>{
 // A legacy-shaped point with no seed used to throw inside encodeBirth, and
 // metFor runs unguarded at startup: one bad point bricked a valid save.
 const start=born(),st=box();keepPoint(st,start,true);
 const record=JSON.parse(st.getItem('life-checkpoints-v1'));
 record.points['99']={age:99,stage:'review',intake:{upbringing:'constrained',country:'th',sex:'female',attributes:{iq:0,craft:0,eq:0,physique:0,drive:0}}};
 st.setItem('life-checkpoints-v1',JSON.stringify(record));
 assert.deepEqual(pointAges(st,{...start,age:99}),[10],'the valid point survives its corrupt neighbour');
 assert.equal(timesBack(st,start),record.backs);
 assert.equal(metFor(st,start.seed,start),record.met);
 const onlyCorrupt=box();onlyCorrupt.setItem('life-checkpoints-v1',JSON.stringify({seed:start.seed,backs:2,met:null,points:{'10':record.points['99']}}));
 assert.deepEqual(pointAges(onlyCorrupt,{...start,age:99}),[]);
 assert.equal(timesBack(onlyCorrupt,start),2,'the count is kept even when no point is');
});

test('a legacy checkpoint record honors a cutoff across reload and safely opens new reviews',()=>{
 const start=born(),storage=box(),{s:end}=play(storage,start,first,20);
 const key='life-checkpoints-v1',legacy=readPoints(storage,start.seed);
 delete legacy.branchId;
 storage.setItem(key,JSON.stringify(legacy));
 const branch=goBack(storage,end,15,validate);
 assert.equal(typeof branch.checkpointBranch.id,'string');
 const reloaded=JSON.parse(JSON.stringify(branch));
 assert.equal(goBack(storage,reloaded,20),null);
 assert.equal(timesBack(storage,reloaded),1);
 assert.deepEqual(readPoints(storage,start.seed),{...legacy});
});

test('a late checkpoint from the same birth cannot reopen the abandoned future',()=>{
 const start=born(),storage=box(),{s:end,arrivals}=play(storage,start,first,25);
 const branch=goBack(storage,end,15,validate);
 assert.equal(goBack(storage,branch,20),null);
 keepPoint(storage,arrivals.at(-1));
 assert.equal(goBack(storage,branch,20),null);
 const advanced=play(storage,branch,first,20).s;
 assert.equal(goBack(storage,advanced,20).age,20);
 assert.equal(timesBack(storage,advanced),1);
});

test('storage that refuses reads, and a browser without crypto.getRandomValues, refuse cleanly',()=>{
 // goBack/forgetAfter read the shelf directly; a SecurityError there must be
 // a refusal (null), not a throw — every sibling read already degrades so.
 const denied={getItem(){throw new Error('SecurityError');},setItem(){},removeItem(){}};
 const start=born();
 assert.equal(goBack(denied,start,10),null);
 assert.equal(forgetAfter(denied,start),null);
 assert.deepEqual(pointAges(denied,start),[]);
 // The branch id only has to differ from the shelf's: without crypto the
 // rewind still prepares, with a Math.random id.
 const storage=box();keepPoint(storage,{...start,age:15});keepPoint(storage,{...start,age:20});
 const savedCrypto=globalThis.crypto;
 Object.defineProperty(globalThis,'crypto',{value:undefined,configurable:true});
 try{
  const branch=goBack(storage,{...start,age:25},15);
  assert.ok(branch,'a rewind still prepares without crypto');
  assert.equal(typeof branch.checkpointBranch.id,'string');
  assert.ok(branch.checkpointBranch.id.length>0);
 }finally{Object.defineProperty(globalThis,'crypto',{value:savedCrypto,configurable:true});}
});

test('one transient read failure while keeping a review loses nothing',()=>{
 // The read that loads the prior record fails once: that is not an empty
 // shelf, and overwriting from it used to delete every kept review.
 const at=age=>({seed:7,age,stage:'review',health:80,wellbeing:70,cash:0});
 const flaky={data:{},reads:0,failOnRead:-1,
  getItem(k){this.reads++;if(this.reads===this.failOnRead)throw new Error('SecurityError');return this.data[k]??null;},
  setItem(k,v){this.data[k]=String(v);},removeItem(k){delete this.data[k];}};
 keepPoint(flaky,at(10));keepPoint(flaky,at(15));keepPoint(flaky,at(20));
 const before=flaky.data['life-checkpoints-v1'];
 flaky.reads=0;flaky.failOnRead=1;
 assert.equal(keepPoint(flaky,at(25)),false,'a keep that could not read refuses');
 assert.equal(flaky.data['life-checkpoints-v1'],before,'the shelf is byte-identical');
 // And a verification read refused after a landed write prunes nothing.
 flaky.reads=0;flaky.failOnRead=3; // pre-check, load, then the post-write verify
 assert.equal(keepPoint(flaky,at(25)),true);
 assert.deepEqual(Object.keys(JSON.parse(flaky.data['life-checkpoints-v1']).points).map(Number).sort((a,b)=>a-b),[10,15,20,25]);
});

test('a stale tab cannot overwrite the shelf of the branch it does not live',()=>{
 const at=age=>({seed:7,age,stage:'review',health:80,wellbeing:70,cash:0});
 const storage=box();keepPoint(storage,at(15));keepPoint(storage,at(20));
 const branch=goBack(storage,at(25),15);assert.ok(branch);
 const branched20={...branch,age:20,stage:'review'};
 assert.equal(keepPoint(storage,branched20),true,'the branch keeps its own reviews');
 assert.equal(keepPoint(storage,at(25)),false,'the pre-branch tab is refused');
 assert.equal(goBack(storage,branched20,20)?.age,20,'the branch review survives the stale tab');
 assert.equal(timesBack(storage,branched20),1);
});

test('a fresh keep inside a branch carries the branch back-count, not zero',()=>{
 // Turning-point restore keeps a point fresh inside the branched life; the
 // shelf is then tagged with the branch id, so the save-side backs override
 // never fires — the count must come from the branch itself.
 const at=age=>({seed:7,age,stage:'review',health:80,wellbeing:70,cash:0});
 const storage=box();keepPoint(storage,at(15));keepPoint(storage,at(20));
 const first=goBack(storage,at(25),15);
 keepPoint(storage,{...first,age:20});
 const second=goBack(storage,{...first,age:20},15);
 assert.equal(second.checkpointBranch.backs,2);
 keepPoint(storage,{...second,age:15},true);
 assert.equal(timesBack(storage,second),2);
});
