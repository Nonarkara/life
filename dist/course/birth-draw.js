// The fresh-birth draw is separate from shared, daily and exact-birth replays.
import {newLife,configureLife,validate,rand} from './sim.js';
import {birthFits} from './housing-ladder.js';
import {CLASS_REGIONS} from './regions.js';

import {routeOf} from './life-routes.js';
import {BIRTH_YEAR,COHORT_YEARS} from './thai-history.js';

export function drawBirth(options={}, {previous=null, varied=false, random=Math.random}={}){
 const previousRoute=varied&&previous?routeOf(previous):null;
 for(let attempt=0;attempt<4000;attempt++){
  const seed=Math.floor(random()*2147483646)+1;
  // Every life starts in 2524. Only a link or an episode that names another year keeps it.
  const birthYear=COHORT_YEARS.includes(Number(options.birthYear))?Number(options.birthYear):BIRTH_YEAR;
  // A fresh birth may land in any birthplace its class has, not only the ones older codes know.
  let life=configureLife(newLife(seed),{...options,birthYear});
  const places=CLASS_REGIONS[life.intake?.class];
  if(!options.region&&places)life=configureLife(newLife(seed),{...options,birthYear,region:places[Math.floor(rand(seed,0,'fresh-place')*places.length)]});
  if(!birthFits(life,options))continue;
  if(varied&&previous&&(seed===previous.seed||life.birth.home===previous.birth.home||life.birth.class===previous.birth.class))continue;
  if(previousRoute&&routeOf(life)===previousRoute)continue;
  // A fresh draw prefers unfamiliar scenes. Replaying it keeps that original preference and its snapshot of familiar scenes; shared and daily births do not use it.
  if(validate(life))return {...life,novelty:true};
 }
 throw new Error('No birth matched the draw');
}
