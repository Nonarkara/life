import {encodeBirth} from './birthcode.js';

// Going back. At every five-year review the whole life is kept as it stood on arrival, before any
// answer, so a player can return to that exact moment (same birth, same luck, same money) and choose
// again. One life's reviews are kept at a time, on this device only. ponytail: whole states in
// localStorage, about 0.3 MB for a first life and up to about 1.6 MB for a replayed birth (each state
// then carries the previous life); move to IndexedDB if a life ever outgrows the quota.
const KEY='life-checkpoints-v1';
const empty=(seed,met=null)=>({seed,backs:0,met,points:{}});
function decodePoints(raw,seed){
 try{
  const record=JSON.parse(raw);
  // A point that is not a kept life (hand-edited, half-written, from a
  // different schema) is dropped, never interrogated: one corrupt point must
  // not brick every read of an otherwise valid record.
  const points=record?.points&&typeof record.points==='object'?Object.fromEntries(Object.entries(record.points).filter(([,p])=>p&&typeof p==='object'&&Number.isInteger(p.seed))):null;
  return record&&record.seed===seed&&points&&Number.isInteger(record.backs)
   ?{...record,points,met:Array.isArray(record.met)?record.met:null}:empty(seed);
 }catch{return empty(seed);}
}
export function readPoints(storage,seed){
 try{return decodePoints(storage.getItem(KEY),seed);}catch{return empty(seed);}
}
function pointsFor(storage,state,raw){
 const record=raw===undefined?readPoints(storage,state.seed):decodePoints(raw,state.seed);
 const first=Object.values(record.points)[0];
 // Checkpoints advise; the save decides. If the kept birth cannot be read,
 // the record is treated as empty rather than throwing into startup (metFor
 // runs unguarded at load), so a corrupt record loses the way back, not the life.
 try{if(first&&encodeBirth(first)!==encodeBirth(state))return empty(state.seed);}catch{return empty(state.seed);}
 const branch=state.checkpointBranch;
 if(branch&&branch.revision===(record.revision??null)&&Number.isInteger(branch.age)&&Number.isInteger(branch.backs)){
  return {...record,backs:branch.backs,points:through(record.points,branch.age)};
 }
 return record;
}
const through=(points,age)=>Object.fromEntries(Object.entries(points).filter(([a])=>Number(a)<=age));
// Each kept record gets a new identity, so a cutoff for an earlier record cannot
// hide later reviews as the player lives the new years.
const revision=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(36)).join('-');
// Out of room: the earliest reviews go first. The latest is never given up: if it cannot be written
// even alone, nothing is written and the record stays as it was.
const write=(storage,p)=>{
 const latest=Math.max(...Object.keys(p.points).map(Number));
 for(let tries=0;tries<20;tries++){try{const raw=JSON.stringify(p);storage.setItem(KEY,raw);return storage.getItem(KEY)===raw?raw:false;}catch{const first=Object.keys(p.points).map(Number).filter(a=>a!==latest).sort((a,b)=>a-b)[0];if(first===undefined)return false;delete p.points[first];}}
 return false;
};
// A new life (`fresh`, the first review at ten) starts a new record and notes which scenes this device
// had already met, because that memory decides which ordinary scene is offered. Arriving at a review
// forgets any later ones: after going back, the years ahead have not happened yet.
export function keepPoint(storage,state,fresh=false,met=null){
 if(!storage||state?.stage!=='review'||!Number.isInteger(state.age))return false;
 const was=fresh?empty(state.seed,met?[...met]:null):pointsFor(storage,state);
 const points=Object.fromEntries(Object.entries(was.points).filter(([age])=>Number(age)<state.age));points[state.age]=state;
 return !!write(storage,{seed:state.seed,backs:was.backs,met:was.met,revision:revision(),points});
}
// Put the cutoff in the active save, alongside the new timeline. Preparing a
// branch never overwrites the checkpoint key. A refused save therefore has
// nothing to restore, even if the browser refuses every subsequent write.
function branchFrom(point,record,backs){
 return {...point,checkpointBranch:{revision:record.revision??null,age:point.age,backs}};
}
export function forgetAfter(storage,state,current=state){
 if(!storage||!state)return null;
 const raw=storage.getItem(KEY);
 const record=pointsFor(storage,current,raw);
 return branchFrom(state,record,record.backs);
}
// The scenes this device had met when this life began, or null if that was not recorded.
export const metFor=(storage,seed,state)=>storage?(state?pointsFor(storage,state):readPoints(storage,seed)).met:null;
// The reviews this life can go back to: earlier than now, newest first.
export function pointAges(storage,state){
 if(!storage||!state)return [];
 return Object.keys(pointsFor(storage,state).points).map(Number).filter(age=>age<state.age||state.stage==='recap'&&age<=state.age).sort((a,b)=>b-a);
}
// The kept review is offered with its cutoff. Only saving this state increments
// the rewind count or makes the reviews in its abandoned future unavailable.
export function goBack(storage,state,age,valid=()=>true){
 if(!storage||!state)return null;
 const raw=storage.getItem(KEY);
 const record=pointsFor(storage,state,raw),point=record.points[age];
 if(!point||point.seed!==state.seed||point.age!==age||point.stage!=='review'||!valid(point))return null;
 return branchFrom(point,record,record.backs+1);
}
export const timesBack=(storage,state)=>storage&&state?pointsFor(storage,state).backs:0;
