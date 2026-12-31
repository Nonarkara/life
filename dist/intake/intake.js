import {birthProvince} from '../course/birth-opening.js';
import {buildsRung} from '../course/diorama-plan.js';
import {isSchoolPreview,isSchoolPreviewLife,schoolPreviewBirth,schoolPreviewParam} from '../course/school-preview.js';
import {keepDisplacedLife,readTurningPoints,turningPointURL,turningPointScene} from '../course/turning-points.js';
import {AXES,balanced,transfer,validate,CLASS_TIERS,CLASS_KEYS} from '../course/sim.js';
import {CLASS_WEIGHTS} from '../course/backgrounds.js';
import {HISTORICAL_COHORTS} from '../course/thai-history.js';
import {initSettings,languages,preferences,t,yearText} from '../course/i18n.js';
import {REGIONS,BAND_REGIONS,CLASS_REGIONS,COUNTRIES,household,region,regionIdFor} from '../course/regions.js';
import {readSave,saveSession} from '../course/save.js';
import {RUNGS,birthRung} from '../course/housing-ladder.js';
import {encodeBirth,decodeBirth,dailyLife,dayOf,birthURL,dailyDateFor} from '../course/birthcode.js';
import {drawBirth} from '../course/birth-draw.js';
import {readLives} from '../course/lives.js';
import {archivedAlbumView} from '../course/album-view.js';
import {rememberedLife,emptyNotebook,locator} from '../course/life-notebook.js';
import {almanacSummary} from '../course/almanac.js';
import {renderAlmanacDrawer} from '../course/almanac-view.js';
import {playSfx} from '../course/sfx.js';
import {familyRecord} from '../course/family-record.js';
import {drawAdaptiveBirth,playerSlotBirth} from '../course/taste-engine.js';
import {deliverShare,copyShare} from '../course/share-result.js';
let points=balanced(),selected='physique',shareRevision=0;const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
function node(tag,attrs,text){const el=document.createElementNS(NS,tag);for(const[key,value]of Object.entries(attrs))el.setAttribute(key,value);if(text!==undefined)el.textContent=text;return el;}
function draw(){const root=$('intake-radar');root.replaceChildren();const point=(i,value)=>{const a=-Math.PI/2+i*Math.PI*2/5;return[180+Math.cos(a)*64*value/10,135+Math.sin(a)*64*value/10]};const polygon=value=>AXES.map((a,i)=>point(i,typeof value==='number'?value:value[a.key]).join(',')).join(' ');for(const ring of [2,5,10])root.append(node('polygon',{points:polygon(ring),fill:'none',stroke:'#b4b9a9','stroke-width':1}));root.append(node('polygon',{points:polygon(points),fill:'#f59e0b','fill-opacity':.2,stroke:'#a35d00','stroke-width':2}));AXES.forEach((axis,i)=>{const edge=point(i,10),label=point(i,16);root.append(node('line',{x1:180,y1:135,x2:edge[0],y2:edge[1],stroke:'#b4b9a9'}));const group=node('g',{tabindex:0,role:'button','aria-pressed':String(selected===axis.key),'aria-label':t(axis.label)+' '+points[axis.key]+'/10'});group.append(node('rect',{x:label[0]-42,y:label[1]-32,width:84,height:64,fill:'transparent'}));group.append(node('text',{x:label[0],y:label[1],'text-anchor':'middle'},t(axis.key==='iq'?'IQ':axis.key==='eq'?'EQ':axis.label)));group.append(node('text',{x:label[0],y:label[1]+19,'text-anchor':'middle'},String(points[axis.key])));const choose=()=>{selected=axis.key;draw();root.querySelector(`[aria-pressed="true"]`)?.focus();};group.onclick=choose;group.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}};root.append(group);});$('selected-points').textContent=points[selected]+' / 10';$('selected-axis').textContent=AXES.find(a=>a.key===selected).label;$('point-minus').disabled=points[selected]===0;$('point-plus').disabled=points[selected]===10;}
// The birth lottery: show the draw and its odds before the life begins.
const HOUSEHOLD_ODDS={parents:.7,grandmother:.14,grandfather:.08,mothers:.04,fathers:.04};
export function birthOdds(life,options){
 let p=1;const i=life.intake,cls=i.class;
 if(!cls){const band=BAND_REGIONS[i.upbringing];if(!['female','male','intersex'].includes(options.sex))p*=1/3;if(!BAND_REGIONS[options.upbringing])p*=1/3;if(!Object.hasOwn(COUNTRIES,options.country))p*=i.country==='th'?.75/band.length:.25/4;else if(options.country==='th')p*=1/band.length;return Math.max(1,Math.round(1/(p*(HOUSEHOLD_ODDS[life.birth.household]??1))));}
 if(!['female','male','intersex'].includes(options.sex))p*=1/3;
 if(!CLASS_KEYS.includes(options.class))p*=CLASS_WEIGHTS[cls];
 if(!options.region)p*=1/CLASS_REGIONS[cls].length;
 if(!options.raised)p*=HOUSEHOLD_ODDS[life.birth.household]??1;
 return Math.max(1,Math.round(1/p));
}
let drawn=null,lastOptions={},varied=false,previous=null,featured=false;
let store=null;try{store=localStorage;}catch{}
const writer=saveSession(store,validate);
function savedLife(){
 return readSave(store,validate).life;
}
const showBirthOdds=()=>!featured&&!varied;
const birthActions=$('birth-begin').parentElement;
const birthCanonical=document.createElement('p');birthCanonical.id='birth-canonical';birthCanonical.className='fine';birthCanonical.hidden=true;
const birthLead=document.createElement('p'),birthMap=document.createElement('div');birthLead.id='birth-lead';birthMap.id='birth-map';
$('birth-title').after(birthLead);$('birth-card').append(birthMap);
function card(life){
 const b=life.birth,sex={female:'Female',male:'Male',intersex:'Intersex variation'}[life.intake.sex],cls=CLASS_TIERS[life.intake.class],cohort=HISTORICAL_COHORTS[life.intake.birthYear];
 const fam=familyRecord(life);
 const begin=$('birth-begin');
 begin.textContent=t(featured?'Begin at age nine →':'Begin this life →');
 if(featured)$('birth-title').after(begin);
 // A phone cannot hold the whole record, so the way in stands under the place and year, always in sight.
 else if(matchMedia('(max-width:720px)').matches)birthLead.after(begin);
 else birthActions.prepend(begin);
 $('birth-again').hidden=featured;
 $('birth-title').textContent=featured?t('Featured life · Born in 1975'):life.playerSlot?t('Player #{n} of 100').replace('{n}',life.playerSlot):t('You are born');
 const facts=[...(life.canonical?[['Canonical life',life.canonical.title]]:[]),...(buildsRung(region(regionIdFor(b)).style,life.intake.birthYear??1975,birthRung(life))?[['Home',t(RUNGS[birthRung(life)].label)]]:[]),...(fam?[]:[['Household',t(b.home)]]),...(fam?[['Family',fam.guardians.replace(' / ','\n')],['Siblings in childhood',fam.siblingsText]]:[['Raised by',t(household(b).text)]]),['Body profile',t(sex)],...(cohort&&life.intake.birthYear!==1981?[['Historical era',t(cohort.label)]]:[]),[cls?'Birth class':'Upbringing',t(cls?.label??({constrained:'Limited household resources',middle:'Middle household resources',comfortable:'Comfortable household resources'}[life.intake.upbringing]))]];
 // Where and when come first and largest; the map shows the place. The rest is the record.
 const born=life.intake.birthYear,bornLabel=born===1981?'2524 · 1981':born?(preferences.language==='th'?'พ.ศ. '+yearText(born):String(born)):null;
 birthLead.replaceChildren(...[t(b.place),bornLabel].filter(Boolean).map(v=>{const span=document.createElement('span');span.textContent=v;return span;}));
 birthMap.replaceChildren(...(birthProvince(life)?[locator(life,{whole:true})]:[]));
 $('birth-facts').replaceChildren(...facts.flatMap(([k,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=t(k);dd.textContent=v;return [dt,dd];}));
 if(cls?.note){const note=document.createElement('dd');note.className='fine';note.textContent=t(cls.note);$('birth-facts').append(note);}
 if(life.canonical?.summary){birthCanonical.hidden=false;birthCanonical.textContent=t(life.canonical.summary);if(life.canonical.sourceHref){const src=document.createElement('a');src.href=life.canonical.sourceHref;src.target='_blank';src.rel='noopener noreferrer';src.textContent=' ('+t(life.canonical.sourceLabel)+')';birthCanonical.append(src);}$('birth-shared').after(birthCanonical);}else{birthCanonical.hidden=true;birthCanonical.replaceChildren();}
 $('birth-odds').hidden=!showBirthOdds();
 $('birth-odds').textContent=t('In this game, about 1 in {n} lives begin like this.').replace('{n}',birthOdds(life,lastOptions).toLocaleString('en'));
 $('birth-card').scrollTop=0;
 shareRevision++;$('birth-shared').textContent='';$('birth-shared').hidden=true;birthManual.hidden=true;$('birth-share').disabled=false;birthCopy.disabled=false;
}
function enter(options,fresh=false){try{featured=false;lastOptions=options;varied=fresh;previous=fresh?savedLife():null;drawn=fresh?drawAdaptiveBirth(store,()=>drawBirth(options,{previous,varied})):drawBirth(options,{previous,varied});card(drawn);$('birth-card').showModal();$('birth-card').scrollTop=0;$('birth-begin').focus({preventScroll:true});}catch{$('intake-error').textContent=t('Try again');}}
function courseURL(){
 const url=new URL('../course/',location.href);
 if(featured)url.search=schoolPreviewParam;
 const language=new URLSearchParams(location.search).get('lang');
 if(Object.hasOwn(languages,language))url.searchParams.set('lang',preferences.language);
 return url.href;
}
$('birth-begin').onclick=()=>{
 playSfx('choose');
 const result=writer.write(drawn,life=>keepDisplacedLife(store,life));
 if(result==='saved'){location.href=courseURL();return;}
 $('birth-card').close();
 $('intake-error').textContent=t(result==='changed'?'This life changed in another tab. Reload to continue from the saved version.':
  result==='archive'?'The earlier life could not be archived. It is still the active save.':
  result==='unreadable'?'Your earlier life could not be opened. Its original save is still in this browser.':
  'This browser could not save the session. Allow local storage, then try again.');
};
$('birth-edit').onclick=()=>{$('birth-card').close();$('starting-conditions').open=true;$('body-profile').focus();};
$('birth-again').onclick=()=>{playSfx('card');try{drawn=varied?drawAdaptiveBirth(store,()=>drawBirth(lastOptions,{previous,varied})):drawBirth(lastOptions,{previous,varied});card(drawn);}catch{$('birth-shared').hidden=false;$('birth-shared').textContent=t('Try again');}};
// The link carries the whole birth (seed and conditions): whoever opens it is born into the same
// family and place with the same luck, and chooses for themselves.
export const birthLink=life=>isSchoolPreviewLife(life)
 ?new URL('/?'+schoolPreviewParam,location.href).href:birthURL(life);
const birthCopy=document.createElement('button');birthCopy.type='button';birthCopy.className='quiet';birthCopy.textContent=t('Copy birth link');$('birth-share').after(birthCopy);
const birthManual=document.createElement('textarea');birthManual.readOnly=true;birthManual.hidden=true;birthManual.rows=3;birthManual.setAttribute('aria-label',t('Birth text and link'));$('birth-shared').after(birthManual);
const shareBirth=async copyOnly=>{
 const action=copyOnly?birthCopy:$('birth-share'),revision=shareRevision,life=drawn;
 const payload={title:'2524',url:birthLink(life),text:copyOnly?'':!showBirthOdds()?t('Same birth, your choices:'):t('In 2524, I was born in {place}, into {home}. About 1 in {n} game births begin like this.').replace('{place}',t(life.birth.place)).replace('{home}',t(life.birth.home)).replace('{n}',birthOdds(life,lastOptions).toLocaleString('en'))+' '+t('Same birth, your choices:')};
 if(!payload.url)return;action.disabled=true;birthManual.hidden=true;const status=$('birth-shared');status.hidden=false;status.textContent=t('Preparing share…');
 const showManual=()=>{if(revision!==shareRevision)return;birthManual.value=(payload.text+' '+payload.url).trim();birthManual.hidden=false;};
 try{const outcome=await(copyOnly?copyShare:deliverShare)(payload,navigator,{onWaiting:()=>{if(revision===shareRevision){status.textContent=t('Still waiting for sharing. You can copy the text below.');showManual();}}});
  if(revision!==shareRevision)return;status.textContent=t({copied:'Copied. Paste it anywhere.',shared:'Passed to your device’s sharing system.',cancelled:'Sharing cancelled.',manual:'Sharing was unavailable. Select and copy the text below.',unavailable:'This birth cannot be shared.'}[outcome]);if(outcome==='manual'){showManual();birthManual.focus();birthManual.select();}
 }finally{if(revision===shareRevision)action.disabled=false;}
};
$('birth-share').onclick=()=>shareBirth(false);birthCopy.onclick=()=>shareBirth(true);
function submitted(){const home=$('birth-class').value,raised=$('raised-by').value;enter({sex:$('body-profile').value,class:home==='street'?'low_class':home,...(home==='street'?{street:true}:{}),...(raised!=='random'?{raised}:{}),attributes:points});}
// The town at birth: every house open, and the label on a house is the way in.
const RUNG_CLASS=['street','low_class','working_class','middle_class','bureaucratic_class','high_class'],PIN_LABEL=['Pavement','Squat','Room','Shophouse','Yard','Villa'];
const pickDialog=$('town-pick'),pinBox=$('pick-pins');let picker=null,pins=[];
function closePick(){picker?.hide();if(pickDialog.open)pickDialog.close();}
function drawPins(){pinBox.classList.add('pick-list');pinBox.replaceChildren(...RUNG_CLASS.map((value,rung)=>({value,rung})).reverse().map(({value,rung})=>{const b=document.createElement('button');b.type='button';b.className='pin';b.dataset.rung=rung;b.textContent=t(PIN_LABEL[rung]);b.setAttribute('aria-label',t(RUNGS[rung].label));b.onclick=()=>{$('birth-class').value=value;classNote();closePick();submitted();};return b;}));pins=[...pinBox.children];}
// No positions means no 3D on this device: the labels stay as a plain list and still work.
function placePins(where){if(!where){pinBox.classList.add('pick-list');pins.forEach(b=>{b.style.left=b.style.top='';});return;}pinBox.classList.remove('pick-list');const stage=pinBox.getBoundingClientRect(),placed=[];for(const {rung,x,y} of [...where].sort((a,b)=>b.y-a.y)){const b=pins.find(p=>Number(p.dataset.rung)===rung),W=b.offsetWidth,H=b.offsetHeight,left=Math.max(W/2+4,Math.min(stage.width-W/2-4,x));let top=y;for(const o of placed)if(Math.abs(o.left-left)<(o.W+W)/2+4&&top>o.top-o.H-4&&top<o.top+H+4)top=o.top-o.H-4;placed.push({left,top,W,H});b.style.left=left+'px';b.style.top=Math.max(H+4,top)+'px';}}
$('pick-close').onclick=closePick;pickDialog.addEventListener('cancel',()=>picker?.hide());
$('see-town').onclick=async()=>{drawPins();pickDialog.showModal();try{if(!picker){const {townPicker}=await import(new URL('town-pick.js',import.meta.url).href);picker=townPicker($('pick-world'),placePins);}if(!pickDialog.open)return;picker.show(1981);}catch(error){console.warn('The 3D town could not open; showing the list.',error);placePins(null);}};
$('random-life').onclick=()=>{playSfx('card');enter({},true);};$('intake-form').onsubmit=e=>{e.preventDefault();submitted();};$('point-minus').onclick=()=>{points=transfer(points,selected,-1);draw();};$('point-plus').onclick=()=>{points=transfer(points,selected,1);draw();};
try{const saved=savedLife();if(saved&&saved.stage!=='recap'){const continuation=$('continue-life');continuation.hidden=false;continuation.textContent=t('Continue: age {n} · {place}').replace('{n}',saved.age).replace('{place}',t(saved.birth.place));document.querySelector('.entry-intro').prepend(continuation);}}catch{}
function classNote(){const v=$('birth-class').value==='street'?'low_class':$('birth-class').value,cls=CLASS_TIERS[v];$('class-note').textContent=cls?t(cls.note):t('The condition you are born into sets family resources and pressures, not your intelligence or destiny.');$('class-regions').textContent=(CLASS_REGIONS[v]??[]).map(id=>REGIONS[id]?.place).join(' · ')||t('Any Thai region.');}
$('birth-class').addEventListener('change',classNote);
// The lives already lived, each with a way to live the same birth again.
function archive(){
 const turns=readTurningPoints(store),shelf=$('turning-points');
 shelf.hidden=!turns.length;
 $('turning-list').replaceChildren(...turns.map(entry=>{
  const li=document.createElement('li'),title=document.createElement('b'),meta=document.createElement('span'),link=document.createElement('a');
  const ended=entry.state.stage==='recap';
  const resumes=turningPointScene(entry)?.startsWith('resume-');
  title.textContent=t(ended?'The life you made.':entry.title);
  meta.textContent=[t('Age {n}').replace('{n}',entry.state.age),t(entry.state.birth.place),...(!resumes?[t(entry.answer)]:[])].join(' · ');
  const url=new URL(turningPointURL(entry.id),location.href);
  if(new URLSearchParams(location.search).has('lang'))url.searchParams.set('lang',preferences.language);
  link.href=url.href;
  link.textContent=t(ended?'Open the ending':resumes?'Resume':'Choose again');
  li.append(title,meta,link);
  return li;
 }));
 const lives=readLives(store),earlier=lives.slice(1),box=$('lives'),list=$('lives-list'),recent=$('recent-life');
 const fullOpen=!!recent.querySelector('.life-album[open]'),noteOpen=!!recent.querySelector('.remembered-note[open]');
 recent.hidden=false;recent.replaceChildren(lives.length?rememberedLife(lives[0],turns):emptyNotebook());
 if(fullOpen)recent.querySelector('.life-album')?.setAttribute('open','');if(noteOpen)recent.querySelector('.remembered-note')?.setAttribute('open','');
 const almShelf=$('almanac-shelf');
 if(almShelf){const wasOpen=!!almShelf.querySelector('details[open]');const dr=renderAlmanacDrawer(store,{onIntake:true,className:'lives almanac-drawer'});if(wasOpen)dr.open=true;almShelf.replaceChildren(dr);}
 $('intake-form').classList.toggle('has-history',lives.length>0);
 box.hidden=!earlier.length;if(!lives.length)return;
 const summary=$('lives-summary'),title=document.createElement('span');title.textContent=t('Earlier lives');summary.replaceChildren(title,document.createTextNode(' · '+earlier.length));
 const alm=almanacSummary(store);
 $('collection-summary').textContent=t('Almanac: {r}/{tr} callings · {s}/{ts} road stops · {n} field notes').replace('{r}',alm.routes.length).replace('{tr}',alm.totalRoutes).replace('{s}',alm.stops.length).replace('{ts}',alm.totalStops).replace('{n}',alm.notes.length);
 const openAlbums=new Set([...list.querySelectorAll('.life-album[open]')].map(el=>el.dataset.lifeId));
 list.replaceChildren(...earlier.map(e=>{
  const li=document.createElement('li'),place=document.createElement('b'),meta=document.createElement('span'),again=document.createElement('a');
  place.textContent=t(e.place);meta.textContent=t('Age {n}').replace('{n}',e.age)+(e.words?' · “'+e.words+'”':'');
  const replayBirth=decodeBirth(e.code);again.href=replayBirth?birthURL({...replayBirth,...(e.dailyDay?{dailyDay:e.dailyDay}:{})}):'?birth='+encodeURIComponent(e.code);again.textContent=t('Live this birth again');const album=archivedAlbumView(e.album);album.dataset.lifeId=e.id;album.open=openAlbums.has(e.id);li.append(place,meta,again,album);return li;}));
}
// A link someone sent, or today's shared birth, opens straight onto its card.
function invited(){
 const params=new URLSearchParams(location.search);
 if(isSchoolPreview(params)&&!params.has('birth')&&!params.has('player')){
  const saved=savedLife();
  if(saved&&saved.stage!=='recap'){
   if(isSchoolPreviewLife(saved)){featured=true;location.replace(courseURL());}
   return;
  }
  featured=true;drawn=schoolPreviewBirth();card(drawn);
  $('birth-card').showModal();$('birth-card').scrollTop=0;$('birth-begin').focus({preventScroll:true});
  return;
 }
 const slot=params.get('player');
 if(!params.has('birth')&&/^(?:[1-9]|[1-9][0-9]|100)$/.test(slot??'')){lastOptions={};varied=true;drawn=playerSlotBirth(Number(slot));card(drawn);$('birth-again').hidden=true;$('birth-card').showModal();$('birth-card').scrollTop=0;$('birth-begin').focus({preventScroll:true});return;}
 const asked=params.get('birth');if(!asked){if(params.get('next')==='1')enter({},true);return;}
 const daily=asked==='daily',day=dayOf(),life=daily?{...dailyLife(day),dailyDay:day}:decodeBirth(asked);
 if(life&&!daily){const claimed=new URLSearchParams(location.search).get('day');if(claimed&&dailyDateFor({...life,dailyDay:claimed}))life.dailyDay=claimed;}
 if(!life){$('intake-error').textContent=t('That birth link could not be read. Start a new life below.');return;}
 try{const them=new URLSearchParams(location.search).get('them');if(them&&/^[0-9a-z.:,-]{1,1500}$/.test(them))localStorage.setItem('life-them',JSON.stringify({code:encodeBirth(life),them}));}catch{}
 lastOptions={};drawn=life;card(life);
 $('birth-title').textContent=t(daily?'Today’s life':'A life was sent to you');
 $('birth-again').hidden=true;$('birth-card').showModal();$('birth-card').scrollTop=0;$('birth-begin').focus({preventScroll:true});
}
// The guide is also a way out of a shared intake link. Carry its explicit
// language back to the guide, including when a visitor changes it in Settings.
const guideLanguage=new URLSearchParams(location.search).get('lang');
if(Object.hasOwn(languages,guideLanguage)){
 const links=document.querySelectorAll('header .brand, header .menu a');
 const localizeGuideLinks=()=>{
  for(const link of links){
   const url=new URL(link.href);
   url.searchParams.set('lang',preferences.language);
   link.href=url.href;
  }
 };
 localizeGuideLinks();
 window.addEventListener('life-preferences',localizeGuideLinks);
}
window.addEventListener('life-language-ready',()=>{
 draw();classNote();archive();
 if(drawn&&$('birth-card').open)card(drawn);
});
window.addEventListener('life-preferences',()=>{draw();classNote();archive();});initSettings();draw();classNote();archive();
invited();
