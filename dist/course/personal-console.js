import {TRAITS,personality} from './personality.js';
import {purpose} from './purpose.js';
import {FOCUSES} from './motivations.js';
import {t} from './i18n.js';
import {bondPeople} from './life-drama.js';
export function initPersonalConsole({getState,isMoving=()=>false}){
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 document.body.classList.add('personal-console');
 const last=document.getElementById('last-event'),latest=el('details',undefined,'latest-event');latest.append(el('summary','Latest event'));last.before(latest);latest.append(last);
 latest.addEventListener('toggle',()=>{
  if(latest.open&&!latest.hidden)latest.scrollIntoView({block:'nearest',behavior:'instant'});
 });
 const board=el('section',undefined,'personal-board');board.setAttribute('aria-label','Personal dashboard');
 const panels={};
 for(const [id,title]of [['ocean','OCEAN'],['goals','Five-year goals']]){
  const section=el('section',undefined,'personal-instrument');section.id='instrument-'+id;section.setAttribute('aria-label',title);panels[id]=section;
 }
 board.append(...Object.values(panels));const main=document.querySelector('main');
 function heading(panel,title,caption){const h=el('div',undefined,'instrument-heading');h.append(el('h2',title));if(caption)h.append(el('small',caption));panel.append(h);}
 heading(panels.ocean,'OCEAN','Personality · game indices');const traits=el('div',undefined,'ocean-rows');panels.ocean.append(traits,el('p','Thin mark: your starting record.','instrument-key'));
 const bonds=el('div',undefined,'bond-strip');bonds.setAttribute('aria-label','People who matter');panels.ocean.append(bonds);
 const purposeDetails=el('details',undefined,'purpose-notes');purposeDetails.append(el('summary','About Ikigai in this game'),el('p','Recorded follow-through toward a chosen priority. This game proxy is not a psychological test or a measure of your real purpose. Chapters without an eligible opportunity are not graded.'));
 heading(panels.goals,'Five-year goals');const period=el('strong',undefined,'goal-period'),fields=el('div',undefined,'goal-fields'),goalNotes=el('details',undefined,'goal-notes');goalNotes.append(el('summary','Goal notes'));panels.goals.append(period,fields,goalNotes,purposeDetails);
 // The board is a console of its own: what this player is made of.
 const youPane=document.getElementById('console-you'),youButton=document.querySelector('[aria-controls=console-you]');
 if(youPane)youPane.append(board);else main.append(board);
 function render(){
  const s=getState(),moving=isMoving(),review=s.stage==='review'&&!moving&&!s.story?.pending;document.body.classList.toggle('is-review',review);latest.hidden=last.hidden||!last.textContent.trim();board.hidden=s.stage==='birth'||s.stage==='recap';
  if(youButton)youButton.hidden=board.hidden;
  const p=personality(s);traits.replaceChildren();
  TRAITS.forEach(([key,label],i)=>{const row=el('div',undefined,'ocean-row'),line=el('div',undefined,'ocean-row-line'),name=el('span'),letter=el('b','OCEAN'[i]);name.append(letter,document.createTextNode(label));const track=el('div',undefined,'ocean-track');track.setAttribute('role','img');track.setAttribute('aria-label',`${label}: ${p.current[key]} / 100; starting ${p.initial[key]}.`);const fill=el('span'),start=el('i');fill.style.width=p.current[key]+'%';start.style.left=p.initial[key]+'%';track.append(fill,start);line.append(name,el('output',String(p.current[key])));row.append(line,track);traits.append(row);});
  bonds.replaceChildren();
  const people=bondPeople(s);
  if(people.length){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 220 28');svg.setAttribute('class','bond-draw');svg.setAttribute('aria-hidden','true');
   people.forEach((person,i)=>{
    const x=8+i*72,note=person.note;
    const stroke=document.createElementNS('http://www.w3.org/2000/svg','path');
    const d=note==='apart'||note==='gone'?'M'+x+' 16 h18 m10 0 h18':note==='hard'?'M'+x+' 18 l14 -8 l14 10 l14 -6':'M'+x+' 16 h56';
    stroke.setAttribute('d',d);stroke.setAttribute('fill','none');stroke.setAttribute('stroke','currentColor');stroke.setAttribute('stroke-width',note==='close'||note==='kind'||note==='together'?'2':'1.2');
    if(note==='known'||note==='growing')stroke.setAttribute('stroke-dasharray','3 3');
    const tick=document.createElementNS('http://www.w3.org/2000/svg','path');
    tick.setAttribute('d',note==='gone'?'M'+(x+24)+' 10 l8 12 m0 -12 l-8 12':'M'+(x+28)+' 8 v16');
    tick.setAttribute('stroke','currentColor');tick.setAttribute('fill','none');
    svg.append(stroke,tick);
   });
   bonds.append(svg);
  }
  for(const person of people){const row=el('p',undefined,'bond-person');row.textContent=t(person.role)+' · '+person.name+' · '+t(person.note);bonds.append(row);}
  bonds.hidden=!bonds.children.length;
  const meaning=purpose(s);
  let facts=purposeDetails.querySelector('.purpose-facts');if(!facts){facts=el('div',undefined,'purpose-facts');purposeDetails.append(facts);}facts.replaceChildren();
  for(const r of meaning.records.slice(-3)){const line=el('p',`${r.from}–${r.to} · ${t(FOCUSES[r.focus])} · ${t(r.met?'Recorded':'No matching action recorded')}`);facts.append(line);}
  const feedback=document.getElementById('focus-feedback');if(feedback&&!feedback.hidden)purposeDetails.append(feedback);
  period.textContent=s.stage==='review'?t('Ages '+s.age+'–'+Math.min(80,s.age+5)):t('Current chapter');
  const profile=document.getElementById('profile'),source=profile?.querySelector('.focus-source'),hint=source?.previousElementSibling;
  const goalFields=['profile-aim','profile-focus'].map(id=>document.getElementById(id)?.closest('.profile-field')).filter(Boolean);
  if(goalFields.length){fields.replaceChildren(...goalFields);goalNotes.replaceChildren(el('summary','Goal notes'));if(hint?.tagName==='P')goalNotes.append(hint);if(source)goalNotes.append(source);}
  for(const input of fields.querySelectorAll('select'))input.disabled=!review;
  if(!fields.children.length)fields.append(el('p',t('Goals open at your next review.'),'instrument-key'));
  const title=document.getElementById('title');if(review)title.textContent=document.getElementById('tab-priorities')?.getAttribute('aria-pressed')==='true'?t('Practice'):t('Life choices');
  const focus=document.getElementById('focus-feedback');if(focus?.parentElement===document.querySelector('#editor')?.parentElement)focus.hidden=true;
  document.getElementById('stage-count').hidden=review;
 }
 return {render};
}
