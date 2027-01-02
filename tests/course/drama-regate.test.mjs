import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate,begin,configureLife,live,newLife} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {directorDueId,directorSchedule} from '../../dist/course/life-tragedies.js';
import {chapterPlans} from '../../dist/course/chapter-play.js';
import {recoveryChance,recoveryDue} from '../../dist/course/life-drama.js';

const saves=[
 ['old D2 at 60','old-d2-60-d_partner.json','d_partner'],
 ['old D4 at 60','old-d4-60-d_limb.json','d_limb'],
 ['old M5 at 70','old-m5-70-d_loved.json','d_loved']
];

test('v2 checkpoints at 45, 50 and 60 still open',()=>{
 for(const file of ['v2-d4-45.json','v2-m3-50.json','v2-m6-60.json']){
  const life=JSON.parse(readFileSync(new URL('../fixtures/'+file,import.meta.url)));
  assert.equal(validate(life),true,file+' '+life.age+' '+life.story?.pending?.id);
 }
});

test('old mid-life saves with a pending Director scene still open',()=>{
 for(const [name,file,pending] of saves){
  const life=JSON.parse(readFileSync(new URL('../fixtures/'+file,import.meta.url)));
  assert.equal(life.story.pending.id,pending,name);
  assert.equal(validate(life),true,name+' due '+directorDueId(life));
 }
});

function play(seed){
 let s=begin(configureLife(newLife(seed),{birthYear:1981,class:'working_class',sex:'female'}));
 const settle=()=>{
  for(const p of pendingPivots(s)){const o=openOptions(p,s);s=applyPivot(s,p,o[0].id);}
  while(s.story?.pending){const e=encounterById(s.story.pending.id),os=e.options.filter(o=>choiceAvailable(s,o));s=resolveEncounter(s,(os[0]??e.options[0]).id,.35);}
 };
 settle();
 const beats=[];
 while(s.stage==='review'&&s.age<80){
  const plans=chapterPlans(s);if(plans[0])s={...s,effort:plans[0].effort,profile:plans[0].profile,chapterChoiceAge:s.age};
  const n=live(s);if(n===s)break;s=n;settle();
  assert.ok(validate(JSON.parse(JSON.stringify(s))),'age '+s.age);
 }
 beats.push(...s.story.seen.filter(e=>/^d_/.test(e.id)).map(e=>e.age+':'+e.id));
 return s;
}

test('each Director slot plays at most one beat, and a fall gets a way back',()=>{
 let recovered=0,falls=0;
 for(let seed=3;seed<=18;seed++){
  const s=play(seed*29);
  const schedule=directorSchedule(s.seed,s.intake.class,1981);
  const slots=Object.keys(schedule).map(Number).sort((a,b)=>a-b);
  const arc=s.story.seen.filter(e=>encounterById(e.id)?.arcBeat&&e.id!=='d_reckon');
  const claimed=new Set();
  for(const at of slots){
   const scheduled=arc.filter(e=>!claimed.has(e)&&e.id===schedule[at]);
   const mine=scheduled.length?scheduled:arc.filter(e=>!claimed.has(e)&&e.age>=at&&e.age<=at+5&&!slots.some(other=>other!==at&&schedule[other]===e.id));
   assert.ok(mine.length<=1,'seed '+seed+' slot '+at+' '+mine.map(e=>e.id).join(','));
   for(const e of mine)claimed.add(e);
  }
  assert.ok(arc.every(e=>claimed.has(e)),'seed '+seed+' extra '+arc.filter(e=>!claimed.has(e)).map(e=>e.age+':'+e.id).join(','));
  const rows=s.history.filter(r=>r.age>=20);
  for(let i=1;i<rows.length;i++){
   if(rows[i-1].wellbeing-rows[i].wellbeing<15&&rows[i-1].health-rows[i].health<15)continue;
   falls++;
   const later=s.story.seen.some(e=>/^d_recover|^d_upswing/.test(e.id)&&e.age>=rows[i].age&&e.age<=rows[i].age+10);
   const rose=rows.slice(i+1,i+3).some(r=>r.wellbeing>=rows[i].wellbeing+15||r.health>=rows[i].health+15);
   const ended=s.stage!=='review'&&s.age<=rows[i].age+5;
   if(later||rose||ended)recovered++;
  }
 }
 assert.ok(falls===0||recovered>=Math.ceil(falls*.8),'recoveries '+recovered+'/'+falls);
 assert.ok(recoveryChance(begin(configureLife(newLife(4),{birthYear:1981})))>=0);
 assert.equal(typeof recoveryDue,'function');
});
