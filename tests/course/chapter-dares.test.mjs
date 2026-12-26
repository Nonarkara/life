import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,configureLife,live,newLife,validate} from '../../dist/course/sim.js';
import {applyPivot,locksFor,openOptions,pendingPivots} from '../../dist/course/pivots.js';
import {ENCOUNTERS,encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {chapterPlans} from '../../dist/course/chapter-play.js';
import {DARES,DARE_BROKEN,DARE_KEPT,dareAt,dareOnPlan,dareTally,dealtDares,takeDare} from '../../dist/course/chapter-dares.js';
import {destinations,planPlace,routine,routineContext} from '../../dist/course/routines.js';
import {actionSymbol} from '../../dist/course/choice-symbols.js';
import {plateForEncounter} from '../../dist/course/encounter-plate.js';
import {rand} from '../../dist/course/rand.js';

function play(seed,visit,take=true){
 let s=begin(configureLife(newLife(seed),{birthYear:1950+seed%50}));
 for(let i=0;i<200&&s.stage==='review';i++){
  const r=k=>rand(seed,i,k),p=pendingPivots(s)[0];
  if(p){const o=openOptions(p,s);if(o.length){s=applyPivot(s,p,o[Math.floor(r('p')*o.length)].id);continue;}}
  const e=encounterById(s.story.pending?.id);
  if(e){const o=e.options.filter(o=>choiceAvailable(s,o));s=resolveEncounter(s,o[Math.floor(r('e')*o.length)].id,.2);continue;}
  const plans=chapterPlans(s),plan=plans[Math.floor(r('plan')*plans.length)];
  if(plan)s={...s,effort:plan.effort,profile:plan.profile,chapterChoiceAge:s.age};
  if(take){const d=dealtDares(s);if(d.length)s=takeDare(s,d[Math.floor(r('d')*d.length)]);}
  const before=s;s=live(s);visit?.(before,s);if(s===before)break;
 }
 return s;
}
test('two dares are dealt, the same two each time, and at most one is settled by the plan alone',()=>{
 for(let seed=1;seed<=40;seed++)play(seed,b=>{const d=dealtDares(b);if(b.age<10)return assert.equal(d.length,0);assert.ok(d.length<=2);assert.deepEqual(d,dealtDares(b));assert.ok(d.filter(id=>DARES[id].plan).length<=1);});
});
test('a dare can be put down again, and only a dealt one can be taken',()=>{
 let b=null;play(3,x=>{if(x.age===25)b=x;},false);const [id]=dealtDares(b),taken=takeDare(b,id);
 assert.equal(dareAt(taken).id,id);assert.equal(dareAt(takeDare(taken,id)),null);
 const other=Object.keys(DARES).find(x=>!dealtDares(b).includes(x));assert.equal(takeDare(b,other),b);
});
test('taking a dare changes wellbeing by exactly its stake and nothing else about the years',()=>{
 let seen=0;for(let seed=1;seed<=30;seed++)play(seed,b=>{const d=dealtDares(b);if(!d.length)return;const plain=live(b),dared=live(takeDare(b,d[0])),dare=dareAt(dared,b.age);if(dared.stage!=='review')return;
  const n=dare.kept?DARE_KEPT:DARE_BROKEN,row=dared.history.at(-1),was=plain.history.at(-1);seen++;
  assert.equal(row.wellbeing,Math.max(0,Math.min(100,was.wellbeing+n)));assert.deepEqual(row.dare,{id:d[0],kept:dare.kept});assert.equal(row.health,was.health);assert.deepEqual(dared.skills,plain.skills);},false);
 assert.ok(seen>100);
});
test('a dare about the plan is never one an offered plan already gives, and a changed plan can always do it',()=>{
 let seen=0;for(let seed=1;seed<=60;seed++)play(seed,b=>{for(const id of dealtDares(b).filter(id=>DARES[id].plan&&id!=='road')){seen++;
  for(const p of chapterPlans(b))assert.ok(!DARES[id].met(b,b,{effort:p.effort}),`${id} is free with ${p.id}`);
  const all={physique:0,iq:0,eq:0,craft:0,drive:0},locks=locksFor(b),used=Object.values(locks).reduce((a,n)=>a+n,0);
  assert.ok(Object.keys(all).some(k=>DARES[id].met(b,b,{effort:{...all,...locks,[k]:(locks[k]??0)+10-used}})),`${id} can be done`);}});
 assert.ok(seen>50);
});
test('what the plan promises before the years is what the verdict says after them',()=>{
 let seen=0;for(let seed=1;seed<=60;seed++)play(seed,(b,a)=>{const said=dareOnPlan(b),d=dareAt(a,b.age);if(said===null||d?.kept===undefined)return;seen++;assert.equal(d.kept,said,DARES[d.id].label);});
 assert.ok(seen>50);
});
test('a dare is neither a gift nor a trap: played without aiming, some are kept and some are not',()=>{
 const n={};for(let seed=1;seed<=120;seed++)play(seed,(b,a)=>{const d=dareAt(a,b.age);if(d?.kept===undefined)return;(n[d.id]??=[0,0])[0]+=d.kept;n[d.id][1]++;});
 for(const [id,[k,all]] of Object.entries(n))if(all>=60&&!DARES[id].plan&&!['smoke','clear'].includes(id))assert.ok(k/all>.12&&k/all<.8,`${id} ${k}/${all}`);
});
test('lives with dares, and old lives without them, are both valid saves; a forged one is not',()=>{
 const s=play(9),old=play(9,null,false);
 assert.ok(validate(JSON.parse(JSON.stringify(s))));assert.ok(validate(JSON.parse(JSON.stringify(old))));assert.equal(dareTally(old).taken,0);assert.ok(dareTally(s).taken>0);
 assert.ok(!validate({...s,dares:[{age:25,id:'no-such-dare'}]}));assert.ok(!validate({...s,dares:[{age:25,id:'body'},{age:25,id:'mind'}]}));
});
test('choosing a plan sends the person to the place it is lived, and only at that review',()=>{
 let b=null;play(3,x=>{if(x.age===30)b=x;},false);
 const s={...b,chapterChoiceAge:30,profile:{...b.profile,priority:'community'}};
 assert.equal(planPlace(s),'market');assert.ok(destinations[planPlace(s)]);assert.equal(planPlace({...s,chapterChoiceAge:25}),null);
 const at=routine('player',30,24,null,{...routineContext(s,30),recovering:false}),idle=routine('player',30,24,null,{...routineContext({...s,chapterChoiceAge:25},30),recovering:false});
 assert.notDeepEqual([at.x,at.y],[idle.x,idle.y]);
});
test('a bill nobody could foresee is not printed on the choice, and never closes it',()=>{
 const hidden=ENCOUNTERS.flatMap(e=>e.options.filter(o=>o.aftermath).map(o=>[e,o]));assert.ok(hidden.length>=2);
 let b=null;play(3,x=>{if(x.age===30)b=x;},false);
 const poor={...b,finance:{...b.finance,available:100,reserve:0}};
 for(const [,o] of hidden){assert.ok(o.cash<0);assert.ok(choiceAvailable(poor,o));}
 const [e,o]=hidden[0],after=resolveEncounter({...poor,story:{...poor.story,pending:{id:e.id,age:poor.age}}},o.id,.2);
 assert.ok(after.story.seen.some(x=>x.id===e.id&&x.choice===o.id));assert.ok(after.finance.available>=0);
});
test('a painting stands only beside a scene it was paired with',()=>{
 assert.equal(plateForEncounter({age:30},encounterById('w1_gold')),null,'a gold necklace is not a bicycle workshop');
 assert.equal(plateForEncounter({age:10},{id:'village-buffalo'}),null,'a buffalo is not a hospital ward');
 assert.equal(plateForEncounter({age:30},{id:'x_work',category:'work',title:'A letter',prompt:'Your friend wants to talk about money.'}),null);
 assert.equal(plateForEncounter({age:30},encounterById('b_drunk_keys')),'street-night');
});
test('choice symbols say what the hand does, and an unknown action has none',()=>{
 assert.equal(actionSymbol({label:'Sign the form'}),'agreement');assert.equal(actionSymbol({label:'Wait one more year'}),'clock');assert.equal(actionSymbol({label:'Purple'}),null);
});
