import assert from 'node:assert/strict';
import {test} from 'node:test';
import {begin,configureLife,live,newLife,validate} from '../../dist/course/sim.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {routeOf} from '../../dist/course/life-routes.js';
import {regionAt} from '../../dist/course/regions.js';
import {townPlan} from '../../dist/course/diorama-plan.js';
import {pendingPivots,applyPivot} from '../../dist/course/pivots.js';
import {bangkokDeparture} from '../../dist/course/departure.js';
import {routeModel} from '../../dist/course/routemap.js';

const settle=s=>{while(s.story?.pending)s=resolveEncounter(s,encounterById(s.story.pending.id).options[0].id,.5);return s;};
test('choosing college can earn a scholarship and different answers move the actual world',()=>{
 const births=Array.from({length:30},(_,i)=>configureLife(newLife(i+1),{class:'middle_class',birthYear:1981,region:'bang-na'}));
 const birth=births.find(s=>!routeOf(s));
 assert.ok(birth);
 let station=settle(begin(birth));
 while(station.age<20)station=settle(live(station));
 const career=live({...station,pathway:'work'});
 const scholar=live({...station,pathway:'college'});
 assert.equal(scholar.story.pending?.id,'r_scholarship_kid_2');
 assert.notEqual(career.story.pending?.id,scholar.story.pending?.id);
 const bonded=resolveEncounter(scholar,'bond',.5),free=resolveEncounter(scholar,'free',.5);
 for(const [life,destination,style] of [[bonded,'london','brick'],[free,'boston','newengland']]){
  assert.ok(validate(JSON.parse(JSON.stringify(life))));
  assert.equal(regionAt(life,24),'bang-na');
  assert.equal(regionAt(life,25),destination);
  assert.equal(routeModel(life).at[25],destination);
  assert.equal(townPlan(life,25).style,style);
  const next=live(settle(life));
  assert.equal(next.story.pending?.id,'r_scholarship_kid_3');
  assert.equal(next.history.at(-1).pathway,'college');
 }
 let s=live(free);
 const advance=life=>{while(life.story?.pending&&life.story.pending.id!=='r_scholarship_kid_4')life=resolveEncounter(life,encounterById(life.story.pending.id).options[0].id,.5);return life;};
 s=advance(s);
 while(s.age<45&&s.stage==='review'&&s.story.pending?.id!=='r_scholarship_kid_4')s=advance(live(s));
 assert.equal(s.story.pending?.id,'r_scholarship_kid_4');
 const returned=resolveEncounter(s,'go',.5);
 assert.ok(validate(returned));
 assert.equal(regionAt(returned,s.age),'bang-na');
 assert.equal(regionAt(returned,s.age-1),'boston');
});


test('the Bangkok college answer moves the life from the coast at the next station',()=>{
 let life=begin(configureLife(newLife(1),{class:'working_class',birthYear:1975,region:'pak-phanang'}));
 while(life.age<20&&life.stage==='review')life=live(settle(life));
 const offer=pendingPivots(life).find(p=>p.id==='three-roads');
 assert.ok(offer);
 const next=applyPivot(life,offer,'go');
 assert.notEqual(next,life);
 assert.equal(regionAt(next,20),'pak-phanang');
 assert.equal(townPlan(next,25).regionId,'bang-na');
 assert.equal(bangkokDeparture(life,20,25),null);
 assert.equal(bangkokDeparture(next,20,24),null);
 assert.equal(bangkokDeparture(next,20,25)?.since,25);
 assert.equal(bangkokDeparture(live(next),24,25)?.since,25);
 assert.equal(bangkokDeparture(live(next),25,30),null);
});

test('early homes at the same income rung retain the province’s house type',()=>{
 const coast=configureLife(newLife(23),{class:'middle_class',birthYear:1981,region:'pak-phanang'});
 const city=configureLife(newLife(23),{class:'middle_class',birthYear:1981,region:'bang-na'});
 assert.equal(townPlan(coast,0).rung,townPlan(city,0).rung);
 assert.equal(townPlan(coast,0).homeKind,'plank');
 assert.notEqual(townPlan(coast,0).homeKind,townPlan(city,0).homeKind);
});
