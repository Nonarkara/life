// A long Thai stop must not displace or steal focus from the chapter action.
import assert from 'node:assert/strict';
import {begin,configureLife,live,newLife,validate} from '../../dist/course/sim.js';
import {applyPivot,openOptions,pendingPivots} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {STOPS} from '../../dist/course/journey-stops.js';
import {translate} from '../../dist/course/i18n.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4543';
let state=begin(configureLife(newLife(11*7919),{class:'working_class',region:'samut-prakan',birthYear:1981,moves:null,sex:'male'}));
for(let step=0;step<120;step++){
 const pivot=pendingPivots(state)[0],option=pivot&&openOptions(pivot,state)[0];
 if(option){state=applyPivot(state,pivot,option.id);continue;}
 const encounter=encounterById(state.story?.pending?.id);
 if(encounter){state=resolveEncounter(state,encounter.options.find(o=>choiceAvailable(state,o)).id,.2);continue;}
 if(state.age===30)break;
 state=live(state);
}
assert.ok(validate(state));
assert.equal(state.age,30);

const browser=process.env.LIFE_ROAD_WEBKIT
 ?await webkit.launch({headless:true})
 :await chromium.launch({headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
page.setDefaultTimeout(8000);
try{
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(initial=>{
  if(localStorage.getItem('life-course-v2')===null)localStorage.setItem('life-course-v2',JSON.stringify(initial));
  localStorage.setItem('life-preferences-v1',JSON.stringify({language:'th',size:'extra',motion:true}));
 },state);
 const advance=page.locator('#commit');
 const stop=page.locator('#chapter-stop');
 const launcher=page.locator('.chapter-road-toggle');
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('life-course-v2')));
 const hit=async locator=>{
  await locator.waitFor();
  await page.waitForFunction(selector=>{
   const el=document.querySelector(selector);
   if(!el)return false;
   const r=el.getBoundingClientRect();
   return r.height>=44&&r.bottom<=innerHeight&&r.top>=0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  },await locator.evaluate(el=>el.id?'#'+el.id:'.chapter-road-toggle'),{timeout:6000});
 };
 await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:translate('Road stop','th')}).waitFor();
 await page.evaluate(()=>document.fonts.ready);
 await page.locator('.chapter-choice').first().click();
 await hit(advance);
 await hit(launcher);
 if(process.env.LIFE_ROAD_SHOTS)await page.screenshot({path:process.env.LIFE_ROAD_SHOTS+'/road-stop-closed.png'});
 assert.ok(await stop.isHidden());
 await launcher.click();
 await hit(stop);
 await stop.focus();
 assert.ok(await stop.locator('option[value="g_school"]').count());
 await stop.selectOption('g_school');
 assert.equal(await stop.evaluate(el=>el===document.activeElement),true);
 if(process.env.LIFE_ROAD_SHOTS)await page.screenshot({path:process.env.LIFE_ROAD_SHOTS+'/road-stop-chosen.png'});
 assert.equal((await read()).stops.find(stop=>stop.age===30)?.id,'g_school');

 await page.reload({waitUntil:'domcontentloaded'});
 await launcher.waitFor();
 await hit(advance);
 await launcher.click();
 assert.equal(await stop.inputValue(),'g_school');
 await launcher.click();
 await page.setViewportSize({width:844,height:390});
 await page.waitForFunction(()=>!!document.querySelector('.console-actions #commit'));
 await hit(advance);
 if(process.env.LIFE_ROAD_SHOTS)await page.screenshot({path:process.env.LIFE_ROAD_SHOTS+'/road-stop-landscape.png'});
 await page.setViewportSize({width:390,height:844});
 await hit(advance);
 await advance.click();
 for(let step=0;step<12;step++){
  if((await read()).age===35)break;
  await page.locator('#chapter-story-continue:visible,#year-event-continue:visible,#next-moment:visible').first().click();
 }
 assert.equal((await read()).age,35);
 const ending=await read();
 assert.ok(ending.stops.some(stop=>stop.age===30&&stop.id==='g_school'));
 const visit=translate('Road stop','th')+' · '+translate(STOPS.g_school.label,'th');
 const receipt=page.locator('.chapter-receipt:visible').filter({hasText:visit});
 for(let step=0;step<12;step++){
  if(await receipt.count())break;
  const action=page.locator('.decision-dialog[open] .decision-pager:visible,.decision-dialog[open] .pivot-option:visible,.decision-dialog[open] .encounter-choice:visible,#decision-continue:visible,#chapter-story-continue:visible').first();
  await action.click();
 }
 await receipt.waitFor();
 assert.deepEqual(errors,[]);
 console.log('Thai Extra road stop kept focus and survived reload and rotation; the next review recorded the visit.');
}catch(error){
 if(process.env.LIFE_ROAD_SHOTS)await page.screenshot({path:process.env.LIFE_ROAD_SHOTS+'/road-stop-failure.png'});
 console.error(await page.locator('body').innerText().then(s=>s.slice(0,1300)));
 throw error;
}finally{await browser.close();}
