import {AXES} from './sim.js';
import {leftSchool,locksFor} from './pivots.js';
import {availablePathways} from './pathways.js';
import {encounterById} from './encounters.js';
import {PRIORITIES,prioritiesFor} from './priorities.js';

// Each decision spends the same ten points. A promise already made gets paid first.
export function effortFrom(main,second,locks={}){
 const e=Object.fromEntries(AXES.map(a=>[a.key,locks[a.key]??0]));let left=10-Object.values(e).reduce((n,v)=>n+v,0);
 const give=(k,n)=>{const g=Math.max(0,Math.min(left,n-(locks[k]??0)));e[k]+=g;left-=g;};
 if(main)give(main,5);if(second)give(second,3);
 const rest=AXES.map(a=>a.key).filter(k=>k!==main&&k!==second);for(let i=0;left>0;i=(i+1)%rest.length){e[rest[i]]+=1;left-=1;}
 return e;
}

const focuses={
 school:['iq','drive'], friends:['eq','craft'], play:['physique','eq'],
 exams:['iq','drive'], sport:['physique','drive'], band:['craft','eq'],
 career:['drive','iq'], love:['eq','physique'], adventure:['craft','physique'],
 family:['eq','drive'], balance:['physique','eq'],
 money:['drive','iq'], health:['physique','iq'], community:['eq','craft'],
 merit:['eq','physique'], legacy:['drive','craft']
};
const bands=[
 [15,['school','friends','play']],
 [20,['exams','sport','band']],
 [30,['career','love','adventure']],
 [45,['family','career','balance']],
 [60,['money','health','community']],
 [80,['health','merit','legacy']]
];

export function chapterPlans(state){
 const ids=bands.find(([until])=>state.age<until)?.[1]??[];
 const allowed=prioritiesFor(state.age);
 const locks=locksFor(state);
 const plans=ids.filter(id=>allowed.includes(id)).map(id=>{
  const {label,aim,focus}=PRIORITIES[id];
  const effort=effortFrom(...focuses[id],locks);
  return {id,label,effort,profile:{...state.profile,priority:id,aim,focus}};
 });
 const last=state.history?.at(-1),prev=last?.profile?.priority;
 const before=state.history?.at(-2);
 const streak=prev&&before?.profile?.priority===prev;
 const drop=last&&state.history.length>=2?(state.history.at(-2).wellbeing-last.wellbeing)>=10:false;
 const crisis=drop||(state.wellbeing??70)<=30||(state.story?.seen??[]).some(e=>e.id?.startsWith('d_')&&state.age-e.age<=5);
 if(!crisis&&!streak)return plans;
 const prefer=(last?.health??80)<(last?.wellbeing??70)?'health':(state.wellbeing??70)<=30?'family':'balance';
 return [...plans].sort((a,b)=>((a.id===prefer&&crisis?0:1)+(a.id===prev?2:0))-((b.id===prefer&&crisis?0:1)+(b.id===prev?2:0)));
}

// A story decision that committed these years to a path still owns that chapter.
export function chapterPathways(state){
 const routes=availablePathways(state.age,state);
 const pivot=state.pivots?.some(record=>record.station===state.age&&
  (record.pathway||record.pivot==='college-cost'));
 const encounter=state.story?.seen?.some(record=>record.age===state.age&&
  encounterById(record.id)?.options.some(option=>option.id===record.choice&&option.pathway));
 if(pivot||encounter){
  const current=routes.some(([id])=>id===state.pathway)?state.pathway:(state.age<20?'school':'work');
  return routes.filter(([id])=>id===current);
 }
 if(!leftSchool(state))return routes.filter(([id])=>id!=='vocational'||state.age<30||state.pathway==='vocational');
 return routes.filter(([id])=>(id!=='vocational'||state.age<30||state.pathway==='vocational')&&(id===state.pathway||!['school','college'].includes(id)));
}

export function chapterPromiseNote(state){
 const list=state?.pivots;
 if(!Array.isArray(list))return null;
 for(let i=list.length-1;i>=0;i--){
  const rec=list[i];
  if(rec?.station===state.age&&rec.locks&&Object.keys(rec.locks).length&&rec.note)return rec.note;
 }
 return null;
}

export function chapterReceipt(row){
 const result=row?.chapterResult;
 const keys=AXES.map(a=>a.key);
 return Number.isFinite(result?.health)&&Number.isFinite(result.wellbeing)&&
  (result.worth==null||Number.isFinite(result.worth))&&Array.isArray(result.gains)&&
  result.gains.every(pair=>Array.isArray(pair)&&keys.includes(pair[0])&&Number.isFinite(pair[1]))?result:null;
}
