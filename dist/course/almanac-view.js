// The almanac: two sourced lives born in 1981, and what this player has found.
// Closed <details> by default so first-screen MSH chrome cost stays zero.
import {almanacSummary} from './almanac.js';
import {ROUTE_DATA} from './route-data.js';
import {STOPS} from './journey-stops.js';
import {CANONICAL_LIVES} from './canonical-lives.js';
import {preferences,t} from './i18n.js';

export function renderAlmanacDrawer(storage,{onIntake=false,className='almanac-drawer'}={}){
 const alm=almanacSummary(storage);
 const unlockedRoutes=new Set(alm.routes);
 const unlockedStops=new Set(alm.stops);
 const details=document.createElement('details');
 details.className=className;
 const summary=document.createElement('summary');
 summary.textContent=alm.lives>0
  ?t('Almanac: {r}/{tr} callings · {s}/{ts} road stops · {n} field notes')
    .replace('{r}',alm.routes.length).replace('{tr}',alm.totalRoutes)
    .replace('{s}',alm.stops.length).replace('{ts}',alm.totalStops)
    .replace('{n}',alm.notes.length)
  :t('Almanac & two lives from the record');
 details.append(summary);

 const wrap=document.createElement('div');
 wrap.className='almanac-body';

 // The lives come first: they are the only thing here to do.
 const hCanon=document.createElement('h3');
 hCanon.textContent=t('Two lives from the record, born in 1981');
 const olCanon=document.createElement('ul');
 olCanon.className='almanac-canonical';
 // The other fourteen were born in other years. Their links and saves still open; they are not offered here.
 for(const c of CANONICAL_LIVES.filter(c=>c.birthYear===1981)){
  const li=document.createElement('li');
  const a=document.createElement('a');
  const query=new URLSearchParams({player:String(c.slot),lang:preferences.language});
  a.href=(onIntake?'?':'../intake/?')+query;
  a.textContent=t(c.title);
  li.append(a);
  olCanon.append(li);
 }
 wrap.append(hCanon,olCanon);

 // Then what this player has found. The count says how much is left; no row stands for a blank.
 const found=(heading,labels)=>{
  const h=document.createElement('h3');h.textContent=heading;wrap.append(h);
  if(!labels.length)return;
  const ul=document.createElement('ul');ul.className='almanac-grid';
  for(const label of labels){const li=document.createElement('li');li.textContent=t(label);ul.append(li);}
  wrap.append(ul);
 };
 found(t('Callings discovered ({a}/{b})').replace('{a}',alm.routes.length).replace('{b}',alm.totalRoutes),
  ROUTE_DATA.filter(r=>unlockedRoutes.has(r.route)&&r.scenes?.[0]?.title).map(r=>r.scenes[0].title));
 found(t('Road stops visited ({a}/{b})').replace('{a}',alm.stops.length).replace('{b}',alm.totalStops),
  Object.entries(STOPS).filter(([id])=>unlockedStops.has(id)).map(([,stop])=>stop.label));
 details.append(wrap);
 return details;
}
