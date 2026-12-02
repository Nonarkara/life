import test from 'node:test';
import assert from 'node:assert/strict';
import {INTERIORS,conversationPose,inInterior} from '../../dist/course/interior-layout.js';
import {openOptions,pivotById} from '../../dist/course/pivots.js';
import {placeFor} from '../../dist/course/moment-places.js';
import {schoolPreviewBirth} from '../../dist/course/school-preview.js';
import {chooseChild,visitSchool,validChildhood} from '../../dist/course/childhood-choices.js';

test('visiting a room is reversible and grants no scholarship or childhood answer',()=>{
 const home=schoolPreviewBirth(),visit=visitSchool(home,9,true);
 assert.ok(validChildhood(visit));
 assert.deepEqual(visitSchool(visit,9,false),home);
 const asked=chooseChild(visit,9,'school_ask_teacher');
 assert.equal(asked.childhood.visitingTeacher,undefined);
 assert.equal(asked.cash,home.cash);
 assert.deepEqual(chooseChild(asked,9,'school_ask_teacher'),asked);
 assert.ok(validChildhood(asked));
});
test('both speakers stand on the authored floor and outside solid furniture',()=>{
 for(const [room,space] of Object.entries(INTERIORS)){
  for(const who of ['child','other']){
   const {x,y}=conversationPose(room,who);
   assert.ok(inInterior(space.bounds,x,y));
   for(const [fx,fy,w,h] of space.furniture){
    assert.ok(!inInterior([fx-.1,fy-.1,w+.2,h+.2],x,y));
   }
  }
 }
});
test('contemporary map references require the matching region and setting',()=>{
 assert.equal(placeFor('soi','pak-phanang'),null);
 assert.equal(placeFor('water','phuket'),null);
 assert.equal(placeFor('soi',undefined),null);
 assert.equal(placeFor('soi','phuket').name,'Phuket Old Town');
 assert.equal(placeFor('soi','yaowarat').name,'Yaowarat Road, Bangkok');
 assert.equal(placeFor('water','ayutthaya').name,'Ayutthaya Historical Park');
});

test('the teacher supplies an exam lead and older saves retain their original options',()=>{
 const home=schoolPreviewBirth(),pivot=pivotById('college-cost');
 const available=state=>openOptions(pivot,{...state,age:20,skills:{...state.skills,iq:10}}).map(o=>o.id);
 const ignored=chooseChild(home,9,'school_none');
 const asked=chooseChild(home,9,'school_ask_teacher');
 assert.ok(available(asked).includes('merit'));
 assert.ok(!available(ignored).includes('merit'));
 assert.ok(available(ignored).includes('work'));
 const legacy=structuredClone(ignored);
 delete legacy.childhood.choices[0].schoolLead;
 assert.ok(available(legacy).includes('merit'));
 assert.ok(validChildhood(legacy));
});

test('the classroom approach enters through the opening and stays in the aisle',()=>{
 const room=INTERIORS.school;
 assert.deepEqual(conversationPose('school','child',0).y,room.door[1]);
 for(let frame=0;frame<=20;frame++){
  const {x,y}=conversationPose('school','child',frame/20);
  assert.ok(x>room.opening[0]+.1&&x<room.opening[1]-.1);
  assert.ok(inInterior(room.bounds,x,y));
  for(const [fx,fy,w,h] of room.furniture)assert.ok(!inInterior([fx-.1,fy-.1,w+.2,h+.2],x,y));
 }
});
