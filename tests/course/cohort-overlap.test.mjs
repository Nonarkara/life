import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeBirth} from '../../dist/course/birthcode.js';
import {begin,live} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter,encounterSalt} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {pendingChildChoice,nextChildAge,chooseChild,acknowledgeChild} from '../../dist/course/childhood-choices.js';
import {directorSchedule} from '../../dist/course/life-tragedies.js';

function play(code,strategy=0){
 let s=decodeBirth(code);
 assert.ok(s,code);
 for(let age=nextChildAge(s);age<10;age=nextChildAge(s)){
  const q=pendingChildChoice(s,age);
  if(!q?.options.length)break;
  s=acknowledgeChild(chooseChild(s,age,q.options[strategy%q.options.length].id));
 }
 s=begin(s);
 const ids=[];
 const settle=()=>{
  for(const p of pendingPivots(s)){const os=openOptions(p,s),o=os[strategy%os.length];if(o)s=applyPivot(s,p,o.id);}
  while(s.story?.pending){const ps=s.story.pending;ids.push({age:s.age,id:ps.id});const os=encounterById(ps.id).options.filter(o=>choiceAvailable(s,o));s=resolveEncounter(s,os[strategy%os.length].id,.2);}
 };
 settle();
 while(s.stage==='review'&&s.age<80){const m=live(s);if(m===s)break;s=m;settle();}
 return {seed:s.seed,year:s.intake.birthYear,ids};
}

test('1949 and 2000 lives that share a seed do not share most adult encounter ids',()=>{
 const a=play('mc4fk1-mm49-31123-sg'),b=play('mc4fk1-mm00-31123-sg');
 assert.equal(a.seed,1350618049);assert.equal(b.seed,1350618049);
 assert.equal(a.year,1949);assert.equal(b.year,2000);
 const adult=xs=>xs.filter(x=>x.age>=20).map(x=>x.id);
 const A=adult(a.ids),B=adult(b.ids),shared=A.filter(id=>B.includes(id));
 assert.ok(A.length>=8&&B.length>=8,'adult scenes '+A.length+' / '+B.length);
 assert.ok(shared.length<=Math.min(A.length,B.length)/2,'shared adult ids '+shared.join(','));
});

test('the same birth and the same answers keep the same encounter salt',()=>{
 const life=decodeBirth('b8gggp-fw81-22222-pp');
 const started=begin(life);
 assert.equal(encounterSalt(started),encounterSalt(begin(decodeBirth('b8gggp-fw81-22222-pp'))));
});

test('a 1981 director list stays on the old seed-and-class draw; other cohorts do not',()=>{
 assert.deepEqual(directorSchedule(1350618049,'middle_class'),directorSchedule(1350618049,'middle_class',1981));
 assert.notDeepEqual(directorSchedule(1350618049,'middle_class',1949),directorSchedule(1350618049,'middle_class',2000));
});
