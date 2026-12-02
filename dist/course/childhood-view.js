import {choiceSymbol} from './choice-symbols.js';
import {PATHWAYS} from './pathways.js';
import {CHILD_CHOICES} from './childhood-choices.js';
import {localise,t} from './i18n.js';
export function initChildhoodView({onChoose,onContinue,onVisit,getState}){
 const root=document.createElement('section');root.id='child-choice';root.className='child-choice';root.hidden=true;document.body.append(root);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const changes=effects=>[['health','Health'],['wellbeing','Mood'],['cash','Household buffer']].filter(([k])=>effects[k]).map(([k,label])=>t(label)+' '+(effects[k]>0?'+':'')+effects[k]).concat(Object.entries(effects.skills??{}).map(([k,v])=>t({iq:'IQ',eq:'EQ',craft:'Creativity',drive:'Drive',physique:'Physique'}[k])+' +'+v)).join(' · ');
 // Supporting records are available on demand. They do not enlarge the
 // current choice merely because a wider screen has spare space.
 function snapshot(state){
  const panel=el('details',undefined,'child-snapshot');
  panel.append(el('summary',t('Your life so far'),'snapshot-head'));
  const stats=el('div',undefined,'snapshot-stats');
  stats.append(el('div',Math.round(state.health)+'/100','snapshot-stat'),el('small',t('Health')));
  stats.append(el('div',Math.round(state.wellbeing)+'/100','snapshot-stat'),el('small',t('Mood')));
  stats.append(el('div','฿'+state.cash.toLocaleString('en'),'snapshot-stat'),el('small',t('Household buffer')));
  panel.append(stats);
  const skills=el('div',undefined,'snapshot-skills');
  skills.append(el('h4',t('Skills'),'snapshot-sub'));
  for(const[key,label]of[['iq','IQ'],['eq','EQ'],['craft','Creativity'],['drive','Drive'],['physique','Physique']]){
   const row=el('div',undefined,'snapshot-skill-row');
   row.append(el('span',t(label)),el('output',state.skills[key]));
   skills.append(row);
  }
  panel.append(skills);
  const choices=state.childhood?.choices??[];
  if(choices.length){
   const prev=el('div',undefined,'snapshot-choices');
   prev.append(el('h4',t('Choices made'),'snapshot-sub'));
   for(const c of choices){
    const q=CHILD_CHOICES.find(q=>q.age===c.age&&q.options.some(o=>o.id===c.choice))??CHILD_CHOICES.find(q=>q.age===c.age);
    const o=q?.options.find(o=>o.id===c.choice);
    if(o){
     const item=el('div',undefined,'snapshot-choice');
     item.append(el('span',c.age+' · '+t(o.label)));
     prev.append(item);
    }
   }
   panel.append(prev);
  }
  return panel;
 }
 return {root,hide(){root.hidden=true;},show(question,result){
  const state=getState?.();
  root.replaceChildren();root.hidden=false;root.className='child-choice'+(result?' child-result':'');
  const visiting=!result&&state?.childhood?.visitingTeacher;
  root.classList.toggle('school-conversation',!!visiting||!!question?.options.some(o=>o.id==='school_ask_teacher')||!!result&&state.childhood?.choices.at(-1)?.choice.startsWith('school_'));
  const heading=el('h2',visiting?'After class':result?.label??question.title);heading.id='child-title';root.append(heading);
  const body=el('div',undefined,'child-body');
  const left=el('div',undefined,'child-left');
  if(result){left.append(el('p',result.note,'decision-context'),el('p',changes(result.effects),'pivot-cost'));const next=el('button','Continue →');next.type='button';next.id='child-continue';next.onclick=onContinue;left.append(next);}
  else{const reading=el('div',undefined,'child-reading');
   reading.append(el('p',visiting?'The others have gone. Your teacher is putting the books away.':question.context,'decision-context'));
   const before=state?.previous?.childhood?.choices?.find(choice=>choice.age===question.age);
   const remembered=question.options.find(option=>option.id===before?.choice);
   if(remembered&&!visiting){
    const memory=el('p',t('Last time you chose “{answer}”.').replace('{answer}',t(remembered.label)),'decision-rehearse');
    reading.append(memory);
   }
   if(question.age===9&&remembered&&!visiting){
    const history=state.previous.history;
    const education=history.find(r=>r.from===20&&PATHWAYS[r.pathway])??history.find(r=>r.from===15&&PATHWAYS[r.pathway]);
    if(education){
     const memory=el('details',undefined,'child-replay-memory');
     memory.append(el('summary',t('What happened afterward')));
     const decision=education.pivots?.find(p=>p.pivot==='college-cost'||p.pivot==='three-roads');
     const consequence=el('p',decision?.note??t('At age {n}, your path was “{path}”.')
      .replace('{n}',education.from).replace('{path}',t(PATHWAYS[education.pathway].label)));
     memory.append(consequence);
     memory.addEventListener('toggle',()=>{
      if(memory.open&&matchMedia('(max-width:1279px) and (max-height:550px) and (orientation:landscape)').matches){
       requestAnimationFrame(()=>consequence.scrollIntoView({block:'nearest',behavior:'instant'}));
      }
     });
     reading.append(memory);
    }
   }
   left.append(reading);
   const options=el('div',undefined,'pivot-options');for(const o of question.options){
    const teacher=o.id==='school_ask_teacher';
    if(visiting&&!teacher)continue;
    const b=el('button',undefined,'pivot-option');b.type='button';b.append(choiceSymbol(o.symbol),el('span',teacher&&!visiting?'Stay after class':o.label,'pivot-label'));if(o.hint)b.append(el('span',o.hint,'pivot-cost'));b.onclick=teacher&&!visiting?()=>onVisit(true):()=>onChoose(question,o);
    if(teacher&&visiting)b.id='ask-teacher';
    options.append(b);
   }
   if(visiting){
    const back=el('button',undefined,'pivot-option');
    back.append(choiceSymbol('home'),el('span','Back to the family table','pivot-label'));
    back.type='button';back.onclick=()=>onVisit(false);options.append(back);
   }
   left.append(options);}
  body.append(left);
  if(state&&!result)body.append(snapshot(state));
  root.append(body);
  localise(root);return root;
 }};
}
