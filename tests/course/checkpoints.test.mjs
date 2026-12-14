// Going back: every review of a life is kept exactly as it stood, and returning to one replays the same luck.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {newLife,begin,live,configureLife,rand,validate} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter,setFamiliar,familiarIds} from '../../dist/course/encounters.js';
import {relive} from '../../dist/course/life-reading.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {keepPoint,forgetAfter,metFor,pointAges,goBack,timesBack,readPoints} from '../../dist/course/checkpoints.js';
import {translate} from '../../dist/course/i18n.js';

const box=(limit=Infinity)=>{const m=new Map();return {limit,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){if(v.length>this.limit)throw new Error('quota');m.set(k,v);},removeItem:k=>m.delete(k)};};
// One life, played by a rule: `pick` chooses among the open answers.
const settle=(s,pick)=>{for(let n=0;n<12;n++){const list=pendingPivots(s);if(!list.length)break;const q=list[0],open=openOptions(q,s),next=applyPivot(s,q,open[pick(open.length,'p'+q.id,s)].id);if(next===s)break;s=next;}
 if(s.story?.pending){const e=encounterById(s.story.pending.id),open=e.options.filter(o=>choiceAvailable(s,o)),list=open.length?open:e.options;s=resolveEncounter(s,list[pick(list.length,'e'+e.id,s)].id,.5);}return s;};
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
 const point=goBack(st,end,age);assert.deepEqual(point,JSON.parse(JSON.stringify(arrivals[2])));
 assert.equal(timesBack(st,end),1);assert.deepEqual(pointAges(st,{...end,age:99}),arrivals.filter(a=>a.age<=age).map(a=>a.age).reverse().concat(10),'the years after it have not happened yet');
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
 goBack(st,end,arrivals[3].age);goBack(st,end,arrivals[1].age);assert.equal(timesBack(st,end),2);
 assert.equal(goBack(st,end,arrivals[3].age),null,'a later review was dropped by going further back');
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
 assert.equal(goBack(tight,s,10),null);assert.equal(timesBack(tight,s),0);assert.deepEqual(pointAges(tight,{...s,age:99}),[dry[0].age,10]);
});

test('a what-if that resumes at an answered review keeps that review as it arrived, and forgets what came after',()=>{
 const st=box(),start=born();keepPoint(st,start,true);const {s:end,arrivals}=play(st,start,first);
 const fork=end.history.flatMap(r=>(r.pivots??[]).map(p=>({...p,age:r.from}))).find(p=>p.age>=15&&arrivals.some(a=>a.age===p.age));assert.ok(fork,'this life answered a question at a review');
 const branch=relive(end,fork.pivot,fork.choice,true),arrival=JSON.parse(JSON.stringify(arrivals.find(a=>a.age===branch.age)));
 assert.equal(forgetAfter(st,branch),true);
 assert.deepEqual(readPoints(st,end.seed).points[branch.age],arrival,'the arrival at '+branch.age+' is still unanswered');
 assert.deepEqual(pointAges(st,{...end,age:99}),arrivals.filter(a=>a.age<=branch.age).map(a=>a.age).reverse().concat(10));
 assert.equal(goBack(st,end,branch.age,()=>false),null,'a state the game refuses is not played');assert.equal(timesBack(st,end),0,'and is not counted');
});

test('branching refuses a denied checkpoint deletion and can retry without losing the later review',()=>{
 const start=born(),st=box(),later=play(box(),start,first,20).arrivals.at(-1);
 keepPoint(st,later,true);
 const remove=st.removeItem;
 st.removeItem=()=>{throw new Error('denied');};
 let attempted=false;
 const commit=()=>{attempted=true;return true;};
 assert.equal(forgetAfter(st,start,commit),false);
 assert.equal(attempted,false);
 assert.deepEqual(Object.keys(readPoints(st,start.seed).points),['20']);
 st.removeItem=remove;
 assert.equal(forgetAfter(st,start,commit),true);
 assert.equal(attempted,true);
 assert.deepEqual(readPoints(st,start.seed).points,{});
});

test('a failed active save restores the earlier checkpoint record for both branch controls',()=>{
 const start=born(),st=box(),{s:end}=play(st,start,first,20);
 const before=readPoints(st,start.seed);
 assert.equal(forgetAfter(st,start,()=>false),false);
 assert.deepEqual(readPoints(st,start.seed),before);
 assert.equal(goBack(st,end,15,validate,()=>false),null);
 assert.deepEqual(readPoints(st,start.seed),before);
});

test('failed branch rollback preserves a checkpoint from another tab',()=>{
 const start=born(),storage=box(),{s:end}=play(storage,start,first,20);
 const get=storage.getItem;
 const newer=JSON.stringify({seed:999,backs:0,met:null,points:{}});
 let reads=0;
 storage.getItem=key=>{
  if(++reads===3)storage.setItem(key,newer);
  return get(key);
 };
 assert.equal(goBack(storage,end,15,validate,()=>false),null);
 assert.equal(get('life-checkpoints-v1'),newer);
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
 for(const part of ["render();keepPoint(store,state,true,familiarIds());","render();keepPoint(store,state);focusChapter();","forgetAfter(store,detail,()=>commit(detail))","goBack(store,state,age,validate,point=>","const met=metFor(store,state.seed,state);if(met)setFamiliar(met);"])assert.ok(game.includes(part),part);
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

test('a refused branch whose restore is refused by quota does not lose the kept reviews',()=>{
 // The truncated write succeeds, the commit is refused, and putting the old
 // record back is refused once too. The branch must degrade (earliest reviews
 // dropped first), not leave the truncated record with a spent back-count.
 const flaky=()=>{let calls=0;const st={data:{},armed:false,
  getItem(k){return this.data[k]??null;},
  setItem(k,v){calls++;if(this.armed&&calls===2)throw new Error('quota');this.data[k]=String(v);},
  removeItem(k){delete this.data[k];},arm(){calls=0;this.armed=true;}};return st;};
 const at=age=>({seed:7,age,stage:'review',health:80,wellbeing:70,cash:0});
 const st=flaky();keepPoint(st,at(15));keepPoint(st,at(20));st.arm();
 assert.equal(goBack(st,{seed:7,age:25,stage:'review'},15,()=>true,()=>false),null);
 st.armed=false;
 let record=JSON.parse(st.data['life-checkpoints-v1']);
 assert.deepEqual(Object.keys(record.points).map(Number).sort((a,b)=>a-b),[15,20],'both kept reviews survive');
 assert.equal(record.backs,0,'a refused branch spends no way back');
 // The same shape when the only kept review sits after the new branch point:
 // forgetAfter removes the record, the restore is refused once, then fits.
 const solo=flaky();keepPoint(solo,at(10));solo.arm();
 assert.equal(forgetAfter(solo,{seed:7,age:5,stage:'review'},()=>false),false);
 solo.armed=false;
 record=JSON.parse(solo.data['life-checkpoints-v1']);
 assert.deepEqual(Object.keys(record.points).map(Number),[10],'the sole kept review is restored');
});
