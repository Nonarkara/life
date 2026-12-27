// A scene may only speak of people and events this life has, and a chapter's story is told, not filed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newLife,configureLife,begin,live,validate,flagsOf} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter,ENCOUNTERS} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {siblingsOf,siblingList,raisedByGrandmother} from '../../dist/course/birth-order.js';
import {familyRecord} from '../../dist/course/family-record.js';
import {chapterStory} from '../../dist/course/recap.js';
import {hasPartner,namePartner,questionFor} from '../../dist/course/people.js';
import {pivotById} from '../../dist/course/pivots.js';

const YEARS=[1949,1955,1970,1975,1981,1990,1997,2000];
// Walk many lives once; every test below reads the same walk.
const offers=[],chapters=[];
for(let i=1;i<=900;i++){
 let s=begin(configureLife(newLife(i*7919+13),{birthYear:YEARS[i%8],...(i%2?{class:'low_class'}:{})}));
 for(let g=0;s.stage==='review'&&g<200;g++){
  const pending=s.story?.pending;
  if(pending){
   offers.push([pending.id,s]);const scene=encounterById(pending.id),open=scene.options.filter(o=>choiceAvailable(s,o));
   const stay=pending.id==='b_left_behind'&&i%3?open.find(o=>o.id==='stay'):null;
   s=resolveEncounter(s,(stay??open[(i*31+g)%open.length]).id,.05);continue;
  }
  const p=pendingPivots(s)[0];if(p){const open=openOptions(p,s);s=applyPivot(s,p,open[(i+g)%open.length].id);continue;}
  const next=live(s);if(next.age===s.age)break;s=next;chapters.push([s.history.at(-1),s]);
 }
 if(i%30===0)assert.ok(validate(JSON.parse(JSON.stringify(s))),'life '+i+' still loads');
}
test('the birth card and the persona panel count the same brothers and sisters',()=>{
 for(let i=1;i<=200;i++){const s=begin(configureLife(newLife(i*31),{birthYear:YEARS[i%8]}));
  assert.equal(familyRecord(s).sibCount,siblingsOf(s).total-1);
  assert.equal(siblingList(s).filter(x=>x.older).length,siblingsOf(s).order-1);}
});
test('no scene names a relative this life does not have',()=>{
 const introduces=new Set(['r_isan_daughter_2','r_rice_debt_2','r_rice_debt_4','care_returns','love','teen_boundaries','teen_parenthood']);
 let checked=0;
 for(const [id,s] of offers){
  const e=encounterById(id),said=e.title+' '+e.prompt;if(introduces.has(id))continue;
  if(/\byour (older |younger )?brother\b(?!-in-law)/i.test(said)){checked++;assert.ok(siblingList(s).some(x=>x.male),id);}
  if(/\byour (older |younger )?sister\b(?!-in-law)/i.test(said)){checked++;assert.ok(siblingList(s).some(x=>!x.male),id);}
  if(/\byour (son|daughter|child|children|grandchild)\b/i.test(said)){checked++;assert.notEqual(flagsOf(s).parent,undefined,id);}
  if(/\byour partner\b|\{partner\}/i.test(said)){checked++;assert.ok(hasPartner(s),id);}
  if(id==='b_left_behind'){checked++;assert.ok(siblingsOf(s).total>1);}
 }
 assert.ok(checked>300,'enough scenes to mean something: '+checked);
});
test('no choice, outcome or late question assumes a child or a partner either',()=>{
 const child=/\byour (?:own )?(?:(?:grand)?(?:sons?|daughters?|child|children)|kids?)\b(?!-in-law)/i,partner=/\byour (?:partner|wife|husband|spouse)\b/i;
 let checked=0;
 for(const [id,s] of offers){if(id.startsWith('r_')||['l_early_family','care_returns','teen_parenthood','teen_boundaries','love'].includes(id))continue;
  const e=encounterById(id),all=[e.title,e.prompt,...e.options.flatMap(o=>[o.label,o.outcome,...(o.later??[]).map(l=>l.text)])].join(' ');
  if(child.test(all)){checked++;assert.notEqual(flagsOf(s).parent,undefined,id);}
  if(partner.test(all)){checked++;assert.ok(hasPartner(s),id);}
 }
 assert.ok(checked>0);
 assert.ok(offers.some(([id])=>id==='b_allowance'),'old age still has its allowance');
 assert.doesNotMatch(JSON.stringify(pivotById('empty-house')),/your (own )?children/i);
});
test('the grandmother who raised you is not "a grandparent"',()=>{
 const own=offers.filter(([id])=>id==='m_grandmother'),other=offers.filter(([id])=>id==='m_grandparent');
 assert.ok(own.length>0&&other.length>0);
 assert.ok(own.every(([,s])=>raisedByGrandmother(s)));assert.ok(other.every(([,s])=>!raisedByGrandmother(s)));
});
test('the shooting claims no testimony the player never gave',()=>{
 assert.doesNotMatch(ENCOUNTERS.find(e=>e.id==='d_attack').prompt,/evidence|last year/);
});
test('a clerk can face the college loan without being given a teaching career',()=>{
 const run=929;
 let state=begin(configureLife(newLife(run*7919+13),{birthYear:1970,class:'bureaucratic_class'}));
 for(let step=0;step<120&&state.stage==='review';step++){
  const pending=state.story.pending;
  if(pending?.id==='b_teacher_coop')break;
  if(pending){
   const options=encounterById(pending.id).options.filter(o=>choiceAvailable(state,o));
   state=resolveEncounter(state,options[(run+step)%options.length].id,.05);
   continue;
  }
  const pivot=pendingPivots(state)[0];
  if(pivot){
   const options=openOptions(pivot,state);
   state=applyPivot(state,pivot,options[(run+step)%options.length].id);
   continue;
  }
  state=live(state);
 }
 assert.equal(state.age,35);
 assert.ok(state.story.seen.some(r=>r.id==='r_actor_1'&&r.choice==='clerk'));
 assert.equal(state.story.pending?.id,'b_teacher_coop');
 const scene=encounterById(state.story.pending.id);
 assert.match(scene.prompt,/two guarantors/);
 assert.doesNotMatch(scene.title+' '+scene.prompt,/teacher|staff room/i);
 const saved=JSON.parse(JSON.stringify(state));
 assert.ok(validate(saved),'a life with a pending loan still loads');
 const expected=[['no',0],['sign',80000]];
 for(const [id,cash] of expected){
  const result=resolveEncounter(saved,id,.05);
  assert.equal(result.story.seen.at(-1).choice,id);
  assert.equal(result.story.seen.at(-1).effects.cash,cash);
  assert.equal(result.finance.available-saved.finance.available,cash);
 }
});
test('a new delivery route and a watch purchase do not invent decades of work',()=>{
 const delivery=encounterById('b_south_market');
 const watch=encounterById('g_rolex');
 assert.match(delivery.prompt,/offered you the Tuesday dried-fish run/);
 assert.doesNotMatch(delivery.prompt+' '+watch.prompt,/twenty years/);
 assert.deepEqual(delivery.options.map(({id,cash})=>[id,cash]).sort(),[
  ['go',12000],['meet',2000],['stop',-18000],
 ]);
});
test('a partner with a name is called by it, and someone alone is not given one',()=>{
 const at25={...begin(configureLife(newLife(2),{birthYear:1981})),age:25},paired=applyPivot({...at25,story:{...at25.story,pending:null}},pivotById('partner-choice'),'your-own');
 const name=paired.story.people.partner;
 assert.ok(paired.pivots.at(-1).note.includes(name));
 assert.ok(questionFor(pivotById('parent-ill'),paired).context.startsWith(name));
 assert.equal(namePartner('Share it with your partner',paired),'Share it with '+name);
 assert.doesNotMatch(questionFor(pivotById('parent-ill'),at25).context,/partner/i);
 assert.doesNotMatch(questionFor(pivotById('house-travel'),at25).prompt,/partner/i);
 assert.ok(!openOptions(pivotById('parent-ill'),at25).some(o=>o.id==='split'));
});
test('every chapter has a story, short, led by what an earlier choice brought back',()=>{
 let answered=0;
 for(const [row] of chapters){
  const lines=chapterStory(row);
  assert.ok(lines.length>=1&&lines.length<=3,'lines '+lines.length);assert.ok(lines.join(' ').length<520,lines.join(' '));
  assert.equal(new Set(lines).size,lines.length);
  assert.doesNotMatch(lines.join(' '),/\d\. \d+%/,'a decimal stays whole');
  if(row.consequences?.length){answered++;assert.equal(lines[0],row.consequences[0].text);}
  for(const e of row.events??[])if(e.origin==='life')assert.ok(!lines.some(l=>l.includes(e.text)),'a moment with its own card is not told twice');
 }
 assert.ok(answered>50);
});
test('every translation in the packs comes from the source rows, so regenerating them loses nothing',async()=>{
 const {phrases}=await import('../../dist/course/translations.js');
 for(const [i,lang] of ['th','zh-CN','ja','ko'].entries()){
  // The Thai pack is its source rows with the years counted in พ.ศ. (scripts/thai-years.mjs).
  const {thaiYears}=await import('../../scripts/thai-years.mjs');
  const source=new Map(phrases.filter(r=>r[i+1]&&r[i+1]!==r[0]).map(r=>[r[0],lang==='th'?thaiYears(r[i+1]):r[i+1]]));
  const pack=(await import(`../../dist/course/translations-${lang}.js`)).default;
  assert.deepEqual([...pack].filter(([k,v])=>source.get(k)!==v).map(([k])=>k),[],lang+': add the row to a *-copy.js file, then run split-translations.mjs');
  assert.equal(pack.size,source.size,lang);
 }
});
