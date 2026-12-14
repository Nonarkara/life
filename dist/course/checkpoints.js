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
 return record;
}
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
 return !!write(storage,{seed:state.seed,backs:was.backs,met:was.met,points});
}
// Couple checkpoint changes to the save. Restore the old record if the active save
// refuses the branch, provided this tab still owns the new checkpoint value.
// Put the pre-branch record back after a refused commit. The plain restore
// can itself be refused (quota frees only by shrinking, and the old record is
// the larger one); then put back as much of it as fits, earliest reviews
// dropped first — write()'s policy — rather than leaving the truncated
// branch, back-count already spent, silently in place. A newer record written
// by another tab meanwhile is left alone.
function restoreBranch(storage,before,after){
 try{
  if(storage.getItem(KEY)!==after)return true;
  if(before===null){storage.removeItem(KEY);return storage.getItem(KEY)===null;}
  storage.setItem(KEY,before);
  if(storage.getItem(KEY)===before)return true;
 }catch{}
 if(before===null){try{storage.removeItem(KEY);return storage.getItem(KEY)===null;}catch{return false;}}
 try{
  const record=JSON.parse(before),held=record?.points&&typeof record.points==='object'?record.points:{},ages=Object.keys(held).map(Number).sort((a,b)=>a-b);
  for(let drop=0;drop<ages.length;drop++){
   const points=Object.fromEntries(Object.entries(held).filter(([age])=>!ages.slice(0,drop).includes(Number(age))));
   try{const raw=JSON.stringify({...record,points});storage.setItem(KEY,raw);if(storage.getItem(KEY)===raw)return true;}catch{}
  }
 }catch{}
 return false;
}
function updateBranch(storage,update,commit){
 try{
  const before=storage.getItem(KEY);
  const after=update(before);
  if(after===false)return false;
  if(commit())return true;
  if(before!==after)restoreBranch(storage,before,after);
 }catch{/* Storage can be denied during a branch. The caller keeps playing the active life. */}
 return false;
}
// A what-if that resumes at a review already answered keeps that review's arrival as it was, and only
// forgets what came after.
export function forgetAfter(storage,state,commit=()=>true){
 if(!storage||!state)return false;
 return updateBranch(storage,raw=>{
  const p=pointsFor(storage,state,raw),ages=Object.keys(p.points).map(Number);
  if(!ages.some(a=>a>state.age))return raw;
  const points=Object.fromEntries(Object.entries(p.points).filter(([age])=>Number(age)<=state.age));
  if(Object.keys(points).length)return write(storage,{...p,points});
  storage.removeItem(KEY);
  return storage.getItem(KEY)===null?null:false;
 },commit);
}
// The scenes this device had met when this life began, or null if that was not recorded.
export const metFor=(storage,seed,state)=>storage?(state?pointsFor(storage,state):readPoints(storage,seed)).met:null;
// The reviews this life can go back to: earlier than now, newest first.
export function pointAges(storage,state){
 if(!storage||!state)return [];
 return Object.keys(pointsFor(storage,state).points).map(Number).filter(age=>age<state.age||state.stage==='recap'&&age<=state.age).sort((a,b)=>b-a);
}
// The kept life at that review, or null: not held, not this birth, refused by `valid`, or the record
// could not be updated (then the abandoned years would still be listed, so the move is refused).
export function goBack(storage,state,age,valid=()=>true,commit=()=>true){
 if(!storage||!state)return null;
 let point;
 return updateBranch(storage,raw=>{
  const p=pointsFor(storage,state,raw);
  point=p.points[age];
  if(!point||point.seed!==state.seed||point.age!==age||point.stage!=='review'||!valid(point))return false;
  const points=Object.fromEntries(Object.entries(p.points).filter(([a])=>Number(a)<=age));
  return write(storage,{...p,backs:p.backs+1,points});
 },()=>commit(point))?point:null;
}
export const timesBack=(storage,state)=>storage&&state?pointsFor(storage,state).backs:0;
