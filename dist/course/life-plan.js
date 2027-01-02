import {roadPlans,visitedStops} from './journey-stops.js';
import {renderJulyDemo} from './july-demo-view.js';
import {crisisRecord} from './crisis-chapter.js';
import {isSchoolPreviewLife,schoolReview} from './school-preview.js';
// The next five years, decided left to right. One card per decision, nothing bleeding off a
// card; each choice moves you to the next card, and the far right card lives the years.
import {formatForeknowledge,foreknowledgeForChapter} from './replay-echoes.js';
import {AXES} from './sim.js';
import {hookFor,yearsAhead} from './picked-scenes.js';
import {chapterPathways,chapterPlans,chapterPromiseNote,chapterReceipt,effortFrom} from './chapter-play.js';
export {effortFrom} from './chapter-play.js';
import {locksFor} from './pivots.js';
import {MAJORS} from './life-choices.js';
import {setBudget,monthlyFlow} from './finance.js';
import {RUNGS,TOP,rungAt,birthRung,setRung,canAfford,ladderOpen} from './housing-ladder.js';
import {leaveWorld} from './life-verdict.js';
import {GOLD_PCTS,setGoldPct,goldPrice} from './gold.js';
import {GOALS,STOPS,dealtGoals,canChooseGoals,activeGoals,setGoals,dealtStops,canStop,setStop} from './life-collection.js';
import {PRIORITIES,prioritiesFor} from './priorities.js';
import {DARES,DARE_KEPT,DARE_BROKEN,dealtDares,dareAt,dareOnPlan,takeDare} from './chapter-dares.js';
import {climateLines} from './world-voice.js';
import {birthYearOf,thaiEraForState} from './thai-history.js';
import {yearText,t} from './i18n.js';
import {lifeWarning} from './period-ledger.js';
import {renderLifePath} from './life-path.js';
import {renderYearPanel,outlookLine} from './year-panel.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const BUDGETS=[['thrift','Save hard',{save:35,fun:5,learn:5}],['even','Keep it even',{save:20,fun:10,learn:10}],['enjoy','Enjoy it',{save:10,fun:25,learn:5}],['grow','Spend on learning',{save:15,fun:5,learn:25}]];
const signed=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'±0';
const axisName=a=>a.key==='iq'?'IQ':a.key==='eq'?'EQ':a.label;
export function initLifePlan({mount,getState,apply,commit,commitHome,canRewind,rewind,onChosen=()=>{},canWatch,watch,july,motorbikeMemory,guardian,replaySchoolReview,otherSchoolReview,careerOffer}){
 const compact=matchMedia('(max-width:540px)'),besideWorld=matchMedia('(min-width:1000px) and (max-width:1279px) and (min-height:600px) and (orientation:landscape)');
 const shortLandscape=matchMedia('(max-width:899px) and (orientation:landscape) and (max-height:500px)');
 const root=el('section','life-plan');root.id='life-plan';root.setAttribute('aria-label','The next five years');root.hidden=true;mount.prepend(root);
 const steps=el('div','plan-steps');steps.setAttribute('role','group');steps.setAttribute('aria-label',t('The next five years'));const strip=el('div','plan-strip');const foot=el('div','plan-foot');const world=el('aside','plan-world');world.setAttribute('aria-label',t('The year around you'));const path=el('figure','life-path');const quick=el('section','chapter-play'),switcher=el('button','chapter-switch'),watchButton=el('button','chapter-watch','Watch these years');
 const roadToggle=el('button','chapter-watch chapter-road-toggle');
 switcher.type=watchButton.type=roadToggle.type='button';
 roadToggle.setAttribute('aria-controls','chapter-road-field');
 roadToggle.onclick=()=>{
  local.roadOpen=!local.roadOpen;
  draw();
  if(local.roadOpen)document.getElementById('chapter-stop')?.scrollIntoView({block:'nearest',behavior:'instant'});
  roadToggle.focus({preventScroll:true});
 };
 watchButton.onclick=watch;
 const tools=el('div','chapter-tools'),memory=el('details','chapter-memory'),summary=el('summary',undefined,'Remembered events');
 const cue=el('p','replay-foreknowledge');cue.id='replay-foreknowledge';
 memory.append(summary,cue);tools.append(memory);
 memory.addEventListener('toggle',()=>{
  if(memory.open&&!tools.hidden)memory.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 });
 root.append(quick,steps,strip,foot,tools,path,world);commit.dataset.rank='3';
 let local={},stationKey='',shown=-1;
 const go=i=>{const card=strip.children[i];if(!card)return;strip.scrollTo({left:card.offsetLeft-strip.offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 const after=i=>requestAnimationFrame(()=>{if(strip.scrollWidth>strip.clientWidth+4)go(i+1);});
 function card(title){const c=el('section','plan-card');c.append(el('h3','plan-title',title));return c;}
 function option(label,on,fn,note){const b=el('button','plan-option');b.type='button';b.setAttribute('aria-pressed',on?'true':'false');b.append(el('span','plan-label',label));if(note)b.append(el('span','plan-note',note));b.onclick=()=>{if(!b.dataset.door&&local.door){local.door=false;}fn();};return b;}
 function readEffort(s){
  const ranked=AXES.map(a=>[a.key,s.effort[a.key]]).sort((a,b)=>b[1]-a[1]);
  local.main=ranked[0][1]>2?ranked[0][0]:undefined;
  local.second=ranked[1][1]>2&&ranked[1][1]<ranked[0][1]?ranked[1][0]:undefined;
 }
 switcher.onclick=()=>{
  local.advanced=!local.advanced;
  draw();
 };
 function draw(){
  const s=getState(),key=s.seed+':'+s.age;
  if(july){
   const blocked=!canWatch();
   path.hidden=world.hidden=tools.hidden=strip.hidden=steps.hidden=switcher.hidden=foot.hidden=true;
   quick.classList.add('july-demo-plan');
   quick.hidden=false;
   commit.disabled=false;
   commit.hidden=s.age!==20;
   if(commit.hidden)commitHome.append(commit);
   renderJulyDemo(quick,s,{blocked,commit,canRewind,rewind,guardian:guardian()});
   fit(-1);
   return;
  }
  if(key!==stationKey){stationKey=key;local={};readEffort(s);strip.scrollLeft=0;memory.open=false;}
  const advanced=!!local.advanced,blocked=!canWatch(),chosen=s.chapterChoiceAge===s.age;
  root.classList.toggle('chapter-advanced',advanced);
  quick.hidden=advanced||blocked;
  switcher.hidden=blocked;
  const remembered=blocked?null:foreknowledgeForChapter(s);
  tools.hidden=!remembered;
  cue.textContent=formatForeknowledge(remembered,t);
  switcher.textContent=t(advanced?'Back to chapter choices':'Adjust the plan');
  switcher.setAttribute('aria-expanded',String(advanced));
  steps.hidden=strip.hidden=blocked||!advanced;
  const selected=document.activeElement?.dataset.chapterPlan;
  const pathwayFocused=document.activeElement?.id==='chapter-pathway';
  const stopFocused=document.activeElement?.id==='chapter-stop';
  const commitFocused=document.activeElement===commit;
  const sideAction=s.age>=25&&!blocked&&shortLandscape.matches;
  document.body.classList.toggle('chapter-side-action',sideAction);
  const routes=chapterPathways(s);
  const pathway=routes.some(([key])=>key===s.pathway)?s.pathway:(s.age<20?'school':'work');
  const heading=el('h2','chapter-heading',t('Your next five years'));
  heading.id='chapter-heading';
  heading.tabIndex=-1;heading.dataset.rank='1';
  const eraInfo=thaiEraForState(s,s.age);
  const eraLine=eraInfo?el('p','chapter-era',`${yearText(eraInfo.year)}–${yearText(eraInfo.year+5)} · ${t(yearsAhead(birthYearOf(s),eraInfo.year)??eraInfo.era.title)}`):null;
  const held=Object.values(locksFor(s)).reduce((sum,n)=>sum+n,0);
  const promiseNote=held?chapterPromiseNote(s):null;
  const cost=el('p','chapter-cost',held?t('Pick one. Earlier promises already use {n} of your 10 points.').replace('{n}',held):t('Pick one.'));
  if(promiseNote){const echo=el('span','chapter-promise',' · '+t(promiseNote));cost.append(echo);cost.title=t(promiseNote);}
  const choices=el('div','chapter-choices');choices.dataset.rank='2';
  for(const plan of chapterPlans(s)){
   const active=chosen&&s.profile.priority===plan.id&&AXES.every(a=>s.effort[a.key]===plan.effort[a.key]);
   const points=AXES.filter(a=>plan.effort[a.key]).sort((a,b)=>plan.effort[b.key]-plan.effort[a.key]);
   const option=el('button','chapter-choice');
   option.type='button';
   option.dataset.chapterPlan=plan.id;
   option.setAttribute('aria-pressed',String(active));
   option.title=AXES.map(a=>t(axisName(a))+' '+plan.effort[a.key]).join(' · ');
   const crisisCue=(s.history?.at(-1)&&((s.history.at(-2)?.wellbeing??0)-(s.history.at(-1)?.wellbeing??0)>=10||(s.wellbeing??70)<=30))?(plan.id==='health'?'The body took the last blow. Give it this chapter.':plan.id==='family'||plan.id==='love'?'People held you up. Put them first this time.':plan.id===s.history.at(-1)?.profile?.priority?'The same plan again will not answer what just happened.':null):null;
   const cueText=crisisCue??(birthYearOf(s)===1981?hookFor(s,plan.id):null)??PRIORITIES[plan.id]?.cue;
   option.append(el('strong',undefined,t(plan.label)),el('small',undefined,points.slice(0,2).map(a=>a.key==='iq'||a.key==='eq'?axisName(a):t(axisName(a))).join(' · ')),...(cueText?[el('span','chapter-cue',t(cueText))]:[]));
   option.onclick=()=>{
    readEffort(plan);
    apply({...getState(),effort:plan.effort,profile:plan.profile,chapterChoiceAge:s.age});
    onChosen(plan.id);
    // A chosen answer says its sentence: on a small phone the sentence must not land under the foot.
    requestAnimationFrame(()=>{
     const now=quick.querySelector('[data-chapter-plan="'+plan.id+'"]'),hidden=now&&now.getBoundingClientRect().bottom-foot.getBoundingClientRect().top;
     if(!(hidden>0)||now.getBoundingClientRect().top>foot.getBoundingClientRect().top)return;
     for(let box=now.parentElement;box&&box!==document.body;box=box.parentElement)if(box.scrollHeight>box.clientHeight+1&&/auto|scroll/.test(getComputedStyle(box).overflowY)){box.scrollTop+=Math.ceil(hidden)+4;break;}
    });
   };
   choices.append(option);
  }
  const row=s.history.at(-1),last=chapterReceipt(row);
  const lastPriority=PRIORITIES[row?.profile?.priority]?.label;
  const visit=STOPS[visitedStops(s).find(stop=>stop.age===row?.from)?.id];
  const receipt=last?el('p','chapter-receipt',[
   lastPriority?t('Last chapter')+' · '+t(lastPriority):t('Last chapter'), ...last.gains.slice(0,2).map(([key,gain])=>t(axisName(AXES.find(a=>a.key===key)))+' '+signed(gain)),
   t('Health')+' '+signed(last.health), t('Wellbeing')+' '+signed(last.wellbeing),
   ...(last.worth==null?[]:[t('Net worth')+' '+signed(last.worth).replace(/(\d+)/,n=>'\u2060฿'+Number(n).toLocaleString('en'))]),
   ...(visit?[t('Road stop')+' · '+t(visit.label)]:[])
  ].join(' · ')):null;
  const previous=s.previous?.history?.find(r=>r.age===s.age&&r.from===row?.from);
  const before=chapterReceipt(previous);
  if(receipt&&before&&s.previous.restartedAt!==undefined){
   receipt.textContent+= ' · '+t('Before the replay')+' · '+t('Health')+' '+signed(before.health)+' · '+t('Wellbeing')+' '+signed(before.wellbeing);
  }
  const previousSchoolReview=quick.querySelector('.ordinary-school-review');
  const schoolOpen=previousSchoolReview?.open;
  const schoolFocused=previousSchoolReview?.querySelector('summary')===document.activeElement;
  const rememberedRide=blocked?null:motorbikeMemory?.(s);
  if(rememberedRide&&!advanced){
   const top=el('div','chapter-memory-heading');
   top.append(heading,rememberedRide);
   quick.replaceChildren(top,...(eraLine?[eraLine]:[]),cost,choices);
  }else quick.replaceChildren(heading,...(eraLine?[eraLine]:[]),cost,choices);
  const crisis=quick.hidden?null:crisisRecord(s);
  if(crisis){
   const review=el('section','school-review');
   const title=el('h2',undefined,t('What happened to your promise?'));
   const costs=el('p',undefined,[
    t('Modeled pay change over five years: {cash}').replace('{cash}',(crisis.wageChange<0?'−':'')+'฿'+Math.abs(crisis.wageChange).toLocaleString('en')),
    crisis.support==='time'?t('Two effort points for family this chapter.'):
     t('Household contribution: {cash}').replace('{cash}','฿'+crisis.householdPayment.toLocaleString('en'))
   ].join(' · '));
   review.append(title,el('p',undefined,t(crisis.reply)),costs);
   if(canRewind(20)){
    const again=el('button','chapter-watch',t('Return to the job offer →'));
    again.type='button';again.onclick=()=>rewind(20);review.append(again);
   }
   quick.prepend(review);
  }
  const school=quick.hidden?null:schoolReview(s,t);
  if(school){
   const featured=isSchoolPreviewLife(s);
   const review=featured?el('section','school-review'):el('details','school-review ordinary-school-review');
   const title=el(featured?'h2':'summary',undefined,t('What changed by twenty-five?'));
   if(featured)title.tabIndex=-1;
   else review.open=!!schoolOpen;
   review.append(title,el('p',undefined,[school.choice,school.outcome||school.offer].join(' ')));
   const path=school.road||school.path;
   if(school.split)review.append(el('p',undefined,school.split));
   if(path||school.earnings)review.append(el('p',undefined,[path,school.earnings].filter(Boolean).join(' · ')));
   if(featured){
    const actions=el('div','school-review-actions');
    const action=el('button','chapter-watch school-replay',t('Replay this childhood →'));
    action.type='button';action.onclick=replaySchoolReview;actions.append(action);
    if(otherSchoolReview?.()){
     const other=el('button','chapter-watch',t(s.previous?'Open the first run':'Open the replay'));
     other.type='button';other.onclick=()=>otherSchoolReview(true);actions.append(other);
    }
    review.append(actions);
   }
   quick.prepend(review);
   if(schoolFocused)title.focus({preventScroll:true});
  }
  const selects=el('div','chapter-selects');
  if(!quick.hidden&&routes.length>1){
   const row=el('div','chapter-pathway');
   const label=el('label',undefined,t('Study or work'));
   label.htmlFor='chapter-pathway';
   const select=el('select');
   select.id='chapter-pathway';
   for(const [key,route] of routes){
    const option=el('option',undefined,t({vocational:'Paid apprenticeship',work:'Salaried job',independent:'Independent work'}[key]??route.label));
    option.value=key;
    select.append(option);
   }
   select.value=pathway;
   select.onchange=()=>{
    apply({...getState(),pathway:select.value});
    onChosen();
   };
   row.append(label,select);
   selects.append(row);
  }
  let compactRoad=null;
  if(!quick.hidden&&s.age>=25&&canStop(s)){
   const stops=dealtStops(s);
   if(stops.length){
    const row=el('div','chapter-pathway chapter-stop');
    const label=el('label',undefined,t('A stop on the road'));
    label.htmlFor='chapter-stop';
    row.id='chapter-road-field';
    const select=el('select');
    select.id='chapter-stop';
    const stay=el('option',undefined,t('Stay close to home'));
    stay.value='';
    select.append(stay);
    for(const id of stops){
     const opt=el('option',undefined,t(STOPS[id].label));
     opt.value=id;
     select.append(opt);
    }
    select.value=roadPlans(s).find(x=>x.age===s.age)?.id??'';
    if(compact.matches){
     roadToggle.textContent=t('Road stop')+(select.value?' ✓':'');
     roadToggle.setAttribute('aria-expanded',String(!!local.roadOpen));
     row.hidden=!local.roadOpen;
     compactRoad=row;
    }
    select.onchange=()=>{
     apply(setStop(getState(),select.value||null));
     onChosen();
    };
    row.append(label,select);
    if(!compactRoad)selects.append(row);
   }
  }
  if(selects.children.length){
   quick.append(selects);
   if(pathwayFocused)selects.querySelector('#chapter-pathway')?.focus({preventScroll:true});

  }
  const dareFocused=document.activeElement?.dataset.dare,dares=quick.hidden?[]:dealtDares(s);
  if(dares.length){
   const box=el('div','chapter-dares'),name=el('p','chapter-stake',t('Take a dare, or don’t.')+' · '+t('Done: wellbeing {a}. Not done: {b}.').replace('{a}',signed(DARE_KEPT)).replace('{b}',signed(DARE_BROKEN))),taken=dareAt(s)?.id;name.id='chapter-dares-title';
   box.setAttribute('role','group');box.setAttribute('aria-labelledby',name.id);box.append(name);
   for(const id of dares){const b=el('button','chapter-dare',t(DARES[id].label)+(DARES[id].about?' · '+t(axisName(AXES.find(a=>a.key===DARES[id].about(s)))):''));b.type='button';b.dataset.dare=id;b.setAttribute('aria-pressed',String(taken===id));b.onclick=()=>apply(takeDare(getState(),id));box.append(b);}
   if(taken){const sure=dareOnPlan(s);box.append(el('p','chapter-stake',t(sure===null?'The years decide.':sure?'This plan does it.':'This plan does not get there.')));}
   quick.append(box);if(dareFocused)box.querySelector('[data-dare="'+dareFocused+'"]')?.focus({preventScroll:true});
  }
  if(selected&&!quick.hidden)quick.querySelector('[data-chapter-plan="'+selected+'"]')?.focus({preventScroll:true});
  watchButton.hidden=blocked||(!chosen&&!advanced);
  commit.disabled=!blocked&&!chosen&&!advanced;
  if(!blocked)commit.textContent=t('Live to age {n} →').replace('{n}',s.age+5);

  const cards=[],locks=locksFor(s),year=birthYearOf(s);
  const climate=year!==null&&s.age>=15?climateLines(year+s.age)[0]:null;
  // Focus
  {const c=card('Work on'),pick=local.main;let i=cards.length;for(const a of AXES){const tag=a.key===local.main?'Main':a.key===local.second?'Second':locks[a.key]!==undefined?'Held':'';c.append(option(axisName(a),a.key===local.main||a.key===local.second,()=>{const was={...local};if(local.main===a.key){local.main=local.second;local.second=undefined;}else if(local.second===a.key)local.second=undefined;else if(!local.main)local.main=a.key;else local.second=a.key;apply({...getState(),effort:effortFrom(local.main,local.second,locks)});onChosen();if(!was.second&&local.second)after(i);},[s.effort[a.key]+'/10',tag].filter(Boolean).join(' · ')));}void pick;cards.push(c);}
  // Priority
  {const list=prioritiesFor(s.age);if(list.length){const c=card('Put first'),i=cards.length;for(const id of list)c.append(option(PRIORITIES[id].label,s.profile.priority===id,()=>{const fx=PRIORITIES[id];apply({...getState(),profile:{...getState().profile,priority:id,aim:fx.aim,focus:fx.focus}});onChosen();after(i);}));cards.push(c);}}
  // Road
  {if(routes.length>1||routes.length===1&&pathway==='college'){const c=card('Study or work'),i=cards.length,cur=pathway;if(routes.length>1)for(const[k,r]of routes)c.append(option(r.label,k===cur,()=>{apply({...getState(),pathway:k});onChosen();if(k!=='college')after(i);}));if(cur==='college'){const label=el('label','plan-field','Field of study');const sel=el('select');sel.id='plan-major';const none=el('option',undefined,'Undecided');none.value='';sel.append(none);for(const[k,m]of Object.entries(MAJORS)){const o=el('option',undefined,m.label);o.value=k;sel.append(o);}sel.value=s.major??'';sel.onchange=()=>{apply({...getState(),major:sel.value||undefined});};label.append(sel);c.append(label);}cards.push(c);}}
  // What you are secretly after: dealt three, keep two.
  const currentGoals=activeGoals(s);
  if(canChooseGoals(s)){const c=card('What you are secretly after');for(const id of dealtGoals(s.seed))c.append(option(t(GOALS[id].label),currentGoals.includes(id),()=>{const cur=activeGoals(getState()),next=cur.includes(id)?cur.filter(x=>x!==id):[...cur,id].slice(-2);apply(setGoals(getState(),next));onChosen();},t('{n} pts').replace('{n}',String(GOALS[id].pts))));c.append(el('p','plan-key',t('Keep two. Nobody sees them until the end.')));cards.push(c);}
  // One stop on the road, if the budget leaves room for it.
  if(s.age>=15){const c=card('A stop on the road'),here=roadPlans(s).find(x=>x.age===s.age)?.id,ok=canStop(s);if(ok)for(const id of dealtStops(s))c.append(option(t(STOPS[id].label),here===id,()=>{apply(setStop(getState(),id));onChosen();}));else c.append(el('p','plan-key',t('Nothing left over for the road. Spend more on fun to stop.')));if(currentGoals.length)c.append(el('p','plan-key',t('Chasing: {goals}').replace('{goals}',currentGoals.map(id=>t(GOALS[id]?.label??id)).join(' · '))));c.append(el('p','plan-key',t('Stops visited: {n}').replace('{n}',visitedStops(s).length)));cards.push(c);}
  // Money
  if(s.finance&&s.age>=15){const c=card('Your money'),i=cards.length,b=s.finance.budget;for(const[,label,v]of BUDGETS)c.append(option(label,b&&b.save===v.save&&b.fun===v.fun&&b.learn===v.learn,()=>{apply(setBudget(getState(),v));onChosen();after(i);},`${v.save} / ${v.fun} / ${v.learn}`));c.append(el('p','plan-key','Save / fun / learn, % of income'));{const out=outlookLine(s,t);if(out)c.append(el('p','plan-key plan-outlook',out));}
   if(s.age>=20){const pct=s.finance.goldPct??0,g=el('div','plan-row');g.append(el('span','plan-row-label',t('Gold')));const seg=el('div','plan-seg');for(const v of GOLD_PCTS){const b=el('button','plan-seg-btn',v+'%');b.type='button';b.setAttribute('aria-pressed',pct===v?'true':'false');b.onclick=()=>{apply(setGoldPct(getState(),v));onChosen();};seg.append(b);}g.append(seg);c.append(g);if(pct){const y=(birthYearOf(s)??1981)+s.age,income=monthlyFlow(s,s.history?.at(-1)).income,baht=Math.round(income*60*pct/100);c.append(el('p','plan-key',t('Next 5 years: ฿{a} into gold, at ฿{p} a baht-weight today').replace('{a}',baht.toLocaleString('en')).replace('{p}',goldPrice(y).toLocaleString('en'))));}}
   const bill=s.finance.receipts.findLast(r=>r.kind==='period'&&r.age===s.age);
   if(bill)c.append(el('p','plan-key',t('Earned {x}, spent {y}.')
    .replace('{x}','฿'+bill.income.toLocaleString('en'))
    .replace('{y}','฿'+bill.expense.toLocaleString('en'))));
   cards.push(c);}
  // Habits
  if(s.age>=15){const c=card('How you live');const set=(k,v)=>{local.door=false;apply({...getState(),profile:{...getState().profile,[k]:v}});onChosen();};const row=(label,k,opts)=>{const g=el('div','plan-row');g.append(el('span','plan-row-label',label));const r=el('div','plan-seg');for(const[v,tx]of opts){const b=el('button','plan-seg-btn',tx);b.type='button';b.setAttribute('aria-pressed',s.profile[k]===v?'true':'false');b.onclick=()=>set(k,v);r.append(b);}g.append(r);c.append(g);};row('Temple','religion',[['practice','Go'],['explore','Sometimes'],['none','No']]);if(s.age>=20){row('Smoke','smoke',[['no','No'],['yes','Yes']]);row('Drink','drink',[['no','No'],['social','Yes']]);
    // The door in the set. It ends the life you were playing, so it takes two taps.
    const door=option(local.door?t('Yes. Leave everything.'):t('Leave the world for the temple'),!!local.door,()=>{if(!local.door){local.door=true;draw();return;}apply(leaveWorld(getState()));},local.door?t('You cannot come back from this.'):undefined);door.dataset.door='1';c.append(door);}cards.push(c);}
  // Home: a step up, stay, or a step down. Only the home the family lives in moves on the ladder.
  if(ladderOpen(s)){const c=card('Where you live'),i=cards.length,was=rungAt(s,s.age-.5),now=s.finance.rung??birthRung(s),income=monthlyFlow(s,s.history?.at(-1)).income;for(const[to,verb]of [[was+1,'Move up: '],[was,'Stay: '],[was-1,'Move down: ']]){if(to<0||to>TOP)continue;const can=to<=was||canAfford(to,income),b=option(t(verb)+t(RUNGS[to].label),to===now,()=>{apply(setRung(getState(),to));onChosen();after(i);},can?'฿'+RUNGS[to].rent.toLocaleString('en')+t(' a month'):t('Rent is too high for this income'));b.disabled=!can;c.append(b);}cards.push(c);}
  renderYearPanel(world,s,t);renderLifePath(path,s,t);
  if(blocked)world.hidden=path.hidden=true;
  {const warn=lifeWarning(s,t);if(warn&&cards[0])cards[0].append(el('p','plan-key plan-warning',warn));}
  const goalLine=!advanced&&!blocked&&s.age>=20&&currentGoals.length?el('p','chapter-receipt chapter-goals',t('Chasing: {goals}').replace('{goals}',currentGoals.map(id=>t(GOALS[id]?.label??id)).join(' · '))):null;
  const restoreSwitchFocus=document.activeElement===switcher;
  if(sideAction)commitHome.append(commit);
  const offer = !blocked && careerOffer?.(s);
  // On a phone the foot stays in reach, so it carries only what can be pressed.
  const small=globalThis.matchMedia?.('(max-width:720px)').matches&&!quick.hidden,records=[...(receipt&&!advanced&&!blocked?[receipt]:[]),...(goalLine?[goalLine]:[])];
  const tiny=small&&matchMedia('(max-width:360px)').matches;
  // Larger words need the room more than the second-rank controls do, so those wait under the answers.
  const size=document.documentElement.dataset.textSize,crowded=tiny&&(size==='extra'||size==='large'),road=compactRoad?[roadToggle,compactRoad]:[];
  foot.replaceChildren(...(sideAction?[]:[commit]),...(offer&&!small?[offer]:[]),...(crowded?[]:road),
   ...(small?tiny?[]:[switcher]:[watchButton,switcher]));
  if(!small&&!advanced&&!blocked){const said=el('figcaption','path-said');said.append(...records);if(records.length){path.append(said);path.hidden=false;}}
  if(small){const more=el('div','chapter-more');more.append(...(crowded?road:[]),...(tiny?[switcher]:[]),...(offer?[offer]:[]),watchButton);quick.append(more,...(eraLine?[eraLine]:[]),...records);const pick=quick.querySelector(':scope>.chapter-selects');if(pick&&heading.parentElement===quick)heading.after(pick);}
  if(advanced&&rememberedRide)foot.append(rememberedRide);
  if(stopFocused)document.getElementById('chapter-stop')?.focus({preventScroll:true});
  if(commitFocused)commit.focus({preventScroll:true});
  if(restoreSwitchFocus&&!blocked)switcher.focus({preventScroll:true});
  const latestAge=row?.from;
  if(advanced&&!blocked&&canRewind(latestAge)){
   const goBack=el('button','chapter-watch chapter-rewind',t('Replay from age {n} →').replace('{n}',latestAge));
   goBack.type='button';
   goBack.onclick=()=>rewind(latestAge);
   foot.append(goBack);
  }commit.hidden=false;
  const controls='button,select';
  const activeCard=strip.children[shown],focused=document.activeElement;
  const focusIndex=activeCard?.contains(focused)?Array.from(activeCard.querySelectorAll(controls)).indexOf(focused):-1;
  const left=strip.scrollLeft;if(shown>=0&&strip.children[shown])measure.unobserve(strip.children[shown]);strip.replaceChildren(...cards);strip.scrollLeft=left;
  steps.replaceChildren(...cards.map((c,i)=>{const b=el('button','plan-step',c.firstChild.textContent);b.type='button';b.onclick=()=>go(i);return b;}));
  shown=-1;if(advanced&&!blocked)mark();else fit(-1);
  if(focusIndex>=0)strip.children[shown]?.querySelectorAll(controls)[focusIndex]?.focus({preventScroll:true});
 }
 const measure=new ResizeObserver(()=>fit(shown));
 measure.observe(steps);measure.observe(foot);measure.observe(quick);measure.observe(tools);
 function mark(){
  const first=strip.children[0];
  if(!first)return;
  if(strip.hidden)return;
  const i=Math.min(strip.children.length-1,Math.round(strip.scrollLeft/(first.offsetWidth+8)));
  if(i===shown)return;
  const old=strip.children[shown],moveFocus=old?.contains(document.activeElement);
  if(old)measure.unobserve(old);
  [...steps.children].forEach((button,n)=>{
   button.setAttribute('aria-current',n===i?'step':'false');
   strip.children[n].inert=n!==i;
  });
  shown=i;
  measure.observe(strip.children[i]);
  const active=steps.children[i];
  steps.scrollLeft=active.offsetLeft-steps.offsetLeft-16;
  if(moveFocus)active.focus({preventScroll:true});
  fit(i);
 }
 // On a phone the panel is as tall as the card on show. The rest belongs to the world.
 function fit(i){
  const body=document.body,v=body.dataset.consoleView;
  if(body.classList.contains('decision-open'))return;
  if(root.hidden||(v&&v!=='plan')){strip.style.height='';body.style.removeProperty('--rpg-height');return;}
  const c=strip.children[i],dock=root.closest('.rpg-dock');if(!dock)return;
  if(innerWidth>=1280||besideWorld.matches){strip.style.height=c?c.offsetHeight+'px':'';body.style.removeProperty('--rpg-height');
   // The record of the life is shown whole or it waits in History: first the year steps aside, then the lines, then the captions.
   const column=root.closest('#console-plan'),over=()=>column&&column.scrollHeight>column.clientHeight+2;
   root.classList.remove('no-year','no-said','no-path');for(const step of ['no-year','no-path','no-said'])if(over())root.classList.add(step);
   // Still too tall: the panel scrolls, and the way on is held at its foot.
   root.classList.toggle('foot-holds',!!over());return;}
  root.classList.remove('no-year','no-said','no-path');
  const panel=!quick.hidden?quick:!strip.hidden?strip:foot;
  const top=panel.getBoundingClientRect().top-dock.getBoundingClientRect().top;
  const tail=tools.offsetHeight+(panel===foot?0:foot.offsetHeight)+(c?0:6)+20;
  const content=c?c.offsetHeight:panel.offsetHeight;
  const portraitPhone=matchMedia('(max-width: 480px) and (orientation: portrait)').matches;
  const limit=Math.round(innerHeight*.53);
  let budget=limit;
  if(portraitPhone){
   // Long native-script rows can wrap on different fonts. Give first-screen
   // space to the choices, with the foot under them, before the optional dare or receipt.
   const scrollTop=root.closest('#console-plan')?.scrollTop??0;
   const reach=part=>part?Math.ceil(part.getBoundingClientRect().bottom-dock.getBoundingClientRect().top+scrollTop+foot.offsetHeight+4):0;
   // The choices always clear the foot. The dares may too, as long as the world keeps its share of the screen.
   const spare=Math.floor(innerHeight*.54-(document.querySelector('.stage')?.getBoundingClientRect().top??0));
   // A line of type is shown whole or not at all, so the panel ends after the dares or after the choices, never through one.
   // A chapter that has just been lived has no choices to end after.
   const choicesEnd=reach(quick.querySelector('.chapter-choices'))||Math.round(innerHeight*.45),daresEnd=reach(quick.querySelector('.chapter-dares'));
   budget=panel===quick?(daresEnd&&daresEnd<=Math.min(limit,spare)?daresEnd:Math.min(limit,choicesEnd)):Math.min(limit,Math.round(innerHeight*.45));
  }
  const h=Math.min(budget,Math.ceil(top+content+tail));
  strip.style.height=c?Math.max(44,h-top-tail)+'px':'';
  body.style.setProperty('--rpg-height',h+'px');
 }
 for(const query of [compact,shortLandscape])query.addEventListener('change',()=>{if(!root.hidden)draw();});
 addEventListener('resize',()=>fit(shown));new MutationObserver(()=>fit(shown)).observe(document.body,{attributes:true,attributeFilter:['data-console-view']});
 strip.addEventListener('scroll',()=>requestAnimationFrame(mark),{passive:true});
 return {focus(){(quick.hidden?switcher:quick.querySelector('h2'))?.focus({preventScroll:true});},draw(){root.hidden=false;document.body.classList.add('has-plan');draw();},hide(){if(root.hidden)return;root.hidden=true;document.body.classList.remove('has-plan','chapter-side-action');commitHome.append(commit);fit(shown);}};
}
