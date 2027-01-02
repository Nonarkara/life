import {WORK_LINES,SCHOOL_LINES} from './pathways.js';
// A reading view of the saved record. Never edits outcomes or infers missing events.
const routine=new Set([
 'An ordinary five years.', 'Small habits accumulate.', 'You kept your body in use.', 'You kept learning, and it showed in your work.', 'Friends and family took most of your attention.', 'You kept making things.', 'You pushed hard at work.',
 'You continued school.', 'Family support helped with books and travel.',
 'College brought study costs and more time to learn.', 'A degree does not guarantee a job.',
 'An apprenticeship paid a little while you learned through work.',
 'Regular work supported the household.', 'You learned on the job.',
 ...[...Object.values(WORK_LINES),...Object.values(SCHOOL_LINES)].flat().flatMap(l=>l.match(/[^.!?]+[.!?]+/g).map(x=>x.trim()))
]);
export function rememberedMoments(state){
 const moments=[];
 for(const row of state.history.filter(r=>r.age>=15)){
  const outcomes=(state.story?.seen??[]).filter(e=>e.age===row.age).map(e=>e.outcome);
  let outside=row.event??'';
  for(const outcome of outcomes)outside=outside.replace(outcome,'');
  const sentences=outside.split(/(?<=[.!?])\s+/); // at a space, so 13.3% stays whole
  const consequential=sentences.map(s=>s.trim()).filter(s=>s&&!routine.has(s));
  const text=[...consequential,...outcomes].join(' ');
  if(text)moments.push({age:row.age,text});
 }
 return moments;
}
// What the last five years were, in two or three lines, read once before the next decision.
// Answers to earlier choices come first, then this life's own years, then the country's. Moments that
// already had a card of their own on the way are not told twice.
export function chapterStory(row,birthYear=null){
 if(!row)return [];
 const events=row.events??[],answers=(row.consequences??[]).map(c=>c.text),era=events.filter(e=>e.origin==='era');
 const carded=events.filter(e=>e.origin==='crisis').map(e=>e.text);
 const flavourEvents=events.filter(e=>e.origin==='life');
 const flavour=flavourEvents.map(e=>e.title).filter(Boolean);
 let own=row.event??'';
 for(const told of [...answers,...carded,...flavourEvents.map(e=>e.text),...era.map(e=>e.text)])own=own.replace(told,'');
 const sentences=own.split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(Boolean);
 const telling=sentences.filter(s=>!routine.has(s)).reduce((text,sentence)=>text.length+sentence.length+1>280?text:(text?text+' ':'')+sentence,'');
 // The heaviest year of the five speaks for the country.
 // A chapter is headed by the year it ends. An earlier crisis keeps its own year.
 const chapterYear=birthYear===null||!Number.isFinite(row.age)?null:birthYear+row.age;
 const spoken=[...era].sort((a,b)=>Math.abs(b.wellbeing??0)-Math.abs(a.wellbeing??0))[0];
 const country=spoken?(chapterYear!==null&&spoken.year&&spoken.year!==chapterYear?spoken.year+' · '+spoken.text:spoken.text):undefined;
 const lines=[...answers.slice(0,2),telling,flavour[0],country].filter(Boolean).slice(0,3);
 return lines.length?lines:[sentences.join(' ')].filter(Boolean);
}
