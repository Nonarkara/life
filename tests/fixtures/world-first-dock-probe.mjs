import assert from 'node:assert/strict';
import {openRecord} from './recap-record.mjs';
import {begin,configureLife,live,newLife} from '../../dist/course/sim.js';
import {applyPivot,openOptions,pendingPivots} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {translate} from '../../dist/course/i18n.js';
import {CANONICAL_LIVES} from '../../dist/course/canonical-lives.js';

function fixture(seed,age,birth){
 const initial=newLife(seed);
 let state=begin(birth?configureLife(initial,birth):initial);
 for(let step=0;step<120&&state.stage==='review';step++){
  const pivot=pendingPivots(state)[0];
  if(pivot){
   const option=openOptions(pivot,state)[0];
   if(option){state=applyPivot(state,pivot,option.id);continue;}
  }
  const encounter=encounterById(state.story.pending?.id);
  if(encounter){
   const option=encounter.options.find(o=>choiceAvailable(state,o));
   state=resolveEncounter(state,option.id,.2);
   continue;
  }
  if(state.age===age)return state;
  state=live(state);
 }
 assert.equal(state.stage,'recap');
 return state;
}

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome',headless:true});
const base=process.env.BASE||'http://127.0.0.1:48581';
const review=fixture(11*7919,15,{class:'working_class',region:'samut-prakan',birthYear:1981,moves:null});
assert.equal(review.age,15);
async function open(state,width,height,size='normal'){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<600,reducedMotion:'reduce'});
 const errors=[];
 let releasePack;
 if(width===390&&size==='normal'&&state.stage==='review'){
  const ready=new Promise(resolve=>{releasePack=resolve;});
  await page.route(/\/language\/th-[a-f0-9]+\.js$/,async route=>{await ready;await route.continue();});
 }
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({state,size})=>{
  localStorage.setItem('life-course-v2',JSON.stringify(state));
  localStorage.setItem('life-preferences-v1',JSON.stringify({language:'th',size,motion:false}));
 },{state,size});
 await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 await openRecord(page);
 return {page,errors,releasePack};
}
try{
 await Promise.all([
  ...[[390,844,'normal'],[390,844,'extra'],[1024,768,'normal'],[1440,900,'normal']].map(async([width,height,size])=>{
   const {page,errors,releasePack}=await open(review,width,height,size);
   try{
    const choices=page.locator('.chapter-choice');
    const advance=page.locator('#commit');
    const adjust=page.locator('.chapter-switch');
    await choices.first().waitFor();
    if(releasePack){
     assert.match(await page.locator('.chapter-cost').textContent(),/^Pick one\./);
     releasePack();
    }
    await page.waitForFunction(()=>document.querySelector('.chapter-cost')?.textContent.includes('เลือกหนึ่งอย่าง'));
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await choices.count(),3);
    assert.ok(await advance.isDisabled());
    const metrics=await page.evaluate(()=>{
     const world=document.querySelector('.stage canvas:not([hidden])').getBoundingClientRect();
     const advance=document.querySelector('#commit').getBoundingClientRect();
     const panel=document.querySelector('#console-plan').getBoundingClientRect();
     const adjust=document.querySelector('.chapter-switch').getBoundingClientRect();
     const choices=[...document.querySelectorAll('.chapter-choice')].map(e=>e.getBoundingClientRect().height);
     const metrics=[...document.querySelectorAll('.chapter-choice small')].map(el=>el.getBoundingClientRect().left);
     return {world:world.height,advanceBottom:advance.bottom,panelBottom:panel.bottom,adjustCenter:(adjust.top+adjust.bottom)/2,advanceCenter:(advance.top+advance.bottom)/2,choices,metrics};
    });
    assert.ok(metrics.advanceBottom<=Math.min(metrics.panelBottom,height)+1,JSON.stringify(metrics));
    const geometry=JSON.stringify({width,height,size,...metrics});
    assert.ok(Math.abs(metrics.advanceCenter-metrics.adjustCenter)<=(width===390?64:2),geometry);
    assert.ok(metrics.world>height*(width===390?(size==='extra'?.45:.43):.52),JSON.stringify(metrics));
    assert.ok(metrics.choices.every(h=>h>=44),JSON.stringify(metrics));
    if(width===1440)/* Thai counts in B.E. */assert.match(await page.locator('.year-head').textContent(),/^2539 /);
    if(process.env.LIFE_DOCK_SHOTS)await page.screenshot({path:`${process.env.LIFE_DOCK_SHOTS}/dated-review-${width}-${size}.png`});
    if(width>=1000){
     // Answers are as tall as their words, and the panel ends where its words end: spare room is the world's.
     assert.ok(metrics.choices.every(h=>h<=(size==='extra'?110:84)),'stretched answers '+geometry);
     const spare=await page.evaluate(()=>{const plan=document.querySelector('#console-plan'),box=plan.getBoundingClientRect();
      const bottoms=[...plan.querySelectorAll('*')].filter(el=>!el.children.length&&el.getClientRects().length&&el.textContent.trim()).map(el=>el.getBoundingClientRect().bottom);
      return box.bottom-Math.max(...bottoms);});
     assert.ok(spare<=40,'blank paper under the plan '+spare+' '+geometry);
    }
    if(width===390){
     assert.ok(Math.max(...metrics.metrics)-Math.min(...metrics.metrics)<2,JSON.stringify(metrics));
     assert.ok(metrics.choices.reduce((sum,h)=>sum+h,0)<=180,geometry);
    }
    await choices.first().click();
    assert.equal(await choices.first().getAttribute('aria-pressed'),'true');
    assert.ok(await advance.isEnabled());
    if(width===390){
     const panel=page.locator('#console-plan');
     const advanceBox=await advance.boundingBox(),panelBox=await panel.boundingBox();
     assert.ok(advanceBox.y+advanceBox.height<=panelBox.y+panelBox.height+1);
     if(process.env.LIFE_DOCK_SHOTS)await page.screenshot({path:`${process.env.LIFE_DOCK_SHOTS}/selected-390-${size}.png`});
    }
    await adjust.focus();
    await page.keyboard.press('Space');
    assert.equal(await adjust.getAttribute('aria-expanded'),'true');
    assert.ok(await adjust.evaluate(el=>document.activeElement===el));
    await page.keyboard.press('Space');
    assert.equal(await adjust.getAttribute('aria-expanded'),'false');
    assert.ok(await advance.isEnabled());
    if(width===390){
     const year=page.locator('.top-world');
     assert.ok(await year.isHidden());
     await page.locator('.top-more').click();
     assert.ok(await year.isVisible());
     await page.locator('.top-more').click();
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
  }),
  (async()=>{
   const {page,errors}=await open(fixture(3*7919,99),1024,768);
   try{
    const route=page.locator('.ending-route');
    await page.waitForFunction(()=>document.querySelector('#recap[data-language="th"] .ending-route canvas'));
    await page.evaluate(()=>document.fonts.ready);
    const {routeBox,verdictBox,routeInLead,routeInBand,scoreInData,lead,data}=await page.locator('#recap').evaluate(root=>{
     const route=root.querySelector('.ending-route'),verdict=root.querySelector('.ending-verdict');
     return {
      routeBox:route.getBoundingClientRect().toJSON(),verdictBox:verdict.getBoundingClientRect().toJSON(),
      routeInLead:route.parentElement.matches('.recap-column--lead'),routeInBand:route.parentElement===root,
      scoreInData:!!root.querySelector('.recap-column--data > .ending-score'),
      lead:root.querySelector('.recap-column--lead').offsetHeight,data:root.querySelector('.recap-column--data').offsetHeight
     };
    });
    assert.ok(routeBox.width>=420,`the route was only ${routeBox.width}px wide`);
    assert.ok(routeInLead||routeInBand,'the map of the life left the recap');
    if(routeInLead)assert.ok(Math.abs(routeBox.y-(verdictBox.y+verdictBox.height))<40);
    else assert.ok(routeBox.width>=900,`the map in the band was only ${routeBox.width}px wide`);
    assert.ok(scoreInData);
    const stackGap=Math.abs(lead-data),stackTaller=Math.max(lead,data);
    assert.ok(stackGap<=160&&stackGap<=stackTaller*0.25,`the two stacks of the recap differ by ${stackGap}px`);
    assert.match(await route.locator('canvas').getAttribute('aria-label'),/75/);
    assert.ok(await page.locator('#commit').isHidden());
    assert.equal(await page.locator('.ending-score a.ending-rewind').getAttribute('href'),'../intake/?next=1');
    if(process.env.LIFE_DOCK_SHOTS)await page.screenshot({path:`${process.env.LIFE_DOCK_SHOTS}/recap-1024.png`});
    const albumSummary=page.locator('.ending-score summary').and(page.getByText(translate('What you kept from this life','th'),{exact:true}));
    await albumSummary.click();
    assert.ok(await albumSummary.evaluate(el=>el.parentElement.open));
    const card=page.locator('.life-card-tools');
    await card.locator('summary').click();
    const downloadCard=card.getByRole('button',{name:translate('Download card','th'),exact:true});
    await downloadCard.waitFor();
    await page.waitForFunction(()=>[...document.querySelectorAll('.card-pair img')].filter(img=>img.naturalWidth===1080&&img.naturalHeight===1512).length===2);
    const faces=[];
    const pair=new Promise(resolve=>page.on('download',file=>{faces.push(file);if(faces.length===2)resolve();}));
    await downloadCard.click();
    let timer;
    try{await Promise.race([pair,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Two PNG downloads expected')),8000);})]);}
    finally{clearTimeout(timer);}
    assert.deepEqual(faces.map(file=>file.suggestedFilename()).sort(),['life2-card-back.png','life2-card-front.png']);
    assert.deepEqual(await Promise.all(faces.map(file=>file.failure())),[null,null]);
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
  })(),
  (async()=>{
   const intake=await browser.newPage({viewport:{width:390,height:844}});
   try{
    await intake.goto(base+'/intake/?lang=th',{waitUntil:'domcontentloaded'});
    const almanac=intake.locator('#almanac-shelf details');
    await almanac.locator('summary').click();
    const lives=almanac.locator('.almanac-canonical a');
    assert.equal(await lives.count(),2);
    await lives.first().click();
    await intake.locator('#birth-card[open]').waitFor();
    assert.equal(new URL(intake.url()).searchParams.get('lang'),'th');
    const biography=translate(CANONICAL_LIVES.find(life=>life.birthYear===1981).summary,'th');
    await intake.waitForFunction(expected=>document.documentElement.lang==='th'&&
     document.querySelector('#birth-canonical')?.textContent.includes(expected),biography);
   }finally{await intake.close();}
  })()
 ]);
}finally{
 await browser.close();
}
