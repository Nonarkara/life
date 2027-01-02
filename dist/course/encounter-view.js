import {regionIdFor,region,homeRegion} from './regions.js';
import {assetsOf} from './life-persona.js';
import {choiceAvailable} from './finance.js';
import {actionSymbol,choiceSymbol,encounterCategory,questionCategoryBadge} from './choice-symbols.js';
import {t} from './i18n.js';
import {inWorldOrder} from './option-order.js';
import {SOURCE_MEANING,sourceLabel} from './era-scenarios.js';
import {dramaLine} from './life-drama.js';
export function encounterTerms(choice,formatMoney=n=>'\u0e3f'+n.toLocaleString('en')){
 const terms=[],amount=Math.abs(choice.cash??0),alreadyNamed=amount>0&&choice.label.includes('\u0e3f'+amount.toLocaleString('en'));
 if(!alreadyNamed&&!choice.aftermath&&choice.cash<0)terms.push('Cost: '+formatMoney(amount));
 if(!alreadyNamed&&choice.cash>0)terms.push('Income: '+formatMoney(amount));
 // A scenario option names its cost on a person, which money does not say.
 if(choice.namedCost)terms.push(choice.namedCost);
 if(choice.uncertain)terms.push('Sales uncertain');return terms;
}
// The real encounter buttons are shared with the no-save study route. Layout
// evidence should exercise the same cost, disabled state and action as the game.
// A choice names the people in this life, never a placeholder.
export const fillPeople=(text,state)=>{const people=state?.story?.people??{};return text.replaceAll('{friend}',people.friend??'your friend').replaceAll('{partner}',people.partner??'your partner');};
function ordinaryStakes(scene){
 const opts=scene?.options??[];
 if(opts.length<2)return '';
 const well=opts.map(o=>o.wellbeing??0),health=opts.map(o=>o.health??0),cash=opts.map(o=>o.cash??0);
 if(Math.max(...well)-Math.min(...well)>=5)return 'One answer lifts the week. Another costs mood.';
 if(Math.max(...health)-Math.min(...health)>=5)return 'One answer protects the body. Another spends it.';
 if(Math.max(...cash)-Math.min(...cash)>=20000)return 'One answer keeps the money. Another spends it.';
 return 'The answers do not cost the same. One of them will still be true next year.';
}
export function renderEncounterChoices(root,state,scene,{onChoose,extra=()=>[],formatMoney=n=>'฿'+n.toLocaleString('en')}={}){
 root.replaceChildren();
 const badge=document.createElement('div');badge.className='question-badges';badge.append(questionCategoryBadge(encounterCategory(scene)));if(state.finance&&scene.options.some(o=>(o.cash??0)<0&&!o.aftermath)){const wallet=document.createElement('span');wallet.className='decision-wallet';wallet.textContent=t('Cash + reserve: {value}').replace('{value}',formatMoney(state.finance.available+state.finance.reserve));badge.append(wallet);}
 root.append(badge);
 const stakeText=scene.stakes||ordinaryStakes(scene);
 if(stakeText){const stake=document.createElement('p');stake.className='decision-stakes';stake.textContent=t(stakeText);root.append(stake);}
 // Symbols help only as a set: every option has its own, or none has one.
 const marks=scene.options.map(actionSymbol),drawn=marks.every(Boolean)&&new Set(marks).size===marks.length;root.classList.toggle('no-symbols',!drawn);
 for(const choice of inWorldOrder(scene.options,state.seed,scene.id+state.age)){
  const button=document.createElement('button');button.type='button';button.className='encounter-choice';button.dataset.encounterOption=choice.id;button.disabled=!choiceAvailable(state,choice);if(button.disabled)button.title=t('Not enough cash and reserve for this choice.');
  const label=document.createElement('span');label.textContent=dramaLine(state,fillPeople(t(choice.label),state));if(drawn)button.append(choiceSymbol(button.disabled?'unavailable':actionSymbol(choice)));button.append(label);
  const terms=encounterTerms(choice,formatMoney);
  if(choice.moveTo)terms.unshift(t(region(choice.moveTo==='home'?homeRegion(state.birth,state.age):choice.moveTo).place));
  if(choice.luck){
   terms.push(t('About {n}%').replace('{n}',Math.round(choice.luck.chance*100)));
   const win=(choice.cash??0)+(choice.luck.success?.cash??0),lose=(choice.cash??0)+(choice.luck.failure?.cash??0);
   terms.push(t('Win {win} · lose {lose}').replace('{win}',formatMoney(win)).replace('{lose}',formatMoney(Math.abs(lose))));
  }
  if(terms.length){const cost=document.createElement('small');for(const term of terms){const part=document.createElement('span');part.textContent=term;cost.append(part);}button.append(cost);}
  button.append(...extra(choice));button.onclick=()=>onChoose?.(choice);root.append(button);
 }
 if(scene.options.some(o=>!choiceAvailable(state,o))&&assetsOf(state).length){const b=document.createElement('button');b.type='button';b.className='encounter-sell';b.textContent=t('Sell something to pay for this');b.onclick=()=>{document.querySelector('.decision-set-aside')?.click();document.querySelector('.console-nav button[data-key="you"]')?.click();window.dispatchEvent(new Event('life-open-you'));};root.append(b);}
 if(scene.sourceKey){
  // A scenario written from a book: the disclosure says where it came from and
  // what the source key means, so a reader is never left thinking it is a record.
  const details=document.createElement('details');details.className='decision-source';
  const summary=document.createElement('summary');summary.textContent=t('Where this came from');
  const text=document.createElement('p');text.textContent=scene.lesson;
  const key=document.createElement('p');key.className='source-key';
  key.textContent=t('Source: {note} — {key} · {meaning}').replace('{note}',t(sourceLabel(scene.sourceNote))).replace('{key}',scene.sourceKey).replace('{meaning}',t(SOURCE_MEANING[scene.sourceKey]??''));
  details.append(summary,text,key);root.append(details);
 }else if(scene.source&&scene.lesson){const details=document.createElement('details');details.className='decision-source';const summary=document.createElement('summary');summary.textContent=t('Why this situation?');const text=document.createElement('p');text.textContent=scene.lesson;const link=document.createElement('a');link.href=scene.source;link.textContent=scene.sourceTitle??t('Research source');link.target='_blank';link.rel='noopener noreferrer';details.append(summary,text,link);root.append(details);}
}
