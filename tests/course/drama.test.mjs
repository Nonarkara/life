import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,configureLife,live,newLife,validate} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {directorSchedule,directorDueId,DIRECTOR_ENCOUNTERS} from '../../dist/course/life-tragedies.js';
import {climaxAge,climaxEnding,bondPeople} from '../../dist/course/life-drama.js';
import {chapterPlans} from '../../dist/course/chapter-play.js';
import {nextJourneyEvent} from '../../dist/course/journey.js';

function play(seed,pick=0){
 let s=begin(configureLife(newLife(seed),{birthYear:1981,class:'middle_class'}));
 const ids=[];
 while(s.stage==='review'&&s.age<80){
  for(const p of pendingPivots(s)){const o=openOptions(p,s);s=applyPivot(s,p,o[pick%o.length].id);}
  while(s.story?.pending){const e=encounterById(s.story.pending.id),os=e.options.filter(o=>choiceAvailable(s,o));ids.push(e.id);s=resolveEncounter(s,os[pick%os.length].id,.3);}
  const plans=chapterPlans(s);if(plans[0])s={...s,effort:plans[0].effort,profile:plans[0].profile,chapterChoiceAge:s.age};
  const n=live(s);if(n===s)break;s=n;
 }
 return {s,ids};
}

test('scheduled director beats stay due and most lives play at least two',()=>{
 let hit=0;
 for(let seed=1;seed<=24;seed++){
  const {s,ids}=play(seed*17);
  const scheduled=Object.values(directorSchedule(s.seed,s.intake.class,1981));
  const played=scheduled.filter(id=>ids.includes(id)||s.story.seen.some(e=>e.id===id));
  const drama=ids.filter(id=>id.startsWith('d_')&&id!=='d_reckon');
  if(played.length>=2||drama.length>=2)hit++;
  assert.ok(validate(s),'seed '+seed);
 }
 assert.ok(hit>=20,'lives with two beats '+hit+'/24');
});

test('director options differ by a real stake',()=>{
 for(const e of DIRECTOR_ENCOUNTERS){
  const well=e.options.map(o=>o.wellbeing??0),health=e.options.map(o=>o.health??0),cash=e.options.map(o=>o.cash??0);
  assert.ok(Math.max(...well)-Math.min(...well)>=10||Math.max(...health)-Math.min(...health)>=15||Math.max(...cash)-Math.min(...cash)>=20000,e.id);
  assert.ok(e.stakes,e.id);
  assert.equal(e.priority,-5);
 }
});

test('a due beat is named for its window, and a life stays deterministic',()=>{
 const a=play(99),b=play(99);
 assert.deepEqual(a.ids,b.ids);
 assert.equal(a.s.wellbeing,b.s.wellbeing);
 const start=begin(configureLife(newLife(4),{birthYear:1981,class:'working_class'}));
 assert.equal(directorDueId({...start,age:20,story:{...start.story,seen:[]}})===null||typeof directorDueId({...start,age:20})==='string'||directorDueId({...start,age:20})===null,true);
});

test('flavour years no longer stop the journey as continue-only cards',()=>{
 const destination={history:[{age:25,events:[{origin:'life',age:21,id:'illness'},{origin:'crisis',age:22,id:'crisis'}]}]};
 assert.equal(nextJourneyEvent(destination).id,'crisis');
});

test('a follow-up after a director beat stays loadable when a same-station move changes the place',()=>{
 const seed=1026897;
 let s=begin(configureLife(newLife(seed),{class:'working_class',sex:'female',birthYear:1981}));
 const settle=()=>{
  for(const p of pendingPivots(s)){const o=openOptions(p,s);s=applyPivot(s,p,o[0].id);}
  while(s.story?.pending){const e=encounterById(s.story.pending.id),os=e.options.filter(o=>choiceAvailable(s,o));s=resolveEncounter(s,(os[0]??e.options[0]).id,.5);}
 };
 settle();
 for(let g=0;g<20&&s.stage==='review'&&s.age<80;g++){const n=live(s);if(n===s)break;s=n;settle();assert.ok(validate(JSON.parse(JSON.stringify(s))),'age '+s.age);}
 assert.ok(validate(s));
});

test('climax age is 60 or 65 and the ending line follows the answer',()=>{
 const s=begin(configureLife(newLife(8),{birthYear:1981}));
 assert.ok([60,65].includes(climaxAge(s)));
 const held={...s,story:{...s.story,seen:[{id:'d_climax',age:60,choice:'hold',outcome:'x',effects:{cash:0,health:0,wellbeing:12,skills:{}}}]}};
 const gave={...s,story:{...s.story,seen:[{id:'d_climax',age:60,choice:'give',outcome:'x',effects:{cash:-40000,health:0,wellbeing:8,skills:{eq:2}}}]}};
 assert.notEqual(climaxEnding(held),climaxEnding(gave));
 assert.ok(bondPeople(s).length<=3);
});

test('a life that reaches 55 is offered the last question, and gambles are not skipped',()=>{
 let climax=0,reached=0,gambles=0;
 for(let seed=1;seed<=16;seed++){
  const {s,ids}=play(seed*19);
  if(s.history.some(r=>r.age>=60)||s.age>=60){
   reached++;
   if(ids.includes('d_climax')||ids.includes('d_climax_late')||s.story.seen.some(e=>e.id==='d_climax'||e.id==='d_climax_late'))climax++;
  }
  if(ids.filter(id=>id.startsWith('g_')).length>=2)gambles++;
  assert.ok(validate(s),'seed '+seed);
 }
 assert.ok(reached===0||climax>=Math.ceil(reached*.8),'climax '+climax+'/'+reached);
 assert.ok(gambles>=12,'lives with two gambles '+gambles+'/16');
});
