import test from 'node:test';
import assert from 'node:assert/strict';
import {readTaste, recordTaste} from '../../dist/course/taste-engine.js';

const EMPTY={weights:{risk:0,craft:0,power:0,heart:0,wander:0},seeds:[],routes:[],eras:[],regions:[],endings:[],lives:0};

// A storage that throws to simulate private mode / quota exceeded.
const throwingStorage={
 getItem(){throw new Error('QuotaExceededError');},
 setItem(){throw new Error('QuotaExceededError');},
 removeItem(){throw new Error('QuotaExceededError');},
};

// A working in-memory storage.
function memoryStorage(){
 const data={};
 return{
  getItem:(k)=>data[k]??null,
  setItem:(k,v)=>{data[k]=v;},
  removeItem:(k)=>{delete data[k];},
 };
}

test('readTaste returns empty shape when storage throws',()=>{
 const t=readTaste(throwingStorage);
 assert.deepEqual(t,EMPTY);
});

test('readTaste parses and validates a stored taste profile',()=>{
 const s=memoryStorage();
 s.setItem('life-taste-v1',JSON.stringify({weights:{risk:3,craft:1,power:0,heart:2,wander:1},seeds:[7,42],routes:['a','b'],eras:[1949,1981],regions:['bangkok'],endings:['e1','e2'],lives:5}));
 const t=readTaste(s);
 assert.deepEqual(t.weights,{risk:3,craft:1,power:0,heart:2,wander:1});
 assert.deepEqual(t.seeds,[7,42]);
 assert.deepEqual(t.routes,['a','b']);
 assert.deepEqual(t.eras,[1949,1981]);
 assert.deepEqual(t.regions,['bangkok']);
 assert.deepEqual(t.endings,['e1','e2']);
 assert.equal(t.lives,5);
});

test('readTaste clamps negative weights to zero',()=>{
 const s=memoryStorage();
 s.setItem('life-taste-v1',JSON.stringify({weights:{risk:-5,craft:3},seeds:[],routes:[],eras:[],regions:[],endings:[],lives:0}));
 const t=readTaste(s);
 assert.equal(t.weights.risk,0);
 assert.equal(t.weights.craft,3);
});

test('readTaste ignores non-integer eras and non-string regions',()=>{
 const s=memoryStorage();
 s.setItem('life-taste-v1',JSON.stringify({weights:{},seeds:[],routes:[],eras:[1949,'notanumber',null],regions:['bangkok',42,true],endings:[],lives:0}));
 const t=readTaste(s);
 assert.deepEqual(t.eras,[1949]);
 assert.deepEqual(t.regions,['bangkok']);
});

test('recordTaste does not write when stage is not recap',()=>{
 const s=memoryStorage();
 const state={stage:'play',age:10};
 const t=recordTaste(s,state);
 assert.equal(s.getItem('life-taste-v1'),null);
 assert.deepEqual(t,EMPTY);
});

test('recordTaste at recap stage returns a taste object without crashing',()=>{
 const s=memoryStorage();
 const state={stage:'recap',age:80,seed:7,health:70,wellbeing:60,cash:1000,skills:{risk:3,craft:2,power:1,heart:4,wander:2},story:{seen:[{id:'e1',choice:'accept'}]},pivots:[],history:[],profiles:[],stops:[],bucket:{done:[]},lifeGoals:[],finance:null,birth:{region:'bangkok',place:'Bangkok',birthYear:1949}};
 const t=recordTaste(s,state);
 assert.ok(t);
 assert.equal(typeof t.lives,'number');
});
