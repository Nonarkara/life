import {LESSONS} from './lessons.js';
import {ikigai} from './ikigai.js';
import {t} from './i18n.js';
import {drawRouteMap,routeModel,routeText} from './routemap.js';
import {netWorth} from './finance.js';
import {preferences} from './i18n.js';
import {rememberedMoments} from './recap.js';
import {baselineComparison} from './baseline.js';
import {recordLife} from './lives.js';
import {birthURL} from './birthcode.js';
import {resultShare,deliverShare,copyShare} from './share-result.js';
import {lifeCardView} from './card-view.js';
import {replayComparison} from './replay-compare.js';
import {branchTradeoffs,sameBirthEchoes} from './replay-echoes.js';
import {renderReading,themCode} from './life-reading.js';
import {pathOf,lifeArc} from './life-verdict.js';
import {climaxEnding} from './life-drama.js';
import {buildCV} from './cv.js';
import {STOPS,visitedStops} from './journey-stops.js';
import {scoreLife} from './life-collection.js';
import {dareTally} from './chapter-dares.js';
import {recordAlmanac} from './almanac.js';
import {renderAlmanacDrawer} from './almanac-view.js';
import {recordTaste} from './taste-engine.js';
// A row that says zero is a row that takes space and says nothing. Sentences are
// written as clauses joined by ' · '; a clause whose own count is zero is dropped
// from the line, in whatever language the reader chose.
export function withoutZeroClauses(template,counts){
 const clauses=String(template).split(' · ');
 const kept=clauses.filter(clause=>{
  const hit=counts.find(([key])=>clause.includes('{'+key+'}'));
  return !hit||hit[1]!==0;
 });
 return kept.join(' · ');
}
import {encounterById,storyText,ENCOUNTERS} from './encounters.js';
import {metScenes} from './scene-memory.js';
import {kitchenFeeds} from './diorama-plan.js';
import {birthYearOf,thaiEraForYear} from './thai-history.js';
import {POPULATION} from './population.js';
const NS='http://www.w3.org/2000/svg';let resizeObserver,releaseCard;
const baseMetrics=[['health','Physical health','#192e2c'],['wellbeing','Wellbeing','#a35d00'],['cash','Household buffer','#a32750']];
const money=n=>'฿'+Math.round(n).toLocaleString('en');
function lifeNotes(state){
 const notes=[],seen=new Set();
 for(const e of state.story?.seen??[]){if(seen.has(e.id))continue;const sc=encounterById(e.id);if(sc?.rehearse){seen.add(e.id);notes.push({id:e.id,age:e.age,title:sc.title,text:sc.rehearse});}}
 return notes;
}
export function growthWindows(history){
 const periods=history.slice(1).map((row,i)=>({from:history[i].age,to:row.age,cash:row.cash-history[i].cash,health:row.health-history[i].health,wellbeing:row.wellbeing-history[i].wellbeing,rate:(row.cash-history[i].cash)/(row.age-history[i].age)})).filter(r=>Number.isFinite(r.rate));
 const fastest=periods.filter(r=>r.cash>0).sort((a,b)=>b.rate-a.rate||a.from-b.from)[0]??null;
 return {fastest,slowed:fastest?periods.find(r=>r.from===fastest.to&&r.rate<fastest.rate)??null:null};
}
let routeObserver;
export function renderEnding(root,state,{storage}={}){
 if(storage===undefined){try{storage=localStorage;}catch{storage=null;}}
 releaseCard?.();resizeObserver?.disconnect();routeObserver?.disconnect();const personal=!!state.finance,metric=baseMetrics.map(([key,label,color])=>[key,key==='cash'&&personal?'Personal net worth':label,color]);const rows=personal?state.history.map(row=>({...row,cash:row.finance?netWorth(row.finance):0})):state.history;if(!rows.length)return;
 // The recap is read in two stacks that stand side by side: the life itself on the left, what it came to on the right.
 // Each stack is its own flow, so one column never leaves a hole beside the other.
 const lead=document.createElement('div');lead.className='recap-column recap-column--lead';
 const data=document.createElement('div');data.className='recap-column recap-column--data';
 root.append(lead,data);
 // One page, one path for the eye: the verdict is the title, then the arc of the life, then what it comes to.
 {const v=document.createElement('section');v.className='ending-verdict';const say=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;return n;};
  const named=text=>storyText(t(text),state.story);
  const arc=lifeArc(state,id=>encounterById(id)?.title??null);
  if(arc){const fig=document.createElement('figure');fig.className='arc';const NSs='http://www.w3.org/2000/svg',svgEl=document.createElementNS(NSs,'svg'),lo=Math.min(...arc.points.map(p=>p.v)),hi=Math.max(...arc.points.map(p=>p.v)),a0=arc.points[0].age,span=Math.max(1,arc.end-a0),X=p=>(p.age-a0)/span*100,Y=p=>30-(p.v-lo)/Math.max(1,hi-lo)*26-2;svgEl.setAttribute('viewBox','0 0 100 30');svgEl.setAttribute('preserveAspectRatio','none');svgEl.setAttribute('role','img');svgEl.setAttribute('aria-label',t('Wellbeing across this life'));const line=document.createElementNS(NSs,'polyline');line.setAttribute('points',arc.points.map(p=>X(p)+','+Y(p)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','1.5');line.setAttribute('vector-effect','non-scaling-stroke');svgEl.append(line);const plot=document.createElement('div');plot.className='arc-plot';plot.append(svgEl);fig.append(plot);
   if(arc.twist){const p=arc.points.find(q=>q.age===arc.twist.age),dot=document.createElement('span');dot.className='arc-dot';dot.style.left=X(p)+'%';dot.style.top=Y(p)/30*100+'%';plot.append(dot);}
   const dl=document.createElement('dl');dl.className='arc-beats';const beat=(k,x)=>dl.append(say('dt',null,t(k)),say('dd',null,x));
   // The rise is named from the line that is drawn: if it never got above where it began, say so.
   const upTo=arc.points.filter(p=>p.age<=arc.peak),top=upTo.reduce((m,p)=>p.v>m.v?p:m,upTo[0]).age;
   beat('Rise',top===a0?t('It started at its best'):t('Climbed until {a}').replace('{a}',top));
   beat('Twist',arc.twist?(t('At {a}').replace('{a}',arc.twist.age)+(arc.twist.what?': '+named(arc.twist.what):'')):t('Nothing broke it'));
   beat('End',state.death?t(state.death.ordained?'Walked out at {a}':'Over at {a}').replace('{a}',state.death.age):arc.twist?(arc.back===null?t('It ended there'):arc.back?t('It came back'):t('It never came back')):t('It held to the end'));
   fig.append(dl);v.append(fig);}
  // What this life did that no other did: its three heaviest answers, in the words it was given at the time.
  // ponytail: the translated line drops the luck suffix of an uncertain outcome; the saved English keeps it.
  {const weight=e=>Math.abs(e.effects?.wellbeing??0)+Math.abs(e.effects?.health??0)+Math.log10(1+Math.abs(e.effects?.cash??0));
   const did=(state.story?.seen??[]).filter(e=>e.outcome).sort((a,b)=>weight(b)-weight(a)).slice(0,3).sort((a,b)=>a.age-b.age);
   if(did.length){const ol=document.createElement('ol');ol.className='verdict-did';for(const e of did){const li=document.createElement("li"),enc=encounterById(e.id),o=enc?.options.find(x=>x.id===e.choice),line=say('span',null,o?.outcome&&!o.uncertain?named(o.outcome):storyText(e.outcome,state.story));if(enc?.title)line.prepend(say('span','did-what',named(enc.title)+' · '));li.append(say('b',null,String(e.age)),line);ol.append(li);}v.append(ol);}}
  const climax=climaxEnding(state);if(climax)v.append(say('p','verdict-climax',t(climax)));
  if(state.death&&!state.death.ordained){v.append(say('p','verdict-cause',t(state.death.cause)));const sex=state.intake?.sex;v.append(say('p','verdict-death',t(sex==='female'?'“Do you still have the dream, girl?” Death asked, and picked you up.':sex==='male'?'“Do you still have the dream, boy?” Death asked, and picked you up.':'“Do you still have the dream, child?” Death asked, and picked you up.')));if(/mind/.test(state.death.cause))v.append(say('p','score-credit',t('If this is close to home, the Mental Health Hotline is 1323.')));}
  const fed=Array.from({length:state.age+1},(_,a)=>kitchenFeeds(state,a));v.append(say('p',null,t('The Thai word for family, ครอบครัว, has the kitchen, ครัว, inside it. At its fullest yours fed {a}. At the end, {b}.').replace('{a}',Math.max(...fed)).replace('{b}',fed.at(-1))));
  lead.append(v);}
 const numbers=document.createElement('details');numbers.className='full-life-record ending-numbers';{const s=document.createElement('summary');s.textContent='The numbers';numbers.append(s);}
 const population=POPULATION.paths[pathOf(state)];
 if(population){
  const p=document.createElement('p');p.className='fine';
  p.textContent=t('In the simulated sample, {share}% fell into the same risk group. Of that group, {early}% died before 60.')
   .replace('{share}',population.share).replace('{early}',population.early);
  numbers.append(p);
 }
 // How much of the bank this device has met, across lives.
 {const met=new Set([...metScenes()].filter(id=>encounterById(id)));if(met.size){const p=document.createElement('p');p.className='fine';p.textContent=t('Across your lives on this device you have met {a} of {b} scenes.').replace('{a}',met.size).replace('{b}',ENCOUNTERS.length);numbers.append(p);}}
 // Where the life went leads the ending; the resource tracks follow it.
 const route=document.createElement('figure'),map=document.createElement('canvas'),model=routeModel(state);route.className='ending-route';map.setAttribute('role','img');map.setAttribute('aria-label',routeText(state));map.style.setProperty('--route-lanes',model.lanes.length);route.append(map);lead.append(route);
 const moments=document.createElement('details'),momentTitle=document.createElement('summary'),momentList=document.createElement('ol');
 moments.hidden=true;momentTitle.textContent=t('Remembered events');
 for(const {age,labels} of model.marks){
  const item=document.createElement('li');
  item.textContent=t('Age {n}').replace('{n}',age)+' · '+labels.map(t).join(' · ');
  momentList.append(item);
 }
 moments.append(momentTitle,momentList);route.append(moments);
 routeObserver=new ResizeObserver(()=>{moments.hidden=!drawRouteMap(map,state);});routeObserver.observe(map);
 // Ikigai: four readings and the overlap between them. Money alone cannot fill it.
 const reading=ikigai(state);if(reading){const box=document.createElement('section');box.className='ending-ikigai';box.setAttribute('aria-label','Ikigai');const head=document.createElement('h2');head.textContent='Ikigai '+reading.score+' / 100';box.append(head);const list=document.createElement('dl');for(const[key,label,hint]of [['love','What you love','effort toward your chosen direction, kept up and made into something'],['good','What you became good at','practice, not what you were born with'],['world','What the world got from you','help, care, teaching, raising others'],['paid','What sustained you','chapters where income covered costs; enough, not wealth']]){const dt=document.createElement('dt'),dd=document.createElement('dd'),bar=document.createElement('span'),small=document.createElement('small');dt.textContent=label;small.textContent=hint;bar.className='ikigai-bar';bar.style.setProperty('--v',(reading.parts[key]??0)+'%');dd.append(bar,document.createTextNode(reading.parts[key]===null?'—':String(reading.parts[key])));dt.append(small);list.append(dt,dd);}
 // Where the four readings meet: the overlaps were computed all along and never shown.
 {const dt=document.createElement('dt'),dd=document.createElement('dd'),small=document.createElement('small');dd.className='ikigai-overlaps';dt.textContent='Where they meet';small.textContent='each overlap is the weaker of its two readings';dt.append(small);[['passion','Passion'],['mission','Mission'],['vocation','Vocation'],['profession','Profession']].forEach(([k,l],i)=>{const w=document.createElement('span');w.textContent=l+' '+(reading.overlaps[k]??'—');dd.append(w);});list.append(dt,dd);}
 const note=document.createElement('p');note.className='fine';note.textContent='Overall is the geometric mean of the four, so one strong reading cannot carry the others. A game proxy, not a psychological test.';box.append(list,note);numbers.append(box);}
 // Lessons: what past choices cost later, and what each one was teaching.
 const returned=state.history.flatMap(r=>r.consequences??[]),taken=(state.story?.seen??[]).filter(e=>LESSONS.some(l=>l.id===e.id));
 const at60=state.history.find(r=>r.age===60&&r.finance),period=at60&&state.finance?.receipts.find(r=>r.kind==='period'&&r.age===60),monthly=period?Math.max(1,Math.round(period.essential/Math.max(1,period.months))):0;
 if(returned.length||taken.length||at60){const box=document.createElement('section');box.className='ending-lessons';box.setAttribute('aria-label','Lessons this life taught');
  if(at60&&monthly){const p=document.createElement('p');p.className='ending-runway';const months=Math.max(0,Math.floor(netWorth(at60.finance)/monthly));p.textContent=months<24?t('At 60 you could have lived '+months+' months without income.'):t('At 60 you could have lived {n} years without income.').replace('{n}',Math.floor(months/12));box.append(p);}
  if(returned.length){const h=document.createElement('h2');h.textContent='What your choices cost later';const ol=document.createElement('ol');for(const c of returned){const li=document.createElement('li'),age=document.createElement('b'),text=document.createElement('span'),from=document.createElement('small');age.textContent='Age '+c.age;from.textContent=LESSONS.find(l=>l.id===c.lesson)?.title??'';text.append(from);text.append(document.createTextNode(c.text+(c.cash?' '+(c.cash>0?'+':'−')+money(Math.abs(c.cash)):'')));li.append(age,text);ol.append(li);}box.append(h,ol);}
  if(taken.length){const h=document.createElement('h2');h.textContent='Lessons this life taught';const ol=document.createElement('ol');ol.className='taught';for(const e of taken){const l=LESSONS.find(x=>x.id===e.id),li=document.createElement('li'),title=document.createElement('b'),chose=document.createElement('span'),lesson=document.createElement('p'),link=document.createElement('a');title.textContent=l.title;chose.textContent=t('You chose: '+l.options.find(o=>o.id===e.choice).label);lesson.textContent=l.lesson;link.href=l.source;link.target='_blank';link.rel='noopener';link.textContent='Read the essay';li.append(title,chose,lesson);if(l.source)li.append(link);ol.append(li);}box.append(h,ol);}
  root.append(box);}
 // This life beside the last one, when there was one.
 {const cmp=replayComparison(state);if(cmp){const box=document.createElement('section');box.className='ending-compare';box.setAttribute('aria-label',t('Compared with your last life'));const h=document.createElement('h2');h.textContent=t('Compared with your last life');box.append(h);
  const fmt=(v,k)=>k==='baht'?'฿'+Math.round(v).toLocaleString('en'):String(v);const table=document.createElement('dl');for(const [label,before,now,kind] of cmp.rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=t(label);dd.textContent=fmt(before,kind)+' → '+fmt(now,kind);table.append(dt,dd);}box.append(table);
  if(cmp.restartedAt!==undefined){
   const p=document.createElement('p');
   p.textContent=t('You went back to age {n}.').replace('{n}',cmp.restartedAt);box.append(p);
  }
  if(cmp.earlyRoad&&cmp.earlyRoad.age!==cmp.split?.age){
   const p=document.createElement('p');
   p.textContent=t('At age {n} your study or work changed from {a} to {b}.')
    .replace('{n}',cmp.earlyRoad.age).replace('{a}',t(cmp.earlyRoad.before)).replace('{b}',t(cmp.earlyRoad.now));box.append(p);
  }
  if(cmp.split){const p=document.createElement('p');p.textContent=t('The two lives first parted at age {n}. Then: {a}. Now: {b}.').replace('{n}',cmp.split.age).replace('{a}',t(cmp.split.before)).replace('{b}',t(cmp.split.now));box.append(p);}
  const trade=branchTradeoffs(state);
  if(trade){
   if(trade.lost.length){const p=document.createElement('p');p.className='ending-tradeoff';p.textContent=t('Left behind from your last life: {items}.').replace('{items}',trade.lost.map(x=>t(x)).join(', '));box.append(p);}
   if(trade.gained.length){const p=document.createElement('p');p.className='ending-tradeoff';p.textContent=t('Found in this life instead: {items}.').replace('{items}',trade.gained.map(x=>t(x)).join(', '));box.append(p);}
  }
  const note=document.createElement('p');note.className='fine';note.textContent=t('Two lives are two stories, not an experiment. The gap is not proof that one choice caused it.');box.append(note);lead.append(box);}}
 // A card to keep or send: where you went, what you were, one line in your own words.
 let savedLives=[];try{savedLives=recordLife(storage,state,{ikigai:reading?.score,notes:lifeNotes(state)});}catch{}
 {const echoes=sameBirthEchoes(savedLives,state);
  if(echoes.length>=2){
   const box=document.createElement('section');box.className='ending-echoes';box.setAttribute('aria-label',t('Echoes of this birth'));
   const h=document.createElement('h2');h.textContent=t('Echoes of this birth');box.append(h);
   const ol=document.createElement('ol');ol.className='echo-strip';
   for(const echo of echoes){
    const li=document.createElement('li');if(echo.current)li.className='echo-current';
    const tag=echo.current?t('This life'):t('Life #{n}').replace('{n}',echo.runNumber);
    const parts=[tag,t('Age {n}').replace('{n}',echo.age),...(echo.calling?[t(echo.calling)]:[]),...(echo.ikigai!==null?[t('Ikigai {n}').replace('{n}',echo.ikigai)]:[])];
    const line=document.createElement('span');line.textContent=parts.join(' · ');li.append(line);
    if(echo.words){const q=document.createElement('small');q.dataset.native='';q.textContent='“'+echo.words+'”';li.append(q);}
    ol.append(li);
   }
   box.append(ol);lead.append(box);
  }}
 // The way to hand this life on: the same birth, for someone else to live their own way.
 const link=birthURL(state);
 const share=document.createElement('section');share.className='ending-share';const status=document.createElement('p');status.className='fine';status.setAttribute('role','status');status.hidden=true;const send=document.createElement('button');send.type='button';send.className='primary';const copy=document.createElement('button');copy.type='button';copy.textContent=t('Copy result');copy.className='quiet';
 const manual=document.createElement('textarea');manual.readOnly=true;manual.hidden=true;manual.rows=3;manual.setAttribute('aria-label',t('Result text and birth link'));manual.style.width='100%';manual.style.font='inherit';
 send.textContent=t('Share this result');
 const sendResult=async copying=>{const action=copying?copy:send;action.disabled=true;manual.hidden=true;preview.hidden=false;status.hidden=false;status.textContent=t('Preparing share…');try{const payload=resultShare(state,{score:reading?.score,translate:t,themCode});const outcome=await (copying?copyShare:deliverShare)(payload,navigator,{onWaiting:()=>{status.textContent=t('Still waiting for sharing. You can copy the text below.');manual.value=payload.text+' '+payload.url;manual.hidden=false;preview.hidden=true;}});status.textContent=t({copied:'Copied. Paste it anywhere.',shared:'Passed to your device’s sharing system.',cancelled:'Sharing cancelled.',unavailable:'This birth cannot be shared.',manual:'Sharing was unavailable. Select and copy the text below.'}[outcome]);if(outcome==='manual'){manual.value=payload.text+' '+payload.url;manual.hidden=false;preview.hidden=true;manual.focus();manual.select();}}finally{action.disabled=false;}};send.onclick=()=>sendResult(false);copy.onclick=()=>sendResult(true);
 const preview=document.createElement('p');preview.className='fine';preview.textContent=(resultShare(state,{score:reading?.score,translate:t,themCode})?.text??'').replace(/[:：]\s*$/,'.');share.append(preview);
 const cardTools=lifeCardView(state,storage);releaseCard=cardTools.destroy;share.append(...(link?[send,copy]:[]),cardTools.root,status,manual);
 const by=birthYearOf(state);
 if(by!==null){
  const startEra=thaiEraForYear(by),endEra=thaiEraForYear(by+state.age);
  const eraLine=startEra&&endEra?(startEra.id===endEra.id
   ?t('Born {a} · {era}').replace('{a}',String(by)).replace('{era}',t(startEra.title))
   :t('Born {a}–{b} · From {from} to {to}').replace('{a}',String(by)).replace('{b}',String(by+state.age)).replace('{from}',t(startEra.title)).replace('{to}',t(endEra.title))):'';
  if(eraLine){const eraP=document.createElement('p');eraP.className='verdict-era';eraP.textContent=eraLine;share.append(eraP);}
 }
 data.append(share);
 const frame=document.createElement('div');frame.className='ending-visual';
 const chart=document.createElementNS(NS,'svg');chart.classList.add('ending-chart');chart.setAttribute('role','group');chart.setAttribute('aria-label','Health, wellbeing and cash across age');
 const detail=document.createElement('section');detail.className='ending-reading';
 const label=document.createElement('label');label.htmlFor='ending-age';label.textContent='Look at age';
 const age=document.createElement('select');age.id='ending-age';for(const row of rows){const option=document.createElement('option');option.value=row.age;option.textContent=row.age;age.append(option);}age.value=state.age;
 const values=document.createElement('dl'),event=document.createElement('p');event.className='ending-event';const analysis=document.createElement('div');analysis.className='ending-analysis';
 const {fastest,slowed}=growthWindows(rows);
 const line=(text)=>{const p=document.createElement('p');p.textContent=text;analysis.append(p);};
 if(fastest){line('Cash grew fastest at ages '+fastest.from+'–'+fastest.to+'.');line('Physical health changed by about '+Number(fastest.health.toFixed(1))+' points in that period.');if(slowed)line('Cash growth slowed at ages '+slowed.from+'–'+slowed.to+'.');}
 else line('No positive cash-growth period was recorded.');
 const note=document.createElement('p');note.className='fine';note.textContent='Five-year snapshots. These changes are not proof of cause or a fitted S-curve.';
 detail.append(label,age,values,event,analysis,note);const figure=document.createElement('figure');figure.className='ending-plot';figure.append(chart);if(fastest){const caption=document.createElement('figcaption');caption.textContent='Shaded interval: fastest cash growth.';figure.append(caption);}frame.append(figure,detail);numbers.append(frame);
 const svg=(tag,attrs={},text)=>{const el=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 const show=()=>{
  const row=rows.find(r=>r.age===Number(age.value))??rows.at(-1);values.replaceChildren();for(const[key,name]of metric){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=t(name);dd.textContent=key==='cash'?money(row[key]):Math.round(row[key])+t(' / 100');values.append(dt,dd);}
  event.textContent=rememberedMoments(state).find(m=>m.age===row.age)?.text??(row.age<=10?t('Before you choose.'):t('An ordinary five years. Small habits accumulate.'));draw(row.age);
 };
 function draw(selected){
  chart.replaceChildren();const width=Math.max(300,Math.round(chart.getBoundingClientRect().width)),left=52,right=18,plot=width-left-right,end=Math.max(10,state.age),x=n=>left+n/end*plot;chart.setAttribute('viewBox',`0 0 ${width} 354`);
  metric.forEach(([key,name,color],i)=>{
   const top=24+i*102,base=top+68,all=[0,...rows.map(r=>r[key])],min=key==='cash'?Math.min(...all):0,max=key==='cash'?Math.max(...all):100,span=max-min||1,y=v=>base-(v-min)/span*52;
   if(fastest)chart.append(svg('rect',{x:x(fastest.from),y:top+4,width:x(fastest.to)-x(fastest.from),height:64,fill:'#a32750','fill-opacity':.07}));
   chart.append(svg('text',{x:left,y:top-6,class:'ending-metric',fill:color},t(name)+(key==='cash'?' · ฿':'')));
   for(const v of [...new Set([min,max])]){chart.append(svg('text',{x:left-8,y:y(v)+4,'text-anchor':'end',class:'ending-tick'},key==='cash'?new Intl.NumberFormat(preferences.language,{notation:'compact',maximumFractionDigits:1}).format(v):v));chart.append(svg('line',{x1:left,x2:width-right,y1:y(v),y2:y(v),stroke:'#b4b9a9','stroke-width':.7}));}
   if(min<0)chart.append(svg('line',{x1:left,x2:width-right,y1:y(0),y2:y(0),stroke:'#b4b9a9','stroke-dasharray':'3 3'}));
   chart.append(svg('line',{x1:x(selected),x2:x(selected),y1:top+4,y2:base,stroke:'#52635b','stroke-dasharray':'2 4'}));
   chart.append(svg('polyline',{points:rows.map(r=>`${x(r.age)},${y(r[key])}`).join(' '),fill:'none',stroke:color,'stroke-width':2.5}));
   for(const r of rows){const g=svg('g',{role:'button',tabindex:0,'aria-label':t('Age {n}: {name} {value}').replace('{n}',r.age).replace('{name}',t(name)).replace('{value}',key==='cash'?money(r[key]):Math.round(r[key])+' / 100')});g.append(svg('circle',{cx:x(r.age),cy:y(r[key]),r:22,fill:'transparent'}),svg('circle',{cx:x(r.age),cy:y(r[key]),r:r.age===selected?4:2,fill:color}));const select=()=>{age.value=r.age;show();age.focus({preventScroll:true});};g.onclick=select;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}};chart.append(g);}
  });
  const step=end<=20?5:end<=40?10:20;for(const n of [...new Set([0,...Array.from({length:Math.floor(end/step)},(_,i)=>(i+1)*step),end])])chart.append(svg('text',{x:x(n),y:338,'text-anchor':'middle',class:'ending-tick'},n));
  chart.append(svg('text',{x:left,y:353,class:'ending-tick'},t('Age')));
 }
 age.onchange=show;show();let lastWidth=chart.getBoundingClientRect().width;resizeObserver=new ResizeObserver(()=>{const width=chart.getBoundingClientRect().width;if(width!==lastWidth){lastWidth=width;draw(Number(age.value));}});resizeObserver.observe(chart);
 // The life you did not choose: the same world, with no decisions taken.
 const comparison=baselineComparison(state);
 if(comparison.rows.length){
  const box=document.createElement('section');box.className='ending-baseline';box.setAttribute('aria-label','Your life and the life you did not choose');
  const head=document.createElement('h2');head.textContent='Against the life you did not choose';
  box.append(head);
  const note=document.createElement('p');note.className='fine';note.textContent=t('Same birth, same world, same shocks. That other life spends every station in the default shape and takes no story decision. The difference is what your choices moved.');
  box.append(note);
  const table=document.createElement('table'),headRow=document.createElement('tr');
  for(const label of ['Age','Money · yours / unchosen','Health · yours / unchosen','Wellbeing · yours / unchosen']){const th=document.createElement('th');th.scope='col';th.textContent=label;headRow.append(th);}
  const head2=document.createElement('thead');head2.append(headRow);table.append(head2);
  const body=document.createElement('tbody');
  for(const row of comparison.rows){
   const tr=document.createElement('tr'),ageCell=document.createElement('th');ageCell.scope='row';ageCell.textContent=String(row.age);
   const cash=document.createElement('td'),health=document.createElement('td'),wellbeing=document.createElement('td');
   cash.textContent=money(row.cash)+' / '+money(row.unchosenCash);
   health.textContent=Math.round(row.health)+' / '+Math.round(row.unchosenHealth);
   wellbeing.textContent=Math.round(row.wellbeing)+' / '+Math.round(row.unchosenWellbeing);
   tr.append(ageCell,cash,health,wellbeing);body.append(tr);
  }
  table.append(body);box.append(table);
  const delta=comparison.delta;
  if(delta){const sign=n=>(n>=0?'+':'')+n;const line=document.createElement('p');line.className='ending-baseline-line';line.textContent=t('By '+comparison.rows.at(-1).age+', your choices moved money by '+sign(money(delta.cash).replace('฿',''))+' ฿, health by '+sign(Math.round(delta.health))+' and wellbeing by '+sign(Math.round(delta.wellbeing))+' against that other life.');box.append(line);}
  if(comparison.endedEarly){const line=document.createElement('p');line.className='fine';line.textContent='That other life ended early, so its later stations are missing.';box.append(line);}
  numbers.append(box);
 }
 root.append(numbers);
 // The collection, re-read. What you were after, what you passed over, and the number to beat.
 {const r=scoreLife(state),box=document.createElement('section');box.className='ending-score';const add=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;box.append(n);return n;};let best=0;try{best=Number(storage?.getItem('life-best-score'))||0;if(r.total>best)storage?.setItem('life-best-score',String(r.total));}catch{}
  add('p','score-total',t('Life score {n}').replace('{n}',r.total));root.querySelectorAll('.score-total').forEach(n=>{n.dataset.rank='3';});add('p','score-of',best&&r.total<best?t('Your best is {n}. You could do this differently.').replace('{n}',best):t('Your best life so far.'));
  const goalPts=r.goals.reduce((n,g)=>n+(g.met?g.pts:0),0),titlePts=r.titles.length*3;
  const breakdown=withoutZeroClauses(t('Experiences +{cards} · Road stops +{road} · Goals +{goals} · Titles +{titles} · Balance +{balance}'),[['cards',r.cards],['road',r.road],['goals',goalPts],['titles',titlePts],['balance',r.balance.bonus]]);
  if(breakdown)add('p','score-breakdown',breakdown.replace('{cards}',r.cards).replace('{road}',r.road).replace('{goals}',goalPts).replace('{titles}',titlePts).replace('{balance}',r.balance.bonus));
  {const d=dareTally(state);if(d.taken)add('p','score-dares',t('Dares done: {k} of {n}').replace('{k}',d.kept).replace('{n}',d.taken));}
  const finalCash=state.finance?netWorth(state.finance):state.cash;
  if(finalCash>0)add('p','score-evaporate',t('Money remaining: {cash}').replace('{cash}',money(finalCash)));
  if(r.balance)add('p','score-balance',t('Decision themes: {k}/5 · Most: {max} · Least: {min}').replace('{k}',r.balance.active).replace('{max}',t(r.balance.strongest)).replace('{min}',t(r.balance.thinnest)));
  {const album=document.createElement('details'),summary=document.createElement('summary');summary.textContent=t('What you kept from this life');album.append(summary);
   const entries=buildCV(state);for(const entry of entries){const line=document.createElement('p');line.textContent=(entry.from===entry.to?t('Age')+' '+entry.from:entry.from+'–'+entry.to)+' · '+t(entry.label)+(entry.days!==undefined?' · '+t('Time: {days} d · Spent: {cash}').replace('{days}',entry.days).replace('{cash}',money(entry.cost)):'');album.append(line);}
   const visits=visitedStops(state);
   for(const stop of visits){if(!STOPS[stop.id])continue;const line=document.createElement('p');line.textContent=t('Age')+' '+stop.age+' · '+t(STOPS[stop.id].label);album.append(line);}
   if(!entries.length&&!visits.length){const line=document.createElement('p');line.textContent=t('Nothing recorded yet.');album.append(line);}
   const sets=document.createElement('p');if(r.setBonus)sets.textContent=t('Journey sets +{n}').replace('{n}',r.setBonus);album.append(sets);box.append(album);}
  const ul=document.createElement('ul');ul.className='score-goals';for(const g of r.goals){const li=document.createElement('li');li.textContent=(g.met?'✓ ':'✗ ')+t(g.label)+(g.met?' +'+g.pts:'');ul.append(li);}box.append(ul);
  if(r.missed)add('p','score-missed',t('You passed over goals you would have met: +{n}.').replace('{n}',r.missed));
  if(r.titles.length)add('p','score-titles',r.titles.map(x=>t(x)).join(' · '));
  const learned=lifeNotes(state);
  recordAlmanac(storage,state,{score:r.total,noteIds:learned.map(x=>x.id)});
  root.append(renderAlmanacDrawer(storage,{onIntake:false,className:'almanac-drawer score-almanac'}));
  recordTaste(storage,state);
  {const nextLink=document.createElement('a');nextLink.className='ending-rewind';nextLink.href='../intake/?next=1';nextLink.textContent=t('Live another life →');box.append(nextLink);}
  add('p','score-credit',t('Collecting inspired by the board games CV and Tokaido.'));data.insertBefore(box,share);
  if(learned.length){const boxL=document.createElement('details');boxL.className='full-life-record ending-learned';const sumL=document.createElement('summary');sumL.textContent=t('Field notes · {n}').replace('{n}',learned.length);boxL.append(sumL);const ulL=document.createElement('ul');for(const item of learned){const li=document.createElement('li');li.textContent=t('Age {n}').replace('{n}',item.age)+' · '+storyText(t(item.title),state.story)+': '+storyText(t(item.text),state.story);ulL.append(li);}boxL.append(ulL);numbers.before(boxL);}}
 {const said=document.createElement('details');said.className='full-life-record ending-said';const sum=document.createElement('summary');sum.textContent=t('What this life said');said.append(sum);renderReading(said,state);numbers.before(said);
  const roads=said.querySelector('.reading-roads');
  if(roads){const btn=document.createElement('button');btn.type='button';btn.className='ending-rewind';btn.textContent=t('Try another turning point →');btn.onclick=()=>{said.open=true;roads.scrollIntoView({behavior:'smooth',block:'nearest'});};said.before(btn);}}
}

// The two stacks of the recap must not leave one side of the screen empty.
// A long verdict, or a life with many road stops, can make one stack much
// taller than the other, and a column that ends in mid-air beside live text
// is a hole in the page.
// The map of the life is a wide graphic. When the two stacks cannot stand
// together, the map leaves them and takes the full width of the band under
// them, where a timeline of the life belongs anyway.
const routeHomes=new WeakMap();
export function balanceRecap(root){
 const lead=root.querySelector('.recap-column--lead'),data=root.querySelector('.recap-column--data');
 const route=root.querySelector('.ending-route');
 if(!lead||!data||!route)return;
 let home=routeHomes.get(route);
 if(!home){
  const anchor=document.createComment('route position');
  route.before(anchor);
  const group=[route];
  for(let node=route.nextElementSibling;node?.matches('.ending-rewind-controls,.ending-backs');node=node.nextElementSibling)group.push(node);
  home={anchor,group};routeHomes.set(route,home);
 }
 const {anchor,group}=home;
 const focused=group.some(node=>node.contains(document.activeElement))?document.activeElement:null;
 if(route.parentElement!==lead)anchor.after(...group);
 if(matchMedia('(min-width:960px)').matches){
  const openExtra=col=>[...col.querySelectorAll('details[open]')].reduce((sum,d)=>{
   const s=d.querySelector(':scope > summary');
   return sum+Math.max(0,d.offsetHeight-(s?s.offsetHeight:0));
  },0);
  const strain=()=>{const l=lead.offsetHeight-openExtra(lead),d=data.offsetHeight-openExtra(data);return Math.abs(l-d)/Math.max(1,Math.min(120,Math.max(l,d)*.22));};
  const before=strain();
  if(before>1){
   const band=root.querySelector(':scope > .ending-lessons,:scope > .almanac-drawer');
   for(const node of group)root.insertBefore(node,band);
   if(strain()>=before)anchor.after(...group);
  }
 }
 if(focused&&document.activeElement!==focused)focused.focus({preventScroll:true});
}

export {lifeCard} from './life-card.js';
