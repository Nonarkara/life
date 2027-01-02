import {isJulyDemo,julyDemoURL} from './july-demo-link.js';
import {julyDemoStart,julyDemoStorage} from './july-demo.js';
import {crisisHousehold} from './crisis-chapter.js';
import {chapterPathways} from './chapter-play.js';
import {isSchoolPreviewLife,openAtNine,schoolOutcomeRow} from './school-preview.js';
import {createBirthMap} from './birth-opening.js';
import {keepDisplacedLife,keepTurningPoint,loadTurningPoint,readTurningPoints,turningPointURL,turningPointScene} from './turning-points.js';
import {drawBirth} from './birth-draw.js';
import {familyGuardians,familyRecord,localName} from './family-record.js';
import {renderEncounterChoices} from './encounter-view.js';
import {SET_CLOSE} from './market-moments.js';
import {initLifePlan} from './life-plan.js';
import {initTopConsole} from './top-console.js';
import {dailyDateFor,encodeBirth} from './birthcode.js';
import {journeySnapshot,nextJourneyEvent} from './journey.js';
import {initLifeEventView} from './life-event-view.js';
import {enableLifeEvents} from './life-events.js';
import {pendingChildChoice,nextChildAge,chooseChild,skipChildIntro,childYearSeconds,CHILD_TUTORIAL,childReceipt,acknowledgeChild} from './childhood-choices.js';
import {initChildhoodView} from './childhood-view.js';
import {choiceSymbol,choiceSymbolKey,questionCategory,questionCategoryBadge} from './choice-symbols.js';
import {decisionTempo} from './decision-tempo.js';
import {initDecisionStage} from './decision-stage.js';
import {createEncounterBanner} from './encounter-plate.js';
import {saveSession} from './save.js';
import {openRouteView} from './route-view.js';
import {placeDeckAction} from './deck-action.js';
import {resetProfileFields} from './profile-editor.js';
import {deckFinance,deckBaht} from './deck-model.js';
import {refreshMarketPrompt} from './market-evidence.js';
import {MAJORS} from './life-choices.js';
import {household,region,regionAt,appearance,regionIdFor} from './regions.js';
import {outfitFor} from './moment-plan.js';
import {initPersonalConsole} from './personal-console.js';
import {initMusic} from './music.js';
import {playSfx} from './sfx.js';
import {DISTRICTS} from './locations.js';
import {FOCUSES,FOCUS_HINTS,focusEvidence} from './motivations.js';
import {initConsole} from './console.js';
import {openFinance,choiceAvailable,netWorth,monthlyFlow,setBudget} from './finance.js';
import {renderEnding,balanceRecap} from './ending.js';
import {rememberedMoments,chapterStory} from './recap.js';
import {chapterStoryView} from './chapter-story.js';
import {dramaLine} from './life-drama.js';
import {questionFor,namePartner} from './people.js';
import {rememberedLeagueWinner} from './replay-echoes.js';
import {newStory,encounterById,storyContext,storyText,resolveEncounter,setFamiliar,familiarIds} from './encounters.js';
import {metScenes,rememberScenes} from './scene-memory.js';
import {availablePathways,PATHWAYS} from './pathways.js';
import {pendingPivots,pivotById,applyPivot,locksFor,openOptions,ERAS} from './pivots.js';
import {verdictTitle} from './life-verdict.js';
import {keepPoint,forgetAfter,metFor,pointAges,goBack,timesBack} from './checkpoints.js';
import {inWorldOrder} from './option-order.js';
import {stationAlternatives} from './alternatives.js';
import {childhoodChapter,wombMarkup} from './childhood.js';
import {TRAITS,personality,capacities,capacityHistory,comparison} from './personality.js';
import {t,initSettings,preferences,localise,selectedLanguageReady,renderedLanguage} from './i18n.js';
import {setKin} from './kin.js';
import {eventsFor,eventsForAccount,lifeMood} from './events.js';
import {lifeMoodAt} from './events.js';
import {symbolPaths,symbolMarkup} from './event-graphics.js';
import {AXES,balanced,begin,transfer,live,replay,previousLife,validate,sanitiseProfile,goals,rand,lockedEffort,projectedSkillGains} from './sim.js';
import {choiceIllustration,eventMotifFor,updateChoiceIllustrations} from './choice-illustration.js';
import {drawWorld} from './world.js';
import {bangkokDeparture,createDeparture,DEPARTURE_WINDOW} from './departure.js';
import {drawDeck,arrangeDeck} from './life-deck.js';
import {initTransport} from './transport.js';
import {paletteFor,setPalette} from './palettes.js';
import {ikigai} from './ikigai.js';
import {holdingsValue} from './investments.js';
import {routine,routineContext,routineCaption,reviewSceneTime} from './routines.js';
import {PRIORITIES} from './priorities.js';
import {becauseOf} from './picked-scenes.js';
import {thaiEraForState,HISTORICAL_COHORTS,birthYearOf} from './thai-history.js';
import {headlinesFor} from './world-headlines.js';
import {worldLine as worldLineParts} from './world-line.js';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';let state,age=0,speed=2,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,mode='world',tab='priorities',travel=null,elapsed=0,lastTime=0,lastPaint=0,dirty=true,lastCheckpoint=0,arrival=0,childView=null,lastReadoutAge=-1;
// Device scene memory is set before the first scene is offered on load (journey restore included).
const requested=new URL(location.href),july=isJulyDemo(requested.searchParams);
const motorbikePreview=!july&&requested.searchParams.get('chapter')==='motorbike';
setFamiliar(july||motorbikePreview?[]:metScenes());
let store=null;try{store=motorbikePreview?sessionStorage:localStorage;}catch{}
if(july){
 store=julyDemoStorage(store);
 document.body.classList.add('july-demo');
 $('reset').textContent='Back to July 1997';
}
const writer=saveSession(store,validate),saved=writer.initial;
let saveIssue='';
const turningId=july||motorbikePreview?null:requested.searchParams.get('turning');
let restored=turningId?loadTurningPoint(store,turningId,validate):null;
if(restored){
 const result=writer.write(restored.state,life=>keepDisplacedLife(store,life,familiarIds()));
 if(result!=='saved'){restored=null;saveIssue=result;}
}
if(turningId){requested.searchParams.delete('turning');history.replaceState(null,'',requested);}
const previewStart=motorbikePreview&&!saved.life?(await import('./motorbike-preview.js')).chapterOpening():null;
state=restored?.state??saved.life??previewStart??(july?julyDemoStart():drawBirth({},{varied:true}));
// The featured comparison assembles multiple translated phrases before display.
if(july||isSchoolPreviewLife(state))await selectedLanguageReady().catch(()=>{});
if(july){
 const loading=document.createElement('p');
 loading.className='july-world-loading';
 loading.textContent=t('Loading the Yaowarat shophouse…');
 loading.setAttribute('role','status');
 document.querySelector('.stage').append(loading);
}
age=state.stage==='birth'?(state.progressAge??state.age):state.age;
if(!state.journey)elapsed=reviewSceneTime(state)??elapsed;
if(july){
 paused=true;elapsed=0;
 if(!saved.life&&(saved.unreadable?writer.write(state,()=>true):writer.write(state))==='saved'){
  keepCurrentPoint(true,[]);
 }
}
if(schoolOutcomeRow(state))paused=true;
if(restored){
 setFamiliar(restored.met);
 keepCurrentPoint(true,restored.met);
 paused=true;tab='questions';
}
// A life that keeps its reviews also keeps the scene memory it began with, so going back after a reload meets the same scenes.
{const met=metFor(store,state.seed,state);if(met)setFamiliar(met);}
if(state.stage==='birth'){speed=1;paused=false;if(age>=6&&!state.childhood)state={...state,childhood:{origin:{cash:state.cash,health:state.health,wellbeing:state.wellbeing},choices:[],startsAt:Math.min(10,Math.ceil(age))}};}
const recordedDay=dailyDateFor(state);if(recordedDay&&state.dailyDay===undefined)state={...state,dailyDay:recordedDay};state=enableLifeEvents(state);state=refreshMarketPrompt({...state,story:state.story??newStory(state.seed)});state=openFinance(state);if(state.journey){const next=live(state);if(next!==state){travel={from:state.age,to:next,handled:[...state.journey.handled]};age=state.journey.progress;paused=true;}}let consoleUI,personalUI;const music=initMusic({getMood:()=>lifeMood(state)});
const TUTORIAL_KEY='life-tutorial-v1';
const OPENING_SECONDS=5;
const hasTutorial=()=>{try{return store?.getItem(TUTORIAL_KEY)==='seen';}catch{return false;}};
const rememberTutorial=()=>{try{store?.setItem(TUTORIAL_KEY,'seen');}catch{}};
const mapHolder=$('birth-map');
let drawBirthMap;
const startOpening=()=>{
 arrival=OPENING_SECONDS;
 drawBirthMap=undefined;
 $('arrival-choice').hidden=hasTutorial();
};
mode=state.stage==='recap'?'course':'world';
$('womb').innerHTML=wombMarkup;
if(state.stage==='birth'&&age<.1)startOpening();
$('arrival-choice').onclick=()=>{arrival=0;skipTutorial();};
function skipTutorial(){
 rememberTutorial();
 state=skipChildIntro(state);age=6;childView=null;dismissedDecision=null;paused=false;render();
}
function showBirthOpening(dt){
 const mapPhase=arrival<=3;
 $('arrival').dataset.phase=mapPhase?'map':'womb';
 $('womb').hidden=mapPhase;
 mapHolder.hidden=!mapPhase;
 $('arrival-count').hidden=mapPhase;
 $('arrival-caption').textContent=mapPhase?t(state.birth.place):t('Before your first breath.');
 $('map-credit').hidden=!mapPhase;
 if(mapPhase){
  drawBirthMap??=createBirthMap(mapHolder,state);
  drawBirthMap((3-arrival)/2.4,preferences.motion||matchMedia('(prefers-reduced-motion: reduce)').matches);
 }else $('arrival-count').textContent=String(Math.ceil(arrival-3)||1);
 arrival=Math.max(0,arrival-dt);
 if(arrival===0&&hasTutorial()&&!state.childhood?.choices.length)skipTutorial();
}
const money=v=>'฿'+v.toLocaleString('en');function svgEl(tag,attrs={},text){const el=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;}
function save(){
 const result=writer.write({...state,journey:journeySnapshot(state,travel,age),
  progressAge:state.stage==='birth'?age:state.age});
 if(result==='saved'&&!july&&!motorbikePreview)rememberScenes(state);
 showSaveStatus(result==='saved'?saveIssue:result);
}
function keepCurrentPoint(fresh=false,met=null){
 if(!writer.status())keepPoint(store,state,fresh,met);
}
function showSaveStatus(issue){
 const status=$('save-status');
 status.hidden=!issue;
 if(!issue)return;
 const message=t(issue==='changed'?'This life changed in another tab. Reload to continue from the saved version.':
  issue==='unreadable'?'Your earlier life could not be opened. Its original save is still in this browser.':
  issue==='archive'?'The earlier life could not be archived. It is still the active save.':
  'This browser could not save the session. Allow local storage, then try again.');
 if(status.textContent!==message)status.textContent=message;
 return message;
}
function radar(){const el=$('radar');el.replaceChildren();const point=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/5;return[150+Math.cos(a)*75*v/10,112+Math.sin(a)*75*v/10]};const poly=v=>AXES.map((a,i)=>point(i,typeof v==='number'?v:v[a.key]).join(',')).join(' ');for(const ring of [2,5,10])el.append(svgEl('polygon',{points:poly(ring),fill:'none',stroke:'var(--line)','stroke-width':.7}));AXES.forEach((a,i)=>{const q=point(i,10);el.append(svgEl('line',{x1:150,y1:112,x2:q[0],y2:q[1],stroke:'var(--line)','stroke-width':.7}));const t=point(i,13);el.append(svgEl('text',{x:t[0],y:t[1]+4,'text-anchor':'middle'},a.key==='iq'?'IQ':a.key==='eq'?'EQ':a.label));});if(state.original)el.append(svgEl('polygon',{points:poly(state.original),fill:'none',stroke:'#52635b','stroke-width':1,'stroke-dasharray':'3 3'}));el.append(svgEl('polygon',{points:poly(state.effort),fill:'var(--amber)','fill-opacity':.25,stroke:'var(--accent-ink)','stroke-width':2}));el.setAttribute('aria-label','Ten-point allocation: '+AXES.map(a=>a.label+' '+state.effort[a.key]).join(', '));}
function allocations(){state={...state,effort:lockedEffort(state)};const root=$('allocation');root.replaceChildren();const locks=locksFor(state),first=state.profiles.length===0&&!state.intake;const routes=availablePathways(state.age,state),route=routes.some(([k])=>k===state.pathway)?state.pathway:(state.age<20?'school':'work'),source={...state,pathway:route},projInfo=projectedSkillGains(source);for(const a of AXES){const row=document.createElement('div');row.className='allocation-row';const label=document.createElement('span'),short=a.key==='iq'?'IQ':a.key==='eq'?'EQ':a.label;label.textContent=short;let meta=null;if(!first){meta=document.createElement('small');meta.className='axis-rate';const gain=projInfo.gains[a.key];meta.textContent=(gain>=0?'+':'')+gain;meta.title=t('Predicted five-year skill gain');meta.setAttribute('aria-label',t('Predicted five-year skill gain')+': '+meta.textContent);}const output=document.createElement('output');output.setAttribute('aria-live','polite');output.textContent=state.effort[a.key];const minus=document.createElement('button'),plus=document.createElement('button');for(const[b,d,t]of [[minus,-1,'−'],[plus,1,'+']]){b.type='button';b.dataset.point=a.key+':'+d;b.textContent=t;b.setAttribute('aria-label',(d>0?'Add one point to ':'Remove one point from ')+a.label);b.disabled=transfer(state.effort,a.key,d,locks)===state.effort;b.onclick=()=>{const point=b.dataset.point;state={...state,effort:transfer(state.effort,a.key,d,locks)};render();const same=document.querySelector(`[data-point="${point}"]`);(same&&!same.disabled?same:document.querySelector(`[data-point="${a.key}:${-d}"]`))?.focus({preventScroll:true});};}// One fact per column: the points you give, then what they become in five years.
 row.append(label,minus,output,plus,meta??document.createElement('span'));if(locks[a.key]!==undefined){const held=document.createElement('span');held.className='allocation-lock';held.textContent='held at '+locks[a.key]+' by your answer';row.append(held);}root.append(row);}
 let proj=$('period-projection');if(!proj){proj=document.createElement('div');proj.id='period-projection';proj.className='period-projection';root.after(proj);}
 // The forecast sits beside the table when there is room and wraps below it on a phone.
 if(!root.parentElement.classList.contains('plan-pair')){const pair=document.createElement('div');pair.className='plan-pair';root.before(pair);pair.append(root,proj);}
 // The life console drives these same rules; the table above stays as its fallback and its record.
 {let deck=$('life-deck');if(!deck){deck=document.createElement('div');deck.id='life-deck';root.parentElement.before(deck);}
  deck.hidden=first||state.stage!=='review';
  // The deck shows the five-year gain itself; the heading note would repeat it.
  const note=$('gain-note');if(note&&!deck.hidden)note.hidden=true;
  if(!deck.hidden){const b=state.finance?.budget;
   const finances=deckFinance(state);
   const channels=AXES.map(a=>({label:a.key==='iq'?'IQ':a.key==='eq'?'EQ':a.label,value:String(state.effort[a.key]),stepAmount:1,detail:(projInfo.gains[a.key]>=0?'+':'')+projInfo.gains[a.key],detailLabel:'By age '+(state.age+5),minimum:locks[a.key],can:d=>transfer(state.effort,a.key,d,locks)!==state.effort,step:d=>{state={...state,effort:transfer(state.effort,a.key,d,locks)};render();}}));
   if(b&&state.age>=15)for(const [k,label] of [['save','Save'],['fun','Fun'],['learn','Learn']]){const next=d=>setBudget(state,{...b,[k]:b[k]+5*d});channels.push({label,value:b[k]+'%',stepAmount:5,detail:deckBaht(finances?.[{save:'saved',fun:'fun',learn:'learn'}[k]]??0),detailLabel:'per month',can:d=>next(d)!==state,step:d=>{state=next(d);render();}});}
   const status=[['Health',Math.round(state.health)+' / 100'],['Mood',Math.round(state.wellbeing)+' / 100']];if(finances)status.push(['Cash runway',finances.runway===null?'—':finances.runway+(finances.runway===1?' month':' months')],['Funds held',deckBaht(finances.holdings)],['Debt',deckBaht(finances.debt)]);
   const money=finances;
   const reading=ikigai(state),ik=reading&&{score:reading.score,parts:[['Love',reading.parts.love],['Good at',reading.parts.good],['Gives',reading.parts.world],['Sustains',reading.parts.paid]]};
   // Waiting questions are announced by the action bar, so the deck does not repeat them.
   drawDeck(deck,state,{channels,status,money,ikigai:ik,aim:state.profile.aim,projection:projInfo,eraLabels:Object.fromEntries(AXES.map(a=>[a.key,a.label])),aimDescription:goals[state.profile.aim],setAim:k=>{state={...state,profile:sanitiseProfile({...state.profile,aim:k},state.age)};render();}});}
  document.querySelector('.allocation-heading')?.toggleAttribute('hidden',!deck.hidden);}
 proj.replaceChildren();
 const flow=state.age>=15?monthlyFlow(source,{pathway:route}):null;
 const notes=[];
 if(projInfo.growth<1)notes.push('×0.75 low contentment');
 if(state.pivotFlags?.meritScholar&&route==='college')notes.push('+2 scholarship learning');
 if(projInfo.financeLearning>0)notes.push('+'+projInfo.financeLearning+' study budget');
 const p1=document.createElement('p');p1.className='projection-line';p1.textContent=first?'Starting shape · 10 points across body, mind and drive':'';if(first)proj.append(p1);
 if(flow){const p2=document.createElement('p');p2.className='projection-line';p2.textContent=flow.source+': '+money(flow.income)+' / month · essentials '+money(flow.essential)+' / month';proj.append(p2);}
 const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='How this projection works';details.append(summary);
 const explanation=document.createElement('p');explanation.textContent='Authored scenario estimate, not a real-life prediction. Includes study budget and scheduled consequences; new choices can change it.';details.append(explanation);
 const rates=document.createElement('p');rates.textContent=t('Age multipliers')+': '+AXES.map(a=>t(a.label)+' ×'+projInfo.eraWeights[a.key]).join(' · ');details.append(rates);
 if(notes.length){const note=document.createElement('p');note.textContent=notes.join(' · ');details.append(note);}proj.append(details);
 radar();}
function field(key,label,options){const wrap=document.createElement('div');wrap.className='profile-field';const l=document.createElement('label');l.textContent=label;l.htmlFor='profile-'+key;const select=document.createElement('select');select.id='profile-'+key;select.name=key;select.setAttribute('aria-label',label);for(const[value,text]of options){const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o);}select.value=state.profile[key]??(key==='focus'?'none':'');select.onchange=()=>{state={...state,profile:sanitiseProfile({...state.profile,[key]:select.value},state.age)};render();document.querySelector(`[name="${key}"]`)?.focus({preventScroll:true});};wrap.append(l,select);$('profile-fields').append(wrap);}
// Offers are available at the current review. Opening one is a UI action.
function availableOffer(life, kind) {
 if (life.stage !== 'review' || travel || july || life.story?.pending || pendingPivots(life).length) return;
 return pendingPivots(life, {includeOffers: true, includeLeague: kind === 'league'}).find(pivot => pivot[kind]);
}

let offerVisit = restored && pendingPivots(state, {includeOffers: true, includeLeague: true})
 .find(pivot => pivot.id === turningPointScene(restored) && !pendingPivots(state).some(required => required.id === pivot.id));
const shownPivots = life => offerVisit ? [offerVisit] : pendingPivots(life);

function offerLink(life, kind) {
 const offer = availableOffer(life, kind);
 if (!offer) return null;
 const button = document.createElement('button');
 button.type = 'button';
 button.id = {league: 'football-seasons', market: 'market-offer', job: 'career-offer'}[kind];
 const label = t({league: 'Football seasons', market: 'Stock market', job: 'Job offer'}[kind]);
 button.textContent = kind === 'league' ? label : label + ' · ' + offer[kind];
 if (kind === 'job') button.className = 'chapter-watch';
 button.onclick = () => {
  const current = availableOffer(state, kind);
  if (current?.id !== offer.id) return;
  offerVisit = current;
  tab = 'questions';
  consoleUI.select('plan');
  render();
 };
 return button;
}
// The two hard questions at this station. A question is answered by choosing,
// not by adjusting, and the answer holds for the five years that follow.
function questions(){
 const root=$('questions');root.replaceChildren();
 const waiting=shownPivots(state),answered=offerVisit?[]:(state.pivots??[]).filter(r=>r.station===state.age);
 if(!waiting.length){
  const done=document.createElement('p');done.className='fine';done.textContent='The questions at this station are answered. The answers hold for these five years.';root.append(done);
  for(const record of answered){const line=document.createElement('p');line.className='pivot-answer';line.textContent=record.note;root.append(line);}return;
 }
 const pivot=waiting[0],card=document.createElement('section');card.className='pivot';
 const progress=document.createElement('p');progress.className='decision-progress';progress.textContent=t('Decision {n} of {total}').replace('{n}',answered.length+1).replace('{total}',answered.length+waiting.length);progress.hidden=answered.length+waiting.length<2;
 const badges=document.createElement('div');badges.className='question-badges';badges.append(questionCategoryBadge(questionCategory(pivot)));
 {const datedYear=pivot.market??pivot.league??pivot.job,by=birthYearOf(state);
  if(datedYear!==undefined&&by!==null&&datedYear>by+state.age){
   const when=document.createElement('span');when.className='decision-wallet';
   when.textContent=t('Age {n}').replace('{n}',String(datedYear-by))+' · '+datedYear;
   badges.append(when);
  }}
 const say=text=>namePartner(text,state),asked=questionFor(pivot,state);
 const question=document.createElement('h2');question.id='pivot-title';question.textContent=pivot.heading??asked.prompt;
 const context=document.createElement('p');context.className='decision-context';context.textContent=pivot.heading?t(asked.prompt)+' '+t(asked.context):asked.context;
 const stake=document.createElement('p');stake.className='decision-stakes';stake.textContent=t(pivotStake(pivot,state));
 const householdDue=crisisHousehold(state);
 if(householdDue&&pivot.job===1996){
  const guardian=localName(familyGuardians(state)[1].name);
  context.replaceChildren(...(july?[t('Yaowarat, 1995'),' · ']:[]),(july?t('{name}, your mother').replace('{name}',guardian):guardian)+' · ', t('Your family is counting on a contribution this month.'), ' '+money(householdDue));
  const remembered=state.previous?.history?.flatMap(row=>row.events??[]).find(event=>event.origin==='crisis');
  if(remembered){
   const memory=document.createElement('span');memory.className='replay-foreknowledge july-memory';
   memory.textContent=t('In your previous life, the baht floated on 2 July 1997.');
   context.append(' ',memory);
  }
 }else if(pivot.id==='job-crisis-support'){
  context.replaceChildren(...(july?[localName(familyGuardians(state)[1].name)+' · ']:[]),t(pivot.prompt),' ',t(pivot.context));
 }
 const list=document.createElement('div');list.className='pivot-options';
 const marketChart=pivot.market?setChart(pivot.market):null;
 for(const option of inWorldOrder(openOptions(pivot,state),state.seed,pivot.id+state.age)){
  if(option.slider){
    const wrap=document.createElement('div');wrap.className='slider-option';
    const label=document.createElement('div');label.className='slider-label';label.textContent=option.label;
    const input=document.createElement('input');input.type='range';input.min=option.slider.min??0;input.max=option.slider.max??100;input.value=option.slider.value??50;input.className='slider-input';
    const valueDisplay=document.createElement('span');valueDisplay.className='slider-value';valueDisplay.textContent=input.value;
    input.oninput=()=>{valueDisplay.textContent=input.value;};
    wrap.append(label,input,valueDisplay);
    const button=document.createElement('button');button.type='button';button.className='pivot-option slider-btn';
    button.append(wrap);
    button.onclick=()=>{const before=state;const amount=parseInt(input.value);const choice={id:option.id,label:option.label,effects:JSON.parse(JSON.stringify(option.effects)),outcome:option.outcome};choice.effects.cash=(choice.effects.cash??0)-amount;state=applyPivot(state,pivot,option.id);if(state!==before)showResult(before,state,{label:option.label,text:state.pivots.at(-1).note,record:state.pivots.at(-1)});render();};list.append(button);
  } else {
    const button=document.createElement('button');button.type='button';button.className='pivot-option';
    const number=choiceSymbol(choiceSymbolKey(option,{pivot}));
    const label=document.createElement('span');label.className='pivot-label';label.textContent=say(option.label);
    const cost=document.createElement('span');cost.className='pivot-cost';if(pivot.id==='job-crisis-support'&&option.id==='pay')cost.append(money(householdDue)+' · ',option.cost);else cost.textContent=option.cost;if(option.luck)cost.textContent=(cost.textContent?cost.textContent+' · ':'')+t('About {n}%').replace('{n}',Math.round(option.luck.chance*100));
    button.append(number,label,cost);
    button.onclick=()=>{const before=state,next=applyPivot(state,pivot,option.id);if(next===before)return;state=next;offerVisit=null;if(july){playSfx('choose');render();focusChapter();return;}showResult(before,state,{label:say(option.label),text:state.pivots.at(-1).note,record:state.pivots.at(-1)});render();};list.append(button);
  }
 }
 const pivotBanner=!marketChart?createEncounterBanner(state,pivot,t):null;
 const reading=document.createElement('div');reading.className='pivot-reading';
 if(carriedOutcome){const prior=document.createElement('p');prior.className='carried-outcome';prior.textContent=carriedOutcome;reading.append(prior);if(carriedSwing){const mark=document.createElement('p');mark.className='turning-mark';mark.textContent=t(carriedSwing>0?'A turning point, upward':'A turning point');reading.append(mark);}carriedOutcome='';carriedSwing=0;}
 reading.append(progress,badges,...(pivotBanner?[pivotBanner]:[]),question,context,stake,...(marketChart?[marketChart]:[]));
 const winner=rememberedLeagueWinner(state,pivot);
 if(winner){
  const memory=document.createElement('p');
  memory.className='replay-foreknowledge';
  memory.textContent=t('From your last life: {club} won this season.').replace('{club}',winner);
  reading.append(memory);
 }
 card.append(reading,list);root.append(card);
}

function profiles(){const editor=$('profile'),habitsOpen=editor.querySelector('.profile-habits')?.open??false,root=resetProfileFields(editor);const routes=chapterPathways(state);if(routes.length){const wrap=document.createElement('div');wrap.className='profile-field';const label=document.createElement('label');label.htmlFor='pathway';label.textContent='Education and work';const select=document.createElement('select');select.id='pathway';select.disabled=routes.length===1;for(const[key,route]of routes){const o=document.createElement('option');o.value=key;o.textContent=route.label;select.append(o);}select.value=routes.some(([key])=>key===state.pathway)?state.pathway:(state.age<20?'school':'work');select.onchange=()=>{state={...state,pathway:select.value};save();render();document.querySelector('#pathway')?.focus({preventScroll:true});};wrap.append(label,select);
 // All fields laid out together; how well one fits you is only learned by studying it.
 if(select.value==='college'){const fl=document.createElement('label');fl.htmlFor='major';fl.textContent='Field of study';const fs=document.createElement('select');fs.id='major';const none=document.createElement('option');none.value='';none.textContent='Undecided';fs.append(none);for(const[key,m]of Object.entries(MAJORS)){const o=document.createElement('option');o.value=key;o.textContent=m.label+' · ฿'+m.cost.toLocaleString('en')+' tuition';fs.append(o);}fs.value=state.major??'';fs.onchange=()=>{state={...state,major:fs.value||undefined};save();render();document.querySelector('#major')?.focus({preventScroll:true});};wrap.append(fl,fs);}const note=document.createElement('p');note.className='fine';note.textContent='Costs, family support and uncertain earnings shape this route. No path guarantees wealth.';wrap.append(note);root.append(wrap);}field('aim','Life direction',Object.entries(goals));field('focus','This chapter’s priority',[['none','No particular focus'],...Object.entries(FOCUSES)]);const hint=document.createElement('p');hint.className='fine';hint.textContent=FOCUS_HINTS[state.profile.focus]??'Choose a focus; your actions and circumstances still shape the outcome.';root.append(hint);const source=document.createElement('details');source.className='focus-source';const summary=document.createElement('summary');summary.textContent='About these six needs';const credit=document.createElement('p');credit.textContent='Inspired by Tony Robbins’ six human needs. A coaching lens, not a psychological test.';const link=document.createElement('a');link.href='https://printing.tonyrobbins.com/podcasts/why-we-do-what-we-do';link.textContent='Framework source';link.target='_blank';link.rel='noopener noreferrer';source.append(summary,credit,link);root.append(source);field('religion','Religion or spiritual practice · expressive choice',[['explore','Still exploring'],['practice','Make time for practice'],['none','No religious practice']]);if(state.age>=20){field('drink','Alcohol in your social life',[['no','I can socialise without drinking'],['social','I would drink socially']]);field('smoke','Smoking',[['no','I would not smoke'],['yes','I would smoke']]);field('intimacy','Love and sex · expressive choice',[['unsure','I am still figuring it out'],['together','I want them together'],['separate','They can be separate']]);}else{const p=document.createElement('p');p.className='profile-note';p.textContent='Adult habits and relationship values open after 15, at your age-20 review. Your choices can change later.';root.append(p);}if(state.age>=20){const details=document.createElement('details');details.className='profile-habits';details.open=habitsOpen;const summary=document.createElement('summary');summary.textContent='Habits & relationships';details.append(summary);for(const key of ['drink','smoke','intimacy'])details.append(root.querySelector('#profile-'+key).closest('.profile-field'));root.append(details);}}
function chart(id,key,max,min=0,dataRows=null){const el=$(id);el.setAttribute('role','group');el.replaceChildren();const rows=dataRows??(state.history.length?state.history:[{age:0,health:state.health,wellbeing:state.wellbeing,cash:state.cash}]);const endAge=Math.max(10,state.age),ticks=[0,Math.round(endAge/10)*5,endAge];const x=a=>64+a/endAge*266,y=v=>76-(v-min)/(max-min)*60;for(const v of [min,max])el.append(svgEl('text',{x:0,y:y(v)+4},key==='cash'?(Math.abs(v)>=1000?Math.round(v/1000)+'k':String(Math.round(v))):String(v)));for(const a of [...new Set(ticks)]){el.append(svgEl('text',{x:x(a),y:106,'text-anchor':'middle'},String(a)));}el.append(svgEl('line',{x1:64,y1:76,x2:330,y2:76,stroke:'var(--line)'}));if(min<0)el.append(svgEl('line',{x1:64,y1:y(0),x2:330,y2:y(0),stroke:'#9a9e90','stroke-dasharray':'3 3'}));el.append(svgEl('polyline',{points:rows.map(r=>[x(r.age),y(r[key])].join(',')).join(' '),fill:'none',stroke:'#192e2c','stroke-width':2}));for(const r of rows)el.append(svgEl('circle',{cx:x(r.age),cy:y(r[key]),r:2,fill:'#a35d00'}));for(const r of rows){const markers=key==='cash'?eventsForAccount(r,id==='family-cash-chart'||!state.finance?'household':'personal'):eventsFor(r).filter(e=>e.category===key);markers.forEach((event,index)=>{const marker=svgEl('g',{transform:`translate(${x(r.age)+(index-(markers.length-1)/2)*16},${Math.max(8,y(r[key])-12)})`,tabindex:0,role:'button','aria-label':t('Age {n}'.replace('{n}',r.age))+': '+t(event.label)});marker.append(svgEl('circle',{cx:0,cy:0,r:40,fill:'transparent'}));marker.append(svgEl('path',{d:symbolPaths[event.symbol],fill:'var(--paper)',stroke:'#192e2c','stroke-width':1.5}));marker.append(svgEl('title',{},t(event.label)));const show=()=>{$('event-detail').textContent='Age '+r.age+': '+event.label+' — '+financialEvent(r,event);};marker.onclick=show;marker.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}};el.append(marker);});}el.setAttribute('aria-label',(key==='cash'?(id==='family-cash-chart'||!state.finance?'Household buffer':'Personal net worth'):key==='health'?'Physical health':'Wellbeing')+' by age: '+rows.map(r=>r.age+': '+Math.round(r[key])).join(', '));}
function eventLedger(){const root=$('event-list');root.replaceChildren();for(const row of state.history)for(const event of eventsFor(row)){const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.innerHTML=symbolMarkup(event.symbol);const label=document.createElement('span');label.textContent=row.age+' · '+t(event.label);b.append(label);b.onclick=()=>{$('event-detail').textContent='Age '+row.age+': '+event.label+' — '+financialEvent(row,event);};li.append(b);root.append(li);}if(!root.children.length)$('event-detail').textContent='No major event recorded.';else if($('event-detail').textContent===t('No major event recorded.'))$('event-detail').textContent='Select a marker to read the event.';const mood=lifeMood(state);$('mood-note').textContent=t(mood==='bright'?'Bright period':mood==='difficult'?'Difficult period':'Steady period');}
function selfRecord(){$('starting-record').textContent=state.intake?({female:'Female',male:'Male',intersex:'Intersex variation'}[state.intake.sex]+(state.intake.upbringing?' · '+{constrained:'Limited household resources',middle:'Middle household resources',comfortable:'Comfortable household resources'}[state.intake.upbringing]:'')):'';const root=$('capacities'),traits=$('traits');root.replaceChildren();traits.replaceChildren();$('self-record').hidden=state.age<10;const values=capacities(state),history=capacityHistory(state);for(const [key,label]of Object.entries({strength:'Body strength',athleticism:'Athleticism',reasoning:'Reasoning · game index',emotionalSkills:'Emotional skills · game index',empathy:'Empathy · game index'})){const row=document.createElement('div');row.className='capacity-row';const name=document.createElement('span');name.textContent=label;const value=document.createElement('strong');value.textContent=values[key]+' / 100';const trend=svgEl('svg',{viewBox:'0 0 160 44',role:'img','aria-label':label+' '+history.map(r=>r.age+': '+r[key]).join(', ')});trend.append(svgEl('polyline',{points:history.map(r=>[4+r.age/Math.max(10,state.age)*152,40-r[key]/100*34].join(',')).join(' '),fill:'none',stroke:'#192e2c','stroke-width':2}));row.append(name,value,trend);root.append(row);}const p=personality(state);for(const[key,label]of TRAITS){const row=document.createElement('div');row.className='trait-row';const name=document.createElement('span');name.textContent=label;const bar=document.createElement('div');bar.className='trait-track';bar.setAttribute('role','img');bar.setAttribute('aria-label',label+': '+p.current[key]+'/100');const fill=document.createElement('span');fill.style.width=p.current[key]+'%';const initial=document.createElement('i');initial.style.left=p.initial[key]+'%';bar.append(fill,initial);const value=document.createElement('output');value.textContent=p.current[key];row.append(name,bar,value);traits.append(row);}}
function financialEvent(row,event){if(event.type==='market'&&row.economy)return 'Held investments changed: '+money(row.economy.marketChange);if(event.type==='economy'&&row.economy)return 'Work income effect: '+money(row.economy.incomeAdjustment)+'. '+'Contraction years: '+row.economy.contractions.length;return row.event;}
function charts(){
 document.querySelector('.graphs').classList.toggle('sparse',state.history.length<=3);eventLedger();selfRecord();
 const reference=comparison(state),personal=!!state.finance,comparable=!personal||state.economy?.activeFrom===0;
 $('cohort-note').textContent=t(comparable?'{count} / {total} alternate paths reached age {n}.'.replace('{count}',reference.count).replace('{total}',reference.total).replace('{n}',state.age):'A shared-world comparison is unavailable for a life that joined the economy later.');
 for(const key of ['health','wellbeing','cash']){const value=key==='cash'&&personal?reference.personalCash:reference[key],own=key==='cash'&&personal?netWorth(state.finance):state[key];$(key+'-reference').textContent=!comparable||value===null||state.age<=10||state.story?.pending?'':Math.round(value)===Math.round(own)?t('At modeled mean'):t('Modeled mean: {value}'.replace('{value}',key==='cash'?money(Math.round(value)):Math.round(value)+' / 100'));}
 $('health-value').textContent=Math.round(state.health)+t(' / 100');$('wellbeing-value').textContent=Math.round(state.wellbeing)+t(' / 100');
 $('cash-label').textContent=t(personal?'Personal net worth':'Household buffer');$('cash-value').textContent=money(personal?netWorth(state.finance):state.cash);
 chart('health-chart','health',100);chart('wellbeing-chart','wellbeing',100);
 const rows=personal?state.history.map(r=>({...r,cash:r.finance?netWorth(r.finance):0})):state.history,values=[0,...rows.map(r=>r.cash)];chart('cash-chart','cash',Math.max(10000,...values)*1.12,Math.min(0,...values)*1.12,rows);
 $('family-history').hidden=!personal;if(personal){const family=[0,...state.history.map(r=>r.cash)];chart('family-cash-chart','cash',Math.max(10000,...family)*1.12,Math.min(0,...family)*1.12,state.history.map(r=>({...r,events:[],economy:undefined})));}
}

function replayBirth(fromChoice=false){
 const featured=isSchoolPreviewLife(state);
 if(!july&&!featured&&state.stage==='recap'&&!keepDisplacedLife(store,state,familiarIds())){
  const status=$('save-status');
  status.hidden=false;
  status.textContent=t('The earlier life could not be archived. It is still the active save.');
  return;
 }
 setFamiliar(metFor(store,state.seed,state)??familiarIds());
 state=enableLifeEvents(replay(state));
 age=0;speed=1;childResult=null;travelEvent=null;decisionOutcome=null;dismissedDecision=null;childView=null;mode='world';paused=false;tab='priorities';
 if(featured){state=openAtNine(state);age=9;arrival=0;paused=true;render();}
 else if(fromChoice){arrival=0;skipTutorial();}
 else{startOpening();render();}
}
function keepSchoolReview(scene){
 const id=keepTurningPoint(store,state,{scene,title:'Featured life · Born in 1975',
  answer:'Age {n}'.replace('{n}',state.age),met:familiarIds()});
 if(!id){
  const status=$('save-status');status.hidden=false;
  status.textContent=t('This browser could not save the session. Allow local storage, then try again.');
 }
 return id;
}
function replaySchoolReview(){
 if(keepSchoolReview('featured-school'))replayBirth(true);
}
function otherSchoolReview(open=false){
 const replaying=!!state.previous;
 const target=replaying?'featured-school':'featured-school-replay';
 const point=readTurningPoints(store).find(entry=>entry.scene===target&&isSchoolPreviewLife(entry.state));
 if(!point)return false;
 if(open&&keepSchoolReview(replaying?'featured-school-replay':'featured-school')){
  const url=new URL(turningPointURL(point.id),location.href);
  if(requested.searchParams.has('lang'))url.searchParams.set('lang',preferences.language);
  location.href=url.href;
 }
 return true;
}
// Persist a branch before changing the screen, so reload and the visible life agree.
function takeBranch(prepare,trigger,missingReview=false){
 let issue=writer.status(),point;
 if(!issue){
  try{point=prepare();}catch{issue='unavailable';}
  if(point){
   const next=enableLifeEvents(point);
   issue=writer.write({...next,journey:journeySnapshot(next,null,next.age),progressAge:next.age});
   if(issue==='saved'){
    saveIssue='';offerVisit=null;state=next;travel=null;decisionOutcome=null;dismissedDecision=null;
    age=state.age;if(july)elapsed=0;speed=1;childResult=null;travelEvent=null;arrival=0;
    childView=null;mode='world';paused=true;tab='questions';
    render();focusChapter();window.scrollTo(0,0);
    return true;
   }
  }
 }
 const message=!issue&&missingReview?t('That review is no longer kept on this device.'):showSaveStatus(issue&&issue!=='saved'?issue:'unavailable');
 if(trigger instanceof HTMLElement){
  let notice=trigger.nextElementSibling;
  if(!notice?.classList.contains('rewind-status')){
   notice=document.createElement('p');
   notice.className='rewind-status';
   notice.setAttribute('role','status');
   trigger.after(notice);
  }
  notice.textContent=message;
 }
 return false;
}
function rewindTo(age,trigger){
 const previous=previousLife(state,{restartedAt:age});
 return takeBranch(()=>{const point=goBack(store,state,age,validate);return point&&{...point,previous};},trigger,!pointAges(store,state).includes(age));
}
// Rewind controls sit at the exit from the route map.
function renderRewind(root){
 const replayChildhood=document.createElement('button');
 replayChildhood.type='button';replayChildhood.className='primary replay-childhood';
 replayChildhood.textContent=t('Replay this childhood →');
 replayChildhood.onclick=()=>replayBirth(true);
 (root.querySelector('.ending-verdict')??root.firstElementChild).prepend(replayChildhood);replayChildhood.dataset.rank='2';
 $('title').dataset.rank='1';
 const birthCode=encodeBirth(state);
 const savedTurn=readTurningPoints(store).find(point=>
  point.state.stage==='review'&&encodeBirth(point.state)===birthCode&&
  (birthCode||point.state.seed===state.seed)&&!turningPointScene(point)?.startsWith('resume-'));
 if(savedTurn){
  const link=document.createElement('a');
  link.className='saved-turn-link';
  link.href=turningPointURL(savedTurn.id);
  link.textContent=t('Revisit “{answer}”').replace('{answer}',t(savedTurn.answer));
  const score=root.querySelector('.ending-score');
  (score??root.lastElementChild).after(link);
 }
 const ages=pointAges(store,state);
 if(!ages.length)return;
 const rewind=document.createElement('div');
 rewind.className='ending-tools ending-rewind-controls';
 const pick=document.createElement('select');
 pick.className='ending-back-age';
 pick.setAttribute('aria-label',t('Go back to another age'));
 pick.dataset.native='';
 for(const a of ages){
  const option=document.createElement('option');
  option.value=a;
  option.textContent=t('Age {n}').replace('{n}',a);
  pick.append(option);
 }
 const back=document.createElement('button');
 back.type='button';
 back.className='ending-back';
 const label=()=>{
  back.disabled=false;
  back.textContent=t('Go back to age {n} and choose again →').replace('{n}',pick.value);
 };
 label();
 pick.onchange=()=>{label();back.nextElementSibling?.classList.contains('rewind-status')&&back.nextElementSibling.remove();};
 back.onclick=()=>rewindTo(Number(pick.value),back);
 rewind.append(pick,back);
 const route=root.querySelector('.ending-route');
 (route??root.lastElementChild).after(rewind);
 const n=timesBack(store,state);
 if(n>0){
  const count=document.createElement('p');
  count.className='ending-backs';
  count.textContent=t(n===1?'You went back once in this life.':'You went back {n} times in this life.').replace('{n}',n);
  rewind.after(count);
 }
}
const endingStage=document.querySelector('.stage');
endingStage.id='ending-world';
const endingWorldClose=document.createElement('button');
endingWorldClose.type='button';
endingWorldClose.id='ending-world-close';endingWorldClose.dataset.rank='2';
endingWorldClose.textContent='Read your life record →';
endingWorldClose.hidden=true;
endingWorldClose.setAttribute('aria-controls',endingStage.id);
const reducedWorldMotion=matchMedia('(prefers-reduced-motion: reduce)');
let recapAnchor=null;
// A life ends on the place it was lived. The record is the second thing a player
// reads, not the first: the world opens by itself when a life reaches its recap,
// and "Read your life record" takes them to the record. A new life resets this, so
// the next ending opens the same way.
let endingAutoOpened=false;

function endingWorldOpen(){
 return state.stage==='recap'&&document.body.classList.contains('show-ending-world');
}

function syncEndingWorldControls(){
 const open=endingWorldOpen();
 endingWorldClose.hidden=!open;
 $('ending-world-open')?.setAttribute('aria-expanded',String(open));
 transport.render();
}

function showEndingWorld(open){
 if(state.stage!=='recap'||open===endingWorldOpen())return;
 document.body.classList.toggle('show-ending-world',open);
 placeEndingControls(open);
 paused=true;
 if(open){
  mode='world';
  $('overview').textContent='Life course';
 }
 syncEndingWorldControls();
 dirty=true;
 if(open){
  window.scrollTo({top:0,behavior:'instant'});
  endingWorldClose.focus({preventScroll:true});
 }else{
  const opener=$('ending-world-open');
  if(!opener)return;
  // A record opened for the first time starts at its verdict; one left for the world resumes where it was.
  const first=recapAnchor===null,verdict=$('title');
  if(first){verdict.tabIndex=-1;verdict.focus({preventScroll:true});}else opener.focus({preventScroll:true});
  // The record was laid out behind the world, where nothing could be measured:
  // balanceRecap reads offsetHeight, and a column behind the world measures
  // zero. Now that the record is on screen, balance its two stacks again.
  const rebalance=()=>balanceRecap($('recap'));
  rebalance();
  requestAnimationFrame(rebalance);
  // The header and localized recap can reflow when the world closes.
  // Restore the disclosure's place in the viewport.
  const restore=()=>first?window.scrollTo({top:0,behavior:'instant'}):window.scrollBy({top:opener.getBoundingClientRect().top-recapAnchor,behavior:'instant'});
  restore();
  requestAnimationFrame(()=>{
   if(!endingWorldOpen()&&document.activeElement===(first?verdict:opener))restore();
  });
 }
}
endingWorldClose.onclick=()=>showEndingWorld(false);
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&endingWorldOpen()&&!document.querySelector('dialog[open]')){
  event.preventDefault();
  event.stopImmediatePropagation();
  showEndingWorld(false);
 }
});
reducedWorldMotion.addEventListener('change',()=>{
 if(endingWorldOpen()){
  if(reducedWorldMotion.matches)paused=true;
  syncEndingWorldControls();
 }
 dirty=true;
});

let recapState;
function recap(){
 const root=$('recap'),language=renderedLanguage(),sameLife=recapState===state;
 if(sameLife&&root.dataset.language===language)return;
 const openCard=sameLife?root.querySelector('.life-card-tools[open]'):null;
 const oldCaption=openCard?.querySelector('input');
 const editingCaption=!!oldCaption&&document.activeElement===oldCaption;
 if(!sameLife)playSfx('ending');
 recapState=state;
 root.dataset.language=language;
 root.replaceChildren();const text=document.createElement('p');text.className='recap-title';text.textContent=state.death?'The rest was never promised.':'Eighty years. No straight line.';root.append(text);text.hidden=true;renderEnding(root,state);
 if(openCard){
  const card=root.querySelector('.life-card-tools'),caption=card?.querySelector('input');
  if(card)card.open=true;
  if(caption&&oldCaption){caption.value=oldCaption.value;if(editingCaption)caption.focus({preventScroll:true});}
 }
 renderRewind(root);
 balanceRecap(root);
 document.fonts?.ready?.then(()=>balanceRecap(root));
 const tools=document.createElement('div');
 tools.className='ending-tools';
 const openWorld=document.createElement('button');
 openWorld.type='button';
 openWorld.id='ending-world-open';
 openWorld.textContent='Growing world';
 openWorld.setAttribute('aria-controls',endingStage.id);
 openWorld.setAttribute('aria-expanded',String(endingWorldOpen()));
 openWorld.onclick=()=>{recapAnchor=openWorld.getBoundingClientRect().top;showEndingWorld(true);};
 const comparisons=document.createElement('button');
 comparisons.type='button';
 comparisons.textContent='Detailed comparisons';
 comparisons.onclick=()=>consoleUI.select('history');
 tools.append(openWorld,comparisons);
 const sameBirth=document.createElement('button');
 sameBirth.type='button';sameBirth.textContent=t('Live this birth again');sameBirth.onclick=()=>replayBirth();
 tools.append(sameBirth);
 root.append(tools);const details=document.createElement('details');details.className='full-life-record';const summary=document.createElement('summary');summary.textContent='Every five-year decision';details.append(summary);const list=document.createElement('ol');for(const r of state.history.filter(r=>r.age>=15)){const li=document.createElement('li');const strongest=AXES.reduce((a,b)=>r.effort[a.key]>=r.effort[b.key]?a:b);// The record is read piece by piece: each part is translated on its own, so a
// sentence is never half in one language and half in another.
 const record=[`${r.from}–${r.age}:`,t(goals[r.profile.aim])+'.'];
 if(r.profile.focus&&FOCUSES[r.profile.focus])record.push(t('Chapter focus: '+FOCUSES[r.profile.focus])+'.');
 record.push(t('Most effort:')+' '+t(strongest.label)+' ('+r.effort[strongest.key]+'/10).');
 if(r.pathway)record.push(t(PATHWAYS[r.pathway].label)+'.');
 record.push(t(r.event));
 if(r.profile.smoke==='yes')record.push(t('Smoking was part of your routine.'));
 if(r.profile.drink==='social')record.push(t('You drank socially.'));
 if(r.profile.religion==='practice')record.push(t('You made space for spiritual practice.'));
 if(r.profile.intimacy==='together')record.push(t('You wanted love and sex together.'));
 if(r.profile.intimacy==='separate')record.push(t('You saw love and sex as separable.'));
 li.textContent=record.join(' ');list.append(li);}details.append(list);root.append(details);if(state.previous){const p=document.createElement('p');p.className='previous';p.textContent=`Your previous life in this scenario reached ${state.previous.age}, with ${money(state.previous.finance?netWorth(state.previous.finance):state.previous.cash)} remaining. Comparing different lengths of life does not measure success.`;root.prepend(p);}}
function focusChapter(){
 queueMicrotask(()=>{
  if(document.querySelector('dialog[open]'))return;
  if(state.stage==='review'&&!travel){lifePlan?.focus();return;}
  $('title').setAttribute('tabindex','-1');$('title').focus({preventScroll:true});
 });
}
let decisionOutcome=null,dismissedDecision=null,childResult=childReceipt(state),travelEvent=null,carriedOutcome='',carriedSwing=0;
if(july&&travel){
 const event=nextJourneyEvent(travel.to,travel.handled);
 if(event?.age<=age){travelEvent=event;elapsed=0;}
}
const acknowledgeTravel=()=>{if(travel&&travelEvent)travel.handled=[...(travel.handled??[]),travelEvent.age+':'+travelEvent.id];travelEvent=null;};
const continueJourney=()=>{acknowledgeTravel();if(watchingJourney){paused=false;render();}else stepJourney();};
const yearUI=initLifeEventView({onContinue:continueJourney});
const childUI=initChildhoodView({onChoose:(q,o)=>{const before=state,next=chooseChild(state,q.age,o.id);if(next===before)return;playSfx('choose');state=next;childResult={label:o.label,note:o.note,effects:{health:state.health-before.health,wellbeing:state.wellbeing-before.wellbeing,cash:state.cash-before.cash,skills:Object.fromEntries(Object.keys(o.effects.skills??{}).map(k=>[k,state.skills[k]-before.skills[k]]))}};render();},onContinue:()=>{state=acknowledgeChild(state);childResult=null;dismissedDecision=null;paused=false;age=nextChildAge(state);render();},getState:()=>state});
const tempo=()=>decisionTempo({stage:state.stage,moving:!!travel,incident:!!state.story?.pending,questions:!!offerVisit||pendingPivots(state).length>0,outcome:!!decisionOutcome,activity:!!travelEvent,childhood:state.stage==='birth'&&!!(pendingChildChoice(state,age)||childResult),speed,remaining:travel?travel.to.age-age:Infinity});
const MOTORBIKE_ENCOUNTER='r_no_buffer_2';
const motorbikeArt=document.createElement('div');
motorbikeArt.hidden=true;
$('narrative').before(motorbikeArt);
function loadMotorbikeArt(holder,options,onReady){
 import('./motorbike-scene.js').then(({motorbikeScene})=>{
  if(!holder.isConnected)return;
  holder.replaceChildren(motorbikeScene({...options,
   reduced:matchMedia('(prefers-reduced-motion: reduce)').matches||preferences.motion}));
  holder.hidden=false;
  onReady?.();
 }).catch(()=>{holder.hidden=true;});
}
function encounterArt(pending){
 if(pending.id!==MOTORBIKE_ENCOUNTER){
  const scene=encounterById(pending.id);
  if(!scene)return [];
  const banner=createEncounterBanner(state,scene,t);
  if(!banner)return [];
  motorbikeArt.append(banner);
  motorbikeArt.hidden=false;
  return [motorbikeArt];
 }
 const holder=document.createElement('div');
 holder.hidden=true;
 motorbikeArt.append(holder);
 motorbikeArt.hidden=false;
 loadMotorbikeArt(holder,{
  description:t('The motorbike or the hospital'),
  labels:{bike:t('Motorbike'),clinic:t('Clinic')},
  inspect(id){
   const target=$('encounter').querySelector('[data-encounter-option="'+(id==='bike'?'wait':'sell')+'"]');
   if(!target)return '';
   $('encounter').querySelector('[data-inspected]')?.removeAttribute('data-inspected');
   target.dataset.inspected='';
   return [...target.querySelectorAll(':scope > span, :scope > small:not(.pop-line)')].map(node=>node.textContent).join(' · ');
  }
 });
 return [motorbikeArt];
}
let motorbikeMemoryRecord,motorbikeMemoryLanguage,motorbikeMemoryView;
function motorbikeMemory(life){
 if(life.age!==30)return null;
 const record=life.story?.seen?.find(entry=>entry.id===MOTORBIKE_ENCOUNTER&&entry.age===25);
 if(!record)return null;
 const language=renderedLanguage();
 if(record===motorbikeMemoryRecord&&language===motorbikeMemoryLanguage)return motorbikeMemoryView;
 const open=motorbikeMemoryView?.open&&record===motorbikeMemoryRecord;
 motorbikeMemoryRecord=record;
 motorbikeMemoryLanguage=language;
 const details=document.createElement('details');
 details.className='motorbike-memory';
 const summary=document.createElement('summary');
 summary.textContent=t('Remember the motorbike');
 const art=document.createElement('div');
 art.hidden=true;
 const caption=document.createElement('p');
 const sold=record.choice==='sell';
 const year=t('Age {n}').replace('{n}',String(sold?26:27));
 caption.textContent=year+' · '+t(record.outcome);
 details.append(summary,art,caption);
 details.addEventListener('toggle',()=>{
  if(!details.open)return;
  const reveal=()=>{if(details.open)details.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});};
  if(art.firstChild){reveal();return;}
  loadMotorbikeArt(art,{description:caption.textContent,choice:record.choice,
   labels:{work:t('Walk to work'),bike:t('Motorbike')}},reveal);
  reveal();
 });
 details.open=!!open;
 motorbikeMemoryView=details;
 return details;
}
// The story of the chapter that just ended, until it has been read. It is known by seed and age, so a
// rewind or another life drops it. The tab remembers it, so a reload does not lose the page.
const STORY_KEY='life-story-unread',storyMark=()=>state.seed+':'+state.age;
let storyDue=null,storyNode=null;
try{if(!july)storyDue=sessionStorage.getItem(STORY_KEY);}catch{}
function tellChapter(){
 if(july||state.stage!=='review')return;
 closeStory();storyDue=storyMark();try{sessionStorage.setItem(STORY_KEY,storyDue);}catch{}
}
function closeStory(){storyNode?.remove();storyDue=storyNode=null;try{sessionStorage.removeItem(STORY_KEY);}catch{}}
const decisionStage=initDecisionStage({onDismiss:key=>{
 if(key?.startsWith('story:')){closeStory();render();return;}
 dismissedDecision=key;
 const origin=offerVisit?.job?'career-offer':offerVisit?.market?'market-offer':offerVisit?.league?'football-seasons':null;
 offerVisit=null;
 if(travelEvent){continueJourney();return;}
 if(state.stage==='birth'){state=acknowledgeChild(state);childResult=null;paused=false;}
 if(decisionOutcome)$('choice-result')?.remove();
 decisionOutcome=null;
 tab='priorities';
 if(origin&&origin!=='career-offer')consoleUI.select('money');
 render();
 queueMicrotask(()=>{
  const opener=origin&&$(origin);
  const target=opener||($('commit').hidden?document.querySelector('.console-nav button'):$('commit'));
  target?.focus({preventScroll:true});
  opener?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 });
}});
function syncDecisionStage(){
 childUI.hide();yearUI.hide();
 if(storyDue&&(storyDue!==storyMark()||state.stage!=='review'))closeStory();
 motorbikeArt.hidden=true;
 motorbikeArt.replaceChildren();
 if(travelEvent){decisionStage.show([yearUI.show(travelEvent,travelEvent.origin==='crisis'?localName(familyGuardians(state)[1].name):undefined)],{key:'year:'+travelEvent.age+':'+travelEvent.id,label:'year-event-title',event:travelEvent});return;}
 if(state.stage==='birth'){const q=pendingChildChoice(state,age),key='child:'+q?.age;if(childResult){decisionStage.show([childUI.show(null,childResult)],{key:'child-result:'+state.childhood.choices.length,label:'child-title',result:true});return;}if(q&&dismissedDecision!==key){const prompt=isSchoolPreviewLife(state)&&q.age===9?{...q,context:'Through the wall, you hear the adults talking. There is money for one more year of school. They think your cousin should be the one to go.'}:q;decisionStage.show([childUI.show(prompt,null)],{key,label:'child-title'});return;}decisionStage.hide();return;}
 if(state.stage!=='review'||travel){decisionStage.hide();return;}
 const pending=state.story?.pending;
 if(storyDue){
  const by=birthYearOf(state),lines=chapterStory(state.history.at(-1),by);
  const decisionWaiting=!!state.story?.pending||!!decisionOutcome||(tab==='questions'&&shownPivots(state)[0]);
  if(lines.length&&!decisionWaiting){
   if(!storyNode){storyNode=chapterStoryView(lines,{dare:state.history.at(-1)?.dare,age:state.age,year:by===null?null:by+state.age,onContinue:()=>{closeStory();render();}});document.body.append(storyNode);}
   decisionStage.show([storyNode],{key:'story:'+storyMark(),label:'chapter-story-title'});return;
  }
  if(lines.length&&decisionWaiting)closeStory();
 }
 if(decisionOutcome){$('title').textContent=decisionOutcome.label;decisionStage.show([$ ('title'),$('choice-result')],{key:decisionOutcome.key,label:'title',scenario:encounterById(decisionOutcome.scenario)??{id:decisionOutcome.scenario},result:true});return;}
 // A pivot bookmarked after dismissing an incident restores that visible choice.
 // The unresolved incident remains recorded and returns after the replayed choice.
 const pivot=tab==='questions'?shownPivots(state)[0]:null;
 const restoredPivot=pivot?.id===turningPointScene(restored);
 if(pending&&!restoredPivot){const key='incident:'+state.age+':'+pending.id;if(dismissedDecision!==key){decisionStage.show([...encounterArt(pending),$('title'),$('narrative'),$('encounter')],{key,label:'title',scenario:encounterById(pending.id),because:becauseLine(encounterById(pending.id))});return;}}
 if(pivot){decisionStage.show([$('questions')],{key:'question:'+state.age+':'+pivot.id,label:'pivot-title',scenario:pivot});return;}
 decisionStage.hide();
}
// A scene that the player caused says so, above its title.
function becauseLine(scene){const why=becauseOf(scene,state);return !why?'':why.pick?t('You put this first: {pick}').replace('{pick}',t(PRIORITIES[why.pick].label)):t('Because of what you did at {n}').replace('{n}',why.age);}
function renderEncounter(){
 const pending=state.story?.pending,root=$('encounter');document.body.classList.toggle('has-encounter',!!pending);root.replaceChildren();root.hidden=!pending;
 if(!pending)return;
 const scene=encounterById(pending.id),dialogText=storyContext(state,scene.id);$('editor').hidden=true;$('commit').hidden=true;$('commit').textContent=t('Return to the decision →');$('last-event').hidden=true;
 $('chapter').textContent='A TURN IN THE PATH';$('stage-count').textContent='';$('title').textContent=dramaLine(state,storyText(scene.title,dialogText));
 $('narrative').hidden=false;const context=scene.id==='teen_parenthood'?t(state.intake?.sex==='female'
  ?'You are recovering from the birth. Your classes have already started.'
  :'Your partner is recovering from the birth. Your next shift starts tomorrow.'):'';
 const chapterBits=storyDue?chapterStory(state.history.at(-1),birthYearOf(state)).slice(0,2):[];
 $('narrative').style.whiteSpace='pre-line';
 $('narrative').textContent=[...chapterBits.map(line=>t(line)),carriedOutcome,t(dramaLine(state,storyText(scene.prompt,dialogText))),context].filter(Boolean).join('\n');
 if(carriedSwing){const mark=document.createElement('p');mark.className='turning-mark';mark.textContent=t(carriedSwing>0?'A turning point, upward':'A turning point');root.prepend(mark);}
 carriedOutcome='';carriedSwing=0;
 const sceneMemory=state.previous?.story?.seen;
 const prior=Array.isArray(sceneMemory)?sceneMemory.find(e=>e.id===scene.id&&e.age===state.age):null;
 const priorOption=scene.options.find(o=>o.id===prior?.choice);
 renderEncounterChoices(root,state,scene,{formatMoney:money,onChoose:choice=>{if(state.story?.pending?.id!==scene.id||state.story.pending.age!==state.age)return;const before=state;state=resolveEncounter(state,choice.id,rand(state.seed,state.age,'encounter-result'));if(state!==before){playSfx('choose');showResult(before,state,{label:storyText(choice.label,before.story)});}render();}});
 if(priorOption){
  const memory=document.createElement('details');
  memory.className='encounter-replay-memory';
  const summary=document.createElement('summary'),outcome=document.createElement('p');
  summary.textContent=t('Last time you chose “{answer}”.').replace('{answer}',storyText(t(priorOption.label),state.previous.story));
  outcome.textContent=prior.outcome;
  memory.append(summary,outcome);
  const later=state.previous.history.flatMap(r=>r.consequences??[]).find(c=>c.lesson===prior.id&&c.choice===prior.choice);
  if(later){
   const detail=document.createElement('p');
   detail.textContent=t('Age {n}').replace('{n}',later.age)+' · '+t(later.text);
   memory.append(detail);
  }
  root.prepend(memory);
 }

}
// After every choice: one sentence of what happened, then which numbers moved and by how much.
// What the pretend lives chose, told once the choice is made. Before it, a share is a hint about the
// right answer; after it, it is company.
let population=null;import('./population.js').then(m=>{population=m.POPULATION;dirty=true;try{render();}catch{}}).catch(()=>{});
function popLine(scene,option){const row=population?.scenes[scene]?.[option];if(!row||row[0]>=100)return [];const n=document.createElement('small');n.className='pop-line';n.textContent=t('{p}% chose this in the simulation').replace('{p}',row[0]);return [n];}
function pivotStake(pivot,state){
 const line={
  'promotion-away':'The salary, the city, and the people who stay behind are not the same choice.',
  'parent-ill':'Someone has to be home. The months do not pause for work.',
  'buy-house':'The house is a debt as well as a door.',
  'partner-choice':'This answer decides who is still in the room next year.'
 }[pivot.id];
 if(line)return line;
 const opts=openOptions(pivot,state);
 if(opts.some(o=>o.luck))return (pivot.prompt||'This question')+' The odds are on the button.';
 const well=opts.map(o=>o.effects?.wellbeing??0),cash=opts.map(o=>o.effects?.cash??0);
 if(Math.max(...well)-Math.min(...well)>=5)return (pivot.prompt||'This question')+' The answers do not cost the same mood.';
 if(Math.max(...cash)-Math.min(...cash)>=20000)return (pivot.prompt||'This question')+' One answer spends real money.';
 return (pivot.prompt||'This question')+' The answer stays for five years.';
}
function showResult(before,after,details={}){
 const answer=details.record??after.story.seen.at(-1);
 const sceneId=answer?.pivot??answer?.id;
 if(sceneId&&(details.record||sceneId.startsWith('r_')||sceneId.startsWith('family_exam')||sceneId.startsWith('teen_')||sceneId.startsWith('proposal_')||['care_returns','commitment'].includes(sceneId)||sceneId.startsWith('s_'))){
  const pivot=details.record?pivotById(sceneId):null;
  const title=pivot?(pivot.heading??questionFor(pivot,before).prompt):encounterById(sceneId)?.title;
  keepTurningPoint(store,before,{scene:sceneId,title,answer:details.label,met:familiarIds()});
 }
 let box=$('choice-result');if(!box){box=document.createElement('section');box.id='choice-result';box.setAttribute('role','status');$('editor').before(box);}
 const seen=after.story.seen.at(-1),moved=[],worth=s=>s.finance?netWorth(s.finance):s.cash;
 const d=(label,a,b,unit='')=>{const x=Math.round(b-a);if(x)moved.push(label+' '+(x>0?'+':'−')+unit+Math.abs(x).toLocaleString('en'));};
 d('Wellbeing',before.wellbeing,after.wellbeing);d('Health',before.health,after.health);if(before.finance){d('Personal net worth',worth(before),worth(after),'฿');d('Household buffer',before.cash,after.cash,'฿');}else d('Household buffer',before.cash,after.cash,'฿');
 for(const a of AXES)d(a.label,before.skills[a.key],after.skills[a.key]);
 const station=before.history?.at(-1),stationWell=station&&station.age===before.age?station.wellbeing:before.wellbeing,stationHealth=station&&station.age===before.age?station.health:before.health;
 const swing=Math.abs(Math.round(after.wellbeing-before.wellbeing))>=15||Math.abs(Math.round(after.health-before.health))>=15||Math.abs(Math.round(after.wellbeing-stationWell))>=15||Math.abs(Math.round(after.health-stationHealth))>=15||(before.finance&&Math.abs(worth(before))>=50000&&Math.abs(worth(after)-worth(before))>Math.abs(worth(before))*.3);
 box.replaceChildren();const p=document.createElement('p');p.textContent=details.text??dramaLine(after,storyText(seen.outcome,after.story));const shares=details.record?popLine(details.record.pivot,details.record.option):encounterById(seen?.id)?.options.length===1?[]:popLine(seen?.id,seen?.choice);const m=document.createElement('p');m.className='moved';m.textContent=moved.length?moved.join(' · '):'Nothing measurable changed yet. Some choices return later.';
 if(swing){const mark=document.createElement('p');mark.className='turning-mark';mark.textContent=t(after.wellbeing>before.wellbeing||after.health>before.health?'A turning point, upward':'A turning point');box.append(mark);carriedSwing=after.wellbeing>before.wellbeing||after.health>before.health?1:-1;}
 else if(Math.abs(Math.round(after.wellbeing-before.wellbeing))>=5){const why=document.createElement('p');why.className='decision-stakes';why.textContent=t(after.wellbeing>before.wellbeing?'The week felt lighter for it.':'The choice stayed with you after the day was over.');box.append(why);}
 box.append(p,m,...shares);
 document.body.classList.toggle('turning-point',!!swing);
 const scene=details.record?null:encounterById(seen?.id);
 const motif=scene?eventMotifFor(scene):null;
 if(motif&&preferences.stage!=='isometric'){
  const motion=!preferences.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sex=after.intake?.sex??after.birth?.sex??'female',look=appearance(rand,after.seed,'player',regionIdFor(after.birth),{sex}),dress=outfitFor(after,'player',sex,after.age,(birthYearOf(after)??1981)+after.age);
  const illustration=choiceIllustration(motif,after.seed,seen,motion,{sex,look:{...look,shirt:dress.top,bottom:dress.bottom,skirt:!!dress.skirt,feet:dress.feet}});
  if(illustration)p.after(illustration);
 }
 const rehearse=scene?.rehearse;if(rehearse&&!details.record){const note=document.createElement('p');note.className='decision-rehearse';note.textContent=t(rehearse);box.append(note);}
 if(restored?.state.seed===before.seed&&restored.state.age===before.age){
  const original=document.createElement('p');
  original.className='decision-rehearse';
  original.textContent=t('Last time you chose “{answer}”.').replace('{answer}',t(restored.answer));
  box.append(original);
  restored=null;
 }
 const record=details.record;
 if(record?.luck){const luck=document.createElement('p');luck.className='decision-luck';luck.textContent=record.luck.won?'This gamble paid off.':'This gamble did not pay off.';box.append(luck);}
 const locks=Object.entries(record?.locks??{});
 if(locks.length){const commitment=document.createElement('p');commitment.className='decision-commitment';commitment.textContent=t('Committed effort until age {age}: {values}').replace('{age}',after.age+5).replace('{values}',locks.map(([axis,n])=>t(AXES.find(a=>a.key===axis)?.label??axis)+' '+n+'/10').join(' · '));box.append(commitment);}
 const next=document.createElement('button');next.type='button';next.id='decision-continue';next.textContent=after.stage==='recap'?'See your life →':(after.story?.pending||pendingPivots(after).length)?'Next decision →':'Plan the next five years →';next.onclick=()=>{decisionOutcome=null;dismissedDecision=null;box.remove();tab=pendingPivots(state).length?'questions':state.age===15||state.age===20?'profile':'priorities';render();if(!pendingPivots(state).length)focusChapter();};box.append(next);
 decisionOutcome={label:details.label??'Your choice, recorded',scenario:record?.pivot??seen?.id,key:'outcome:'+after.age+':'+(record?.pivot??seen?.id)};
 box.hidden=false;localise(box);
 if(after.stage!=='recap'&&(after.story?.pending||pendingPivots(after).length)){
  carriedOutcome=[t(p.textContent),m.textContent].filter(Boolean).join(' ');
  decisionOutcome=null;box.remove();
 }
}
// The bar says roughly how much; the Money record says exactly. A clipped figure would be a wrong one.
const shortMoney=n=>Math.abs(n)<10000?n.toLocaleString('en'):new Intl.NumberFormat(document.documentElement.lang||'en',{notation:'compact',maximumSignificantDigits:3}).format(n);
function render(){setKin(state.birth?.household);if(state.stage!=='recap')delete $('title').dataset.rank;queueMicrotask(syncPlan);setPalette(paletteFor(state,state.age,lifeMoodAt(state,state.age),{scenario:tab==='questions'?shownPivots(state)[0]?.id:undefined}));const birth=state.stage==='birth';document.body.classList.toggle('birth-stage',birth);const end=state.stage==='recap',moving=!!travel,review=state.stage==='review'&&!moving;document.body.classList.toggle('recap-stage',end);document.body.classList.toggle('between-stations',moving);if(!end)document.body.classList.remove('show-ending-world','show-ending-details');endingWorldClose.hidden=!endingWorldOpen();placeEndingControls(endingWorldOpen());const first=state.profiles.length===0&&!state.intake;$('editor').hidden=!review;$('recap').hidden=!end;$('birth-info').hidden=!birth;$('commit').hidden=birth||moving||end;$('overview').hidden=birth;$('overview').textContent=mode==='world'?'Life course':'Growing world';$('childhood-memory').hidden=!(birth);const dock=document.querySelector('.rpg-dock');const main=document.querySelector('main');if(dock){dock.classList.toggle('shown',birth);main.style.gridTemplateRows=(birth)?'minmax(0,1fr) var(--rpg-height)':'1fr';}$('title').textContent=birth?'Before you choose.':moving?'Life keeps moving.':end?verdictTitle(state,t):first?'Your starting attributes':'Your next five years';$('chapter').textContent=birth?'THE BEGINNING':end?'YOUR LIFE, REPLAYED':moving?'BETWEEN THE STATIONS':'FIVE-YEAR REVIEW';$('stage-count').textContent=birth?'0 → 10':end?'0 → '+state.age:state.age+' → '+Math.min(80,state.age+5);$('narrative').hidden=review||end;$('narrative').textContent=birth?`Born into ${state.birth.home} in ${state.birth.place}. Raised by ${household(state.birth).text}. Live one life: from ten, spend ten points every five years and face its decisions; at the end, see where you went, what it cost and what it taught, then live again in the same world.`:moving?'Your plan is set. See what these years bring.':end?(state.death?.cause??'Your choices made a shape. Some plans held; others changed. Follow the amber course to see where you went.'):first?'Ten points. Choose a starting shape; revise your priorities every five years.':`Set your effort for ages ${state.age}–${Math.min(80,state.age+5)}.`;
if(birth){$('birth-info').replaceChildren();const dl=document.createElement('dl');const cohort=HISTORICAL_COHORTS[state.intake?.birthYear??state.birth?.birthYear];const fam=familyRecord(state);for(const[label,value]of [['Your household',state.birth.home],...(fam?[['Family',fam.guardians],['Siblings in childhood',fam.siblingsText]]:[]),['Starting condition',state.birth.body],['Temperament',state.birth.sensitivity],...(cohort&&cohort.year!==1981?[['Historical era',cohort.label]]:[]),...(state.intake?[['Sex-related body profile',{female:'Female',male:'Male',intersex:'Intersex variation'}[state.intake.sex]],...(state.intake.upbringing?[['Upbringing range',{constrained:'Limited household resources',middle:'Middle household resources',comfortable:'Comfortable household resources'}[state.intake.upbringing]]]:[])]:[])]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd);}$('birth-info').append(dl);}if(review){allocations();profiles();questions();const waiting=pendingPivots(state).length;$('priorities').hidden=tab!=='priorities';$('questions').hidden=tab!=='questions';$('profile').hidden=tab!=='profile';$('tab-priorities').setAttribute('aria-pressed',String(tab==='priorities'));$('tab-questions').setAttribute('aria-pressed',String(tab==='questions'));$('tab-profile').setAttribute('aria-pressed',String(tab==='profile'));$('tab-questions').textContent=waiting?`Questions · ${waiting}`:'Questions';$('effect-preview').hidden=tab==='priorities';$('points-note').textContent='10 / 10 points';{let g=$('gain-note');if(!g){g=document.createElement('span');g.id='gain-note';$('points-note').after(g);}g.hidden=first||$('life-deck')?.hidden===false;g.textContent='gain by age '+(state.age+5);}document.querySelector('.allocation-heading strong').textContent=first?'Your starting attributes':'Effort';$('shape-comparison').querySelector('summary').textContent=first?'View your starting shape':'Compare with your starting shape';document.querySelector('.starting-key').hidden=first;$('effect-preview').textContent=tab==='profile'?'Your direction affects wellbeing in this model. A chapter priority records what you value.':(state.age>=20&&state.profile.smoke==='yes'?'Smoking costs money and physical health in this model.':'Priorities change your skills, resources and wellbeing.');}if(end){recap();if(!endingAutoOpened){endingAutoOpened=true;queueMicrotask(()=>showEndingWorld(true));}}else{endingAutoOpened=false;recapAnchor=null;}const waitingQuestions=review?pendingPivots(state).length:0;$('commit').textContent=end?'Start a different life →':waitingQuestions?`Answer ${waitingQuestions} question${waitingQuestions>1?'s':''} →`:first?'Begin your path →':'Live 5 years →';$('commit').disabled=false;const last=state.history.at(-1);$('last-event').hidden=end;$('last-event').textContent=last&&state.age>10&&!moving?last.event:'';$('age-track').replaceChildren();for(let i=0;i<80;i++){const el=document.createElement('span');el.className=i+1<=age?'past':i===Math.floor(age)?'current':'';$('age-track').append(el);}renderEncounter();let feedback=$('focus-feedback');if(!feedback){feedback=document.createElement('section');feedback.id='focus-feedback';feedback.className='focus-feedback';$('editor').before(feedback);}feedback.replaceChildren();const evidence=focusEvidence(state);feedback.hidden=!evidence||birth||end||moving||!!state.story?.pending;if(!feedback.hidden){const label=document.createElement('h2');label.textContent='Last chapter'+' · '+evidence.from+'–'+evidence.to;const focus=document.createElement('p');focus.textContent='Chapter focus'+': '+FOCUSES[evidence.focus];const result=document.createElement('p');result.textContent=evidence.text;feedback.append(label,focus,result);}charts();consoleUI?.render();personalUI?.render();music?.updateMood();save();placeDeckAction();syncDecisionStage();transport?.render();dirty=true;}
function renderChildGuide(n){let bar=$('childhood-guide-controls');if(!bar){bar=document.createElement('div');bar.id='childhood-guide-controls';bar.className='childhood-guide-controls';for(const[label,key]of [['You','you'],['World','world']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{paused=true;consoleUI?.select(key);dirty=true;};bar.append(b);}const skip=document.createElement('button');skip.type='button';skip.id='skip-child-tutorial';skip.textContent='Skip tutorial';skip.onclick=skipTutorial;bar.append(skip);const decide=document.createElement('button');decide.type='button';decide.id='childhood-decide';decide.textContent='Make your choice';decide.setAttribute('aria-label','Make your choice');decide.onclick=()=>{dismissedDecision=null;render();};bar.append(decide);$('childhood-memory').prepend(bar);}$('skip-child-tutorial').hidden=n>=6;$('childhood-decide').hidden=!pendingChildChoice(state,age);}
// The world must say where you are, what year it is, and what the papers said.
// Without it the diorama is a picture with no year on it. A life with no birth
// year has no calendar to read: it says so, and it does not borrow a year.
// When the year's own event is already on the strip, the papers stay quiet:
// one event is told once.
function worldLine(viewAge){
 const head=$('world-headline');if(!head)return;
 if(state.stage==='recap'){head.hidden=true;return;}
 const shown=travel?.to??state,by=birthYearOf(shown),year=by===null?null:by+Math.floor(viewAge);
 const place=region(regionAt(shown,viewAge)).place;
 const told=state.stage==='birth'&&!!childhoodChapter(shown,Math.floor(viewAge)).happening;
 const lines=year===null?[]:headlinesFor(year);
 head.textContent=topConsole?t(place):worldLineParts({year,place,headline:lines[0]??null,told,t});
 head.hidden=!head.textContent;
}
function updateYearReadout(shownAge){
 const camera=$('world-view'),year=Math.floor(shownAge),visible=travel?.to??state;
 document.body.classList.toggle('learning-controls',state.stage==='birth'&&shownAge<5);
 camera.hidden=state.stage==='recap'||(state.stage==='birth'&&shownAge<5);
 const tour=camera.querySelector('[value="tour"]');
 tour.disabled=region(regionAt(visible,shownAge)).country!=='TH';
 if(tour.disabled&&camera.value==='tour')camera.value='follow';
 worldLine(shownAge);
 topConsole?.update(thaiEraYear(),shownAge>=15);
 if(state.stage==='birth'){
  const chapter=childhoodChapter(state,year),guide=year<5?CHILD_TUTORIAL[Math.min(year,4)]:null;
  $('childhood-year').textContent=childView!==null?'Looking back':year<6?'Your family decides':'Your choices begin';
  $('childhood-title').textContent=guide?.[0]??chapter.title;
  $('childhood-decision').textContent=guide?.[1]??chapter.decision;
  $('childhood-biology').textContent=chapter.biology;
  $('family-income').textContent=t('Family income · ฿'+chapter.income.toLocaleString('en')+' / year · game scenario');
  $('childhood-back').hidden=year===0;$('childhood-now').hidden=childView===null;
  renderChildGuide(year);
 }
 document.querySelectorAll('#age-track span').forEach((el,i)=>{
  el.classList.toggle('past',i+1<=age);
  el.classList.toggle('current',i===Math.floor(age));
 });
 $('age-track').setAttribute('aria-valuenow',String(year));
 const eraInfo=thaiEraForState(visible,year);
 $('age').textContent=eraInfo?`Age ${year} · ${eraInfo.year}`:'Age '+year;
 const worth=state.finance?netWorth(state.finance):state.cash;
 // A number is not a sentence: each figure is printed with its word, most needed first.
 const thaiPhone=document.documentElement.lang==='th'&&matchMedia('(max-width:720px)').matches;
 $('age-metrics').replaceChildren(...[(thaiPhone?'สุขภาพ':'Health'),(thaiPhone?'ใจ':'Wellbeing')].map((word,i)=>{const part=document.createElement('span');part.textContent=(thaiPhone?word:t(word))+' '+Math.round(i?state.wellbeing:state.health);return part;}).concat((()=>{const part=document.createElement('span');part.textContent='฿'+shortMoney(worth);return part;})()));
 const opened=state.history.filter(r=>r.age<state.age).at(-1);
 const stationSwing=opened&&(Math.abs(Math.round(state.wellbeing-opened.wellbeing))>=15||Math.abs(Math.round(state.health-opened.health))>=15);
 document.body.classList.toggle('turning-point',!!stationSwing||document.body.classList.contains('turning-point'));
 if(stationSwing){const well=$('age-metrics').children[1];if(well){well.classList.add('turning-mark');well.title=t('Turning point');}}
}

function describeScene(shownAge,focusSchoolOutcome){
 const year=Math.floor(shownAge),context=routineContext(travel?.to??state,shownAge),goal=state.profiles.at(-1)?.profile.aim??'balance';
 const activity=routine('player',shownAge,elapsed,goal,context);
 const district=['work','craft'].includes(activity.pose)?context.workplace.id:['study','exercise','garden'].includes(activity.pose)?'local':context.residence.district;
 const place=activity.moving?'In transit':DISTRICTS[district].label;
 const location=t(year<3?'Your family home':year<6?'Beyond the cradle':year<10?'Your neighborhood':place);
 if($('location').textContent!==location)$('location').textContent=location;
 const label=t(mode==='course'?'Life course from birth to '+state.age+', with planned age stations and recorded changes in priorities.':
  year<10?`Age ${year}: ${year<3?'a close view of the family around a baby in a cradle':'the view expands to home, neighbors and school'}.`:
  t('Age {n}: {place}. {activity}.').replace('{n}',String(year)).replace('{place}',t(place)).replace('{activity}',t(activity.action).replace(/\.$/,'')));
 if($('world').getAttribute('aria-label')!==label)$('world').setAttribute('aria-label',label);
 if(focusSchoolOutcome)return t(activity.action);
 const by=birthYearOf(state);
 // Keep the two years on the same line when a narrow caption wraps.
 const endingLine=state.stage==='recap'?[verdictTitle(state,t),t('Age {n}').replace('{n}',String(state.age)),...(by!==null?[`${by}\u2060–\u2060${by+state.age}`]:[])].join(' · '):null;
 return mode==='course'?'Amber: the life you lived · one line per place · rings mark a move.':
  state.stage==='recap'?endingLine:routineCaption(shownAge,elapsed,goal,context);
}
let watchingJourney=false;
const nextMoment=document.createElement('button');
nextMoment.id='next-moment';
nextMoment.type='button';
nextMoment.textContent='Next moment →';
nextMoment.hidden=true;
document.querySelector('.world-tools').append(nextMoment);
function advanceJourney(){
 const event=nextJourneyEvent(travel.to,travel.handled);
 if(event&&event.age<=age){
  age=event.age;travelEvent=event;if(event.origin==='crisis')elapsed=!july&&event.offer==='move'?24:0;render();return;
 }
 if(age<travel.to.age)return;
 state={...travel.to,journey:undefined,chapterChoiceAge:undefined};
 // Quick advance can leave the world paused at breakfast. Let this completed path
 // arrive at the workday phase of the recorded routine, without starting motion.
 const schoolOutcome=schoolOutcomeRow(state);
 if(!watchingJourney||schoolOutcome)elapsed=reviewSceneTime(state)??([24,30,40,50][Math.floor(state.age/5)%4]);
 if(july){elapsed=0;paused=true;}
 if(schoolOutcome)paused=true;
 travel=null;age=state.age;
 tab=pendingPivots(state).length?'questions':state.age===15||state.age===20?'profile':'priorities';
 if(state.stage==='recap')mode='course';
 tellChapter();
 render();keepCurrentPoint();focusChapter();
}
function stepJourney(){
 if(!travel||travelEvent)return;
 watchingJourney=false;paused=true;
 age=nextJourneyEvent(travel.to,travel.handled)?.age??travel.to.age;
 advanceJourney();
}
nextMoment.onclick=stepJourney;
function startChapter(watch=false){
 if(decisionOutcome||offerVisit)return;
 closeDepartureReplay();
 $('choice-result')?.remove();dismissedDecision=null;
 if(state.stage==='recap'){location.href='../intake/?next=1';return;}
 if(state.stage!=='review'||travel||july&&state.age!==20)return;
 if(state.story?.pending||pendingPivots(state).length){tab='questions';render();return;}
 let source=state;
 const routes=availablePathways(state.age,state);
 if(routes.length&&!routes.some(([key])=>key===state.pathway))source={...source,pathway:state.age<20?'school':'work'};
 if(state.profiles.length===0&&!state.intake)source={...source,attributes:{...state.effort},original:{...state.effort},history:state.history.map(r=>({...r,effort:{...state.effort}}))};
 if(!july)source={...source,pendingAlternatives:stationAlternatives(source)};
 const next=live(source);
 if(next.age<=source.age)return;
 playSfx('advance');
 state=source;travel={from:age,to:next,handled:[]};
 mode='world';watchingJourney=watch;paused=!watch;
 if(watch){render();queueMicrotask(()=>nextMoment.focus({preventScroll:true}));}
 else stepJourney();
}
// The canvas keeps its last frame while a panel opens over it. Redraw at the new size, even when paused.
new ResizeObserver(()=>{dirty=true;}).observe($('world').parentElement);
// A plan is seen before it is lived: the person sets out for the place it happens in.
function showPlan(){if(travel||mode!=='world')return;elapsed=Math.floor(elapsed/60)*60+(paused||preferences.motion||reducedWorldMotion.matches?24:13);if($('world-view').value!=='follow')$('world-view').value='follow';dirty=true;}
$('commit').onclick=()=>startChapter();
$('tab-priorities').onclick=()=>{tab='priorities';render()};$('tab-questions').onclick=()=>{tab='questions';render()};$('tab-profile').onclick=()=>{tab='profile';render()};$('overview').onclick=()=>{
 if(mode==='course'){mode='world';$('overview').textContent=t('Life course');dirty=true;return;}
 const wasPaused=paused;paused=true;dirty=true;openRouteView(state,{trigger:$('overview'),onClose:()=>{paused=wasPaused;dirty=true;}});
};$('reset').onclick=()=>{location.href=july?julyDemoURL('/course/july-1997.html',preferences.language):'../intake/?next=1';};
$('world-view').onchange=()=>{closeDepartureReplay();dirty=true;};
const departure=createDeparture(document.querySelector('.stage'));
const replayDeparture=$('replay-departure');
let departureReplay=null;
function closeDepartureReplay(){if(!departureReplay)return;paused=departureReplay.wasPaused;departureReplay=null;dirty=true;}
replayDeparture.onclick=()=>{
 if(departureReplay){closeDepartureReplay();return;}
 departureReplay={progress:0,wasPaused:paused};paused=false;$('world-view').value='follow';dirty=true;
};
const transport=initTransport({getView:()=>state.stage==='recap'?(endingWorldOpen()?'ending-world':'ending'):'life',canAnimate:()=>!preferences.motion&&!reducedWorldMotion.matches,getPaused:()=>paused||tempo().held,getTempo:tempo,setPaused:value=>{if(!value&&travel)watchingJourney=true;paused=value;dirty=true;},getSpeed:()=>speed,setSpeed:value=>{speed=value;dirty=true;}});
// The ending world's controls belong to the world's own band, not to the app
// header: the header steps aside for the picture, so the replay keys and the way
// back travel with it. They return to the header when the world closes.
const transportEl=$('transport'),transportHome=transportEl.parentElement,worldTools=document.querySelector('.world-tools');
worldTools.append(endingWorldClose);
function placeEndingControls(open){
 if(open)$('scene-caption').dataset.rank='1';else delete $('scene-caption').dataset.rank;
 if(open){if(transportEl.parentElement!==worldTools)worldTools.insertBefore(transportEl,$('overview'));return;}
 // The top console adopts the transport when it builds; give it back to that bar,
 // not to the world head it started in, which the console hides.
 const home=document.querySelector('.top-main')??transportHome,more=home.querySelector('.top-more');
 if(transportEl.parentElement!==home){if(more)home.insertBefore(transportEl,more);else home.append(transportEl);}
}
$('childhood-back').onclick=()=>{childView=Math.max(0,Math.floor(childView??age)-1);dirty=true;};$('childhood-now').onclick=()=>{childView=null;dirty=true;};
function tick(now){
 const dt=lastTime?Math.min((now-lastTime)/1000,.1):0;lastTime=now;
 const arriving=arrival>0;document.body.classList.toggle('arriving',arriving);$('arrival').hidden=!arriving;
 if(arriving){showBirthOpening(dt);requestAnimationFrame(tick);return;}
 const tutorialAge=state.stage==='birth'?age:null;
 const automatic=state.stage==='birth'||!!travel,motionAllowed=!preferences.motion&&!reducedWorldMotion.matches,rhythm=tempo();
 const move=travel&&bangkokDeparture(travel.to,travel.from,travel.to.death?.age??travel.to.age);
 const start=move?move.since-DEPARTURE_WINDOW:Infinity;
 if(departureReplay&&(!paused&&!rhythm.held&&motionAllowed)){
  departureReplay.progress+=dt/4.8;
  if(departureReplay.progress>=1)closeDepartureReplay();
 }
 const animating=!paused&&!rhythm.held&&motionAllowed&&(state.stage!=='recap'||endingWorldOpen());
 const arrive=()=>{
  if(travel){advanceJourney();return;}
  if(state.stage!=='birth')return;
  const stop=nextChildAge(state);
  if(age>=stop&&stop<10){age=stop;render();return;}
  if(age>=10){
   state=begin(state);age=10;speed=Math.max(2,speed);tab='questions';
   render();keepCurrentPoint(true,familiarIds());focusChapter();
  }
 };
 if(animating){elapsed+=dt*rhythm.sceneSpeed;if(automatic&&childView===null){const rate=move&&age>=start?Math.min(rhythm.yearSpeed,.8):rhythm.yearSpeed;age+=dt*rate/(state.stage==='birth'?childYearSeconds(age):4);arrive();}}
 else if(!paused&&!rhythm.held&&automatic&&!motionAllowed){if(state.stage==='birth'&&age<5)age=Math.min(5,age+dt*rhythm.yearSpeed/childYearSeconds(age));else if(move&&age<move.since)age=Math.min(move.since,Math.max(start,age)+dt*DEPARTURE_WINDOW/3);else age=state.stage==='birth'?nextChildAge(state):travel.to.age;arrive();}
 updateChoiceIllustrations(elapsed,animating&&!document.hidden);
 if(tutorialAge!==null&&tutorialAge<5&&age>=5)rememberTutorial();
 const shownAge=childView??age,year=Math.floor(shownAge);
 const readoutChanged=dirty||year!==lastReadoutAge;
 // The canvas follows the clock. Year controls need a new projection only when
 // the year or view changes. Stable text should never wake the page-wide localizer.
 if(readoutChanged){
  lastReadoutAge=year;
  updateYearReadout(shownAge);
  setPalette(paletteFor(travel?.to??state,shownAge,undefined,{scenario:!travel&&tab==='questions'?shownPivots(state)[0]?.id:undefined}));
  const replayable=!travel&&state.stage==='review'&&!rhythm.held&&bangkokDeparture(state,state.age-.01,state.age);
  replayDeparture.hidden=!replayable;
  const label=t(departureReplay?'Close departure':'Replay departure');
  if(replayDeparture.textContent!==label)replayDeparture.textContent=label;
  transport.render();
 }
 if(readoutChanged||((animating||move&&!paused&&!rhythm.held)&&now-lastPaint>=1000/30-1)){
  lastPaint=now;
  const camera=$('world-view').hidden?'follow':$('world-view').value;
  const progress=departureReplay?.progress??(move&&age>=start&&age<move.since?(age-start)/DEPARTURE_WINDOW:null);
  const showing=progress!==null&&mode==='world'&&camera==='follow'&&!rhythm.held;
  const focusSchoolOutcome=!travel&&mode==='world'&&camera==='follow'&&!!schoolOutcomeRow(state);
  document.body.classList.toggle('school-outcome-view',focusSchoolOutcome);
  let caption=describeScene(shownAge,focusSchoolOutcome);
  if(showing){
   const life=travel?.to??state;
   departure.draw(progress,!motionAllowed,regionAt(life,(move?.since??state.age)-.01));
   caption='Leaving for college in Bangkok';
  }else{
   departure.hide();
   const presentation=drawWorld($('world'),travel?.to??state,shownAge,elapsed,mode,{animating,camera,focusSchoolOutcome});
   caption=presentation?.caption??caption;
  }
  caption=state.stage==='recap'&&endingWorldOpen()?verdictTitle(state,t):t(caption);
  if($('scene-caption').textContent!==caption)$('scene-caption').textContent=caption;
  dirty=false;
 }
 if((state.stage==='birth'||travel)&&now-lastCheckpoint>2000){lastCheckpoint=now;save();}requestAnimationFrame(tick);
}
window.addEventListener('life-language-ready',()=>render());
window.addEventListener('life-open-you',()=>consoleUI?.select?.('you'));window.addEventListener('life-preferences',()=>{if(endingWorldOpen()&&preferences.motion)paused=true;dirty=true;render();});window.addEventListener('life-fonts-loaded',()=>{dirty=true;});window.addEventListener('life-stage-art',()=>{dirty=true;});window.addEventListener('life-settings-open',()=>{paused=true;dirty=true;});window.addEventListener('life-bucket-open',()=>{paused=true;dirty=true;});initSettings();window.addEventListener('resize',()=>{dirty=true;if(state.stage==='recap')balanceRecap($('recap'));arrangeDeck($('life-deck'));placeDeckAction();});document.addEventListener('visibilitychange',()=>{lastTime=0;if(document.hidden){paused=true;dirty=true;}});consoleUI=initConsole({july,offerLink,getState:()=>state,getAge:()=>age,isMoving:()=>!!travel,change:next=>{if(july)return;state=next;if(travel){state={...state,pendingAlternatives:stationAlternatives(state)};travel={...travel,to:live(state)};}render();}});if(!july)personalUI=initPersonalConsole({getState:()=>state,isMoving:()=>!!travel});if(state.stage==='review'&&shownPivots(state).length)tab='questions';if(previewStart)keepCurrentPoint(true,[]);render();requestAnimationFrame(tick);

// The record up to the year being lived, and not one year further.
function setChart(year){const ys=Object.keys(SET_CLOSE).map(Number).filter(y=>y<=year),max=Math.max(...ys.map(y=>SET_CLOSE[y])),pts=ys.map((y,i)=>`${(i/(ys.length-1)*296+2).toFixed(1)},${(66-SET_CLOSE[y]/max*62).toFixed(1)}`).join(' '),fig=document.createElement('figure');fig.className='market-chart';const svgNS='http://www.w3.org/2000/svg',svg=document.createElementNS(svgNS,'svg'),line=document.createElementNS(svgNS,'polyline');svg.setAttribute('viewBox','0 0 300 68');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('SET {a}–{b}').replace('{a}',String(ys[0])).replace('{b}',String(year)));line.setAttribute('points',pts);line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','2');line.setAttribute('vector-effect','non-scaling-stroke');svg.append(line);const cap=document.createElement('figcaption'),n=y=>Math.round(SET_CLOSE[y]).toLocaleString('en');cap.textContent=`${ys[0]}: ${n(ys[0])} · ${year}: ${n(year)}. `+t('SET Index, December close (Wikipedia table).');fig.append(svg,cap);return fig;}
document.addEventListener('life-branch',({detail,target})=>{
 if(detail?.stage!=='review'||!validate(detail))return;
 takeBranch(()=>forgetAfter(store,detail,state),target);
});

// The planner and the top console.
let lifePlan,topConsole;
function thaiEraYear(){const shown=travel?.to??state,by=birthYearOf(shown);return by===null?null:by+Math.floor(childView??age);}
function syncPlan(){if(!lifePlan)return;if(state.stage==='review'&&!travel)lifePlan.draw();else lifePlan.hide();nextMoment.hidden=!travel||!!travelEvent;
 if(topConsole){topConsole.update(thaiEraYear(),(childView??age)>=15);}}
queueMicrotask(()=>{const commit=$('commit'),home=document.querySelector('.console-actions');lifePlan=initLifePlan({mount:$('editor').parentElement,getState:()=>state,apply:next=>{if(next===state)return;const ended=state.stage!=='recap'&&next.stage==='recap';state=next;if(ended){age=state.age;mode='course';tab='priorities';}save();render();if(ended)focusChapter();},commit,commitHome:home,july,onChosen:plan=>{if(plan)showPlan();},motorbikeMemory,careerOffer:s=>offerLink(s,'job'),guardian:()=>localName(familyGuardians(state)[1].name),replaySchoolReview,otherSchoolReview,canWatch:()=>!state.story?.pending&&!pendingPivots(state).length,watch:()=>startChapter(true),canRewind:age=>pointAges(store,state).includes(age),rewind:rewindTo});topConsole=initTopConsole({openWorld:()=>consoleUI?.select?.('world'),openYou:july?undefined:()=>consoleUI?.select?.('you')});render();});
