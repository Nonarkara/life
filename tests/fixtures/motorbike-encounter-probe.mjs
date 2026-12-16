import assert from 'node:assert/strict';
import {mkdir,readdir,readFile} from 'node:fs/promises';
import {chapterOpening} from '../../dist/course/motorbike-preview.js';
import {resolveEncounter} from '../../dist/course/encounters.js';
import {newLife,rand,validate} from '../../dist/course/sim.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4219';
const route=base+'/course/?chapter=motorbike';
const key='life-course-v2';
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
const evidence=process.env.LIFE_MOTORBIKE_EVIDENCE;
if(evidence)await mkdir(evidence,{recursive:true});
try {
 for(const [width,height,initial] of [[390,844,'sell'],[1440,900,'wait']]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width===390,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(key=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,'unrelated life save');
  },key);
  await page.goto(route,{waitUntil:'domcontentloaded'});
  const snapshot=()=>page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)),key);
  const button=id=>page.locator('.decision-dialog[open] [data-encounter-option="'+id+'"]');
  const painted=page.locator('.decision-dialog[open] .motorbike-scene canvas');
  await painted.waitFor();
  const opening=await snapshot();
  assert.equal(opening.story.pending.id,'r_no_buffer_2');
  assert.equal(opening.age,25);
  assert.ok(validate(opening));
  assert.ok(opening.finance.available+opening.finance.reserve<30000,'the clinic consumes most of the preview buffer');
  const picture=()=>painted.evaluate(canvas=>canvas.toDataURL());
  const still=await picture();
  const work=page.locator('.decision-dialog [data-street-stop=bike]');
  if(width===390)await work.tap();
  else {
   await work.focus();
   await page.keyboard.press('ArrowRight');
  }
  await page.waitForFunction(before=>document.querySelector('.decision-dialog[open] .motorbike-scene canvas')?.toDataURL()!==before,still);
  assert.equal((await snapshot()).story.pending.id,opening.story.pending.id,'walking must leave the decision pending');
  if(evidence)await page.screenshot({path:evidence+'/choice-'+width+'.png'});
  await page.reload({waitUntil:'domcontentloaded'});
  await button(initial).waitFor();
  for(const choice of [initial,initial==='wait'?'sell':'wait']){
   const before=await snapshot();
   const expected=resolveEncounter(before,choice,rand(before.seed,before.age,'encounter-result'));
   const expectedRecord=expected.story.seen.at(-1);
   await button(choice).click();
   const decided=await snapshot();
   assert.deepEqual(decided.story.seen.at(-1),expectedRecord);
   assert.equal(decided.health,expected.health);
   assert.equal(decided.wellbeing,expected.wellbeing);
   assert.equal(decided.cash,expected.cash);
   assert.equal(decided.story.seen.filter(event=>event.id===expectedRecord.id).length,1);
   for(let step=0;step<48;step++){
    const dialog=page.locator('.decision-dialog[open]');
    if(await dialog.count()){
     const next=dialog.locator('#decision-continue:visible,#chapter-story-continue:visible,#year-event-continue:visible');
     if(await next.count()){await next.first().click();continue;}
     await dialog.locator('.pivot-option:visible:enabled,.encounter-choice:visible:enabled').first().click();
     continue;
    }
    if((await snapshot()).age===30)break;
    const next=page.locator('#next-moment:visible');
    if(await next.count()){await next.click();continue;}
    await page.locator('.chapter-choice').first().click();
    await page.locator('#commit').click();
   }
   assert.equal((await snapshot()).age,30);
   await page.reload({waitUntil:'domcontentloaded'});
   const memory=page.locator('.motorbike-memory');
   const summary=memory.locator('summary');
   await summary.waitFor();
   const box=await summary.boundingBox();
   assert.ok(box.y>=0&&box.y+box.height<=height+1,'the next review shows the memory before any scrolling');
   if(evidence)await page.screenshot({path:evidence+'/review-'+choice+'-'+width+'.png'});
   await summary.click();
   const destination=memory.locator('[data-street-stop='+ (choice==='sell'?'work':'bike')+']');
   await destination.click();
   const memoryCanvas=memory.locator('canvas');
   assert.ok((await memory.locator('p').innerText()).includes(expectedRecord.outcome));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   if(evidence){
    await page.waitForTimeout(500);
    await memory.screenshot({path:evidence+'/memory-'+choice+'-'+width+'.png'});
   }
   const same=await snapshot();
   assert.deepEqual(same.story.seen.find(e=>e.id===expectedRecord.id),expectedRecord);
   if(choice===initial){
    await page.locator('.chapter-switch').click();
    await page.locator('.chapter-rewind').click();
    await button(initial==='wait'?'sell':'wait').waitFor();
    assert.equal((await snapshot()).age,25);
   }
   await memoryCanvas.waitFor({state:choice===initial?'detached':'visible'});
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),'unrelated life save');
  assert.deepEqual(errors,[]);
  console.log(width+'px: walked, saw both outcomes, reloaded and rewound the real encounter');
  await context.close();
 }

 // Exercise animation separately from advancing and replaying four lives.
 const motionPage=await browser.newPage({reducedMotion:'no-preference',serviceWorkers:'block'});
 await motionPage.goto(route,{waitUntil:'domcontentloaded'});
 const street=motionPage.locator('.decision-dialog[open] .motorbike-scene');
 await street.waitFor();
 const sample=()=>street.evaluate(scene=>{
  const canvas=scene.querySelector('canvas');
  const before=canvas.toDataURL();
  scene.querySelector('[data-street-stop=bike]').click();
  return {immediate:canvas.toDataURL()!==before,before};
 });
 const animated=await sample();
 assert.equal(animated.immediate,false,'normal motion starts on the next frame');
 await motionPage.waitForFunction(before=>document.querySelector('.motorbike-status')?.textContent&&
  document.querySelector('.motorbike-scene canvas').toDataURL()!==before,animated.before);
 await motionPage.evaluate(()=>localStorage.setItem('life-preferences-v1',JSON.stringify({language:'en',motion:true})));
 await motionPage.reload({waitUntil:'domcontentloaded'});
 await street.waitFor();
 assert.equal((await sample()).immediate,true,'in-game Reduce motion moves without animation');
 await motionPage.close();

 const courseFiles=await readdir('out/course');
 let sceneFile;
 for(const name of courseFiles.filter(name=>name.startsWith('chunk-'))){
  if((await readFile('out/course/'+name,'utf8')).includes('motorbike-controls')){sceneFile=name;break;}
 }
 assert.ok(sceneFile,'the street remains a separate, on-demand module');
 const kit=await (await fetch(base+'/offline-kit.json')).json();
 assert.ok(kit.urls.some(url=>url.includes('/course/'+sceneFile)),'offline downloads include the street');
 const context=await browser.newContext({viewport:{width:320,height:760},reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage();
 let streetRequests=0;
 await page.route(url=>url.pathname.endsWith('/'+sceneFile),route=>{
  streetRequests++;
  return route.abort();
 });
 await page.addInitScript(({key,state})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(state));},{key,state:newLife(23)});
 await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 await page.locator('.rpg-dock').waitFor({state:'attached'});
 const ordinary=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 assert.equal(ordinary.seed,23);
 assert.equal(streetRequests,0,'an unrelated ordinary life does not fetch street art');
 await page.evaluate(({key,state})=>localStorage.setItem(key,JSON.stringify(state)),{key,state:chapterOpening()});
 await page.reload({waitUntil:'domcontentloaded'});
 const sell=page.locator('.decision-dialog[open] [data-encounter-option=sell]');
 await sell.waitFor();
 assert.ok(streetRequests>0,'an eligible ordinary life requests the street');
 assert.equal(await page.locator('.motorbike-scene').count(),0,'the standard dialog remains when the art fails');
 await sell.click();
 const result=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 assert.equal(result.story.seen.at(-1).choice,'sell','the normal save and resolver work without the art');
 await context.close();
} finally {await browser.close();}
