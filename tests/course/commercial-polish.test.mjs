import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isSfxEnabled,setSfxEnabled,playSfx} from '../../dist/course/sfx.js';
import {CANONICAL_LIVES} from '../../dist/course/canonical-lives.js';
import {translate} from '../../dist/course/i18n.js';
import {recordAlmanac} from '../../dist/course/almanac.js';
import {newLife,configureLife,begin} from '../../dist/course/sim.js';
import {activeGoals,canChooseGoals,dealtGoals,setGoals,scoreLife} from '../../dist/course/life-collection.js';
import {ENCOUNTERS} from '../../dist/course/encounters.js';
import {encounterCategory,questionCategory,QUESTION_CATEGORIES} from '../../dist/course/choice-symbols.js';
import {LIFE_EVENTS,enableLifeEvents,periodLifeEvents} from '../../dist/course/life-events.js';
import {lifeArc} from '../../dist/course/life-verdict.js';

function memoryStorage(){
 const map=new Map();
 return {getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
}

test('procedural sfx respects user toggle and fails gracefully without Web Audio',()=>{
 const store=memoryStorage();
 assert.equal(isSfxEnabled(store),true);
 setSfxEnabled(false,store);
 assert.equal(isSfxEnabled(store),false);
 assert.equal(playSfx('card',{storage:store,window:{}}),false);
 setSfxEnabled(true,store);
 assert.equal(playSfx('card',{storage:store,window:{}}),false,'returns false cleanly when AudioContext is absent');
});

test('all 16 canonical Thai lives translate titles and summaries into all four languages',()=>{
 for(const c of CANONICAL_LIVES){
  for(const lang of ['th','zh-CN','ja','ko']){
   const title=translate(c.title,lang);
   const summary=translate(c.summary,lang);
   assert.notEqual(title,c.title,`canonical slot ${c.slot} title untranslated in ${lang}`);
   assert.notEqual(summary,c.summary,`canonical slot ${c.slot} summary untranslated in ${lang}`);
   if(lang==='th')assert.doesNotMatch(title,/[A-Za-z]/,`canonical slot ${c.slot} title leaked Latin in Thai: ${title}`);
  }
 }
});

test('almanac records unlocked routes and stops cleanly for compendium view',()=>{
 const store=memoryStorage();
 const life={...begin(configureLife(newLife(77),{class:'working_class',sex:'female',birthYear:1981})),stage:'recap',age:65,story:{seen:[{id:'r_luk_thung_1',choice:'stage'}]},stops:[{id:'sea_hua_hin',age:25}]};
 const alm=recordAlmanac(store,life,{score:44,noteIds:['r_luk_thung_1']});
 assert.ok(alm.routes.includes('luk_thung'));
 assert.ok(alm.stops.includes('sea_hua_hin'));
 assert.equal(alm.totalRoutes,26);
 assert.ok(alm.totalStops>=10);
});

test('PWA manifest declares standalone game categories and shortcuts',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../../dist/start/manifest.webmanifest',import.meta.url),'utf8'));
 assert.equal(manifest.display,'standalone');
 assert.ok(Array.isArray(manifest.categories)&&manifest.categories.includes('games'));
 assert.ok(Array.isArray(manifest.shortcuts)&&manifest.shortcuts.length>=3);
});

test('ending and planner purge S-curve and ML jargon slop while connecting dealt goals cleanly',()=>{
 const endingSrc=readFileSync(new URL('../../dist/course/ending.js',import.meta.url),'utf8');
 const planSrc=readFileSync(new URL('../../dist/course/life-plan.js',import.meta.url),'utf8');
 for(const banned of ['score-scurve','score-impulse','score-taste','Human impulse gauge','Taste engine','Play next tuned life']){
  assert.ok(!endingSrc.includes(banned),`ending.js must not contain slop: ${banned}`);
 }
 assert.ok(!planSrc.includes('S-curve ·'),'life-plan.js must not lecture players with S-curve filler');
 assert.ok(planSrc.includes('chapter-stop'),'ordinary adult chapters expose road stops without opening advanced cards');

 const born=begin(configureLife(newLife(7919),{class:'middle_class',sex:'female',birthYear:1981}));
 const at25={...born,stage:'review',age:25,story:{...born.story,pending:null}};
 assert.equal(canChooseGoals(at25),true,'young adults up to 25 can still adjust dealt goals');
 assert.deepEqual(activeGoals(at25),dealtGoals(at25.seed).slice(0,2),'ordinary play carries two dealt goals by default');
 const scored=scoreLife(at25);
 assert.equal(scored.goals.length,2,'ending grades the two active goals even when advanced drawer was never opened');
 assert.equal(scored.passed.length,1,'only the unchosen third goal counts as passed over');
 const cleared=setGoals(at25,[]);
 assert.deepEqual(activeGoals(cleared),[],'explicitly clearing goals is respected');
});

test('every encounter maps to a coherent badge category and medical/household shocks do not repeat back-to-back',()=>{
 for(const e of ENCOUNTERS){
  const cat=encounterCategory(e);
  assert.ok(Object.hasOwn(QUESTION_CATEGORIES,cat),`unmapped category ${cat} for ${e.id}`);
  if(e.category==='connection'||e.category==='family'){
   assert.notEqual(cat,'money',`${e.id} (${e.title}) must never fall back to Money`);
  }
 }
 assert.equal(encounterCategory({id:'b_old_robe',category:'connection'}),'spiritual');
 assert.equal(encounterCategory({id:'d_reckon',category:'connection'}),'relationships');
 assert.equal(encounterCategory({id:'class_ambition',category:'family'}),'study');
 assert.equal(questionCategory({id:'stay-on',options:[]}),'work');
 assert.equal(questionCategory({id:'college-cost',options:[]}),'study');

 const base=enableLifeEvents({...begin(newLife(35)),age:10});
 const tbIdx=Object.keys(LIFE_EVENTS).indexOf('familyTB')/Object.keys(LIFE_EVENTS).length+.00001;
 const firstTB=periodLifeEvents(base,10,15,{},(age,k)=>k==='life-arrival'?(age===12?0:1):tbIdx);
 assert.equal(firstTB.records.length,1);
 const repeatTB=periodLifeEvents({...base,age:15},15,20,{familyTreatment:12},(age,k)=>k==='life-arrival'?(age===17?0:1):tbIdx);
 assert.equal(repeatTB.records.length,0,'father TB treatment must not fire twice');

 const feverIdx=Object.keys(LIFE_EVENTS).indexOf('fever')/Object.keys(LIFE_EVENTS).length+.00001;
 const afterFever={...base,age:20,history:[{age:20,events:[{origin:'life',id:'fever',age:18}]}]};
 const backToBack=periodLifeEvents(afterFever,20,25,{},(age,k)=>k==='life-arrival'?(age===22?0:1):feverIdx);
 assert.equal(backToBack.records.length,0,'same life event cannot spam two chapters in a row');
});

test('lifeArc names severe bodily trauma over a minor retirement net-worth zero crossing',()=>{
 const row=(age,health,wellbeing,available,debt=0)=>({age,health,wellbeing,cash:0,finance:{available,reserve:0,debt}});
 const arc=lifeArc({
  history:[row(50,69,80,1100000),row(55,45,72,1040000),row(65,39,95,530000),row(70,35,93,0,55000)],
  story:{seen:[{id:'d_amputation',age:55,effects:{health:-16,wellbeing:-8}}]}
 },id=>id==='d_amputation'?'They could not save the leg':null);
 assert.equal(arc.twist.age,55);
 assert.equal(arc.twist.what,'They could not save the leg');
});
