// The ending, as the tree it actually writes.
//
// The dictionary tests prove the sentences can be translated; this probe reads
// the DOM the player reads: the two stacks of the recap, the numbers, the
// labels on the chart, and the machine names that must never reach the page.
//
// Two laws are enforced here.
// One: the recap is two independent stacks. A long column beside a short one
//     leaves a hole of empty screen beside the reader — the left half of the
//     recap stood empty for a full screen. The stacks must end together.
// Two: the ending is written in the reader's language, all the way down,
//     including the metric names and the aria-labels on the chart.
import assert from 'node:assert/strict';
import {openRecord} from './recap-record.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {newLife,begin,live,configureLife,validate} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {planBucket} from '../../dist/course/bucket-list.js';
import {translate} from '../../dist/course/i18n.js';
import {dealtStops,setStop} from '../../dist/course/life-collection.js';

let s=begin(configureLife(newLife(5426),{class:'middle_class',sex:'female',birthYear:1960}));
for(let i=0;i<90&&s.stage!=='recap';i++){
 for(let j=0;j<12;j++){const q=pendingPivots(s)[0];if(!q)break;s=applyPivot(s,q,openOptions(q,s)[0].id);}
 if(s.story?.pending){const e=encounterById(s.story.pending.id);s=resolveEncounter(s,e.options.find(o=>choiceAvailable(s,o)).id,.5);continue;}
 if(s.age>=15){s=planBucket(s,'library',s.age+1);s=setStop(s,dealtStops(s)[0]);}
 s=live(s);
}
assert.equal(validate(s),true);
assert.equal(s.stage,'recap');

const base=process.env.BASE||'http://127.0.0.1:4543';
const browser=await chromium.launch({headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
const METRICS=['Physical health','Wellbeing'];
const MONEY=['Household buffer','Personal net worth'];
const THAI_METRICS=['สุขภาพร่างกาย','ความเป็นอยู่ที่ดี'];
const THAI_MONEY=['เงินสำรองครอบครัว','ทรัพย์สินสุทธิส่วนตัว'];
const worldOnly=process.env.ENDING_WORLD_ONLY==='1';
// A clipped exit can still pass a center hit test when the stage hides overflow.
const narrow=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'});
await narrow.addInitScript(life=>{
 localStorage.setItem('life-course-v2',JSON.stringify(life));
 localStorage.setItem('life-preferences-v1',JSON.stringify({language:'th',size:'extra',motion:true}));
},s);
await narrow.goto(base+'/course/?lang=th',{waitUntil:'domcontentloaded'});
const exit=narrow.locator('#ending-world-close');
await exit.waitFor();
await narrow.waitForFunction(()=>document.querySelector('#recap')?.dataset.language==='th');
await narrow.evaluate(()=>document.fonts.ready);
const bounds=await exit.boundingBox();
assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=320&&bounds.y>=0&&bounds.y+bounds.height<=568&&bounds.height>=44,
 'Thai Extra record control must fit the narrow screen: '+JSON.stringify(bounds));
await exit.tap();
await narrow.locator('.replay-childhood').waitFor();
await narrow.close();
const widths=worldOnly?['en','th','zh-CN','ja','ko'].map(language=>[390,language]):
 [[1024,'en'],[1440,'en'],[390,'en'],[1024,'th']];
async function checkEndingWorld(page,width,language){
 const play=page.locator('#transport .transport-play');
 const pause=page.locator('#transport .transport-pause');
 const fast=page.locator('#transport .transport-fast');
 const open=page.getByRole('button',{name:translate('Growing world',language),exact:true});
 const close=page.getByRole('button',{name:translate('Read your life record →',language),exact:true});
 const saved=()=>page.evaluate(()=>localStorage.getItem('life-course-v2'));
 const paints=()=>page.evaluate(()=>window.endingPaints);
 const countFrames=()=>page.evaluate(()=>new Promise(resolve=>{
  let frames=0;
  function tick(){if(++frames===8)resolve(window.endingPaints);else requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
 }));

 await open.waitFor();
 assert.equal(await play.isVisible(),false,'closed recap has no Play control');
 assert.equal(await page.locator('.stage').isVisible(),false);
 const before=await saved();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await open.scrollIntoViewIfNeeded();
 await open.evaluate(button=>button.addEventListener('click',()=>{
  window.endingAnchorBefore=button.getBoundingClientRect().top;
 },{capture:true,once:true}));
 await (width===390?open.tap():open.press('Enter'));
 const anchor=await page.evaluate(()=>window.endingAnchorBefore);
 assert.ok(Number.isFinite(anchor),'capture the position at activation after browser focus and scrolling');
 await close.waitFor({timeout:6000});
 const placement=await close.evaluate(button=>{
  const rect=button.getBoundingClientRect();
  const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
  return {rect:rect.toJSON(),width:innerWidth,height:innerHeight,hit:button.contains(hit),element:hit?.id};
 });
 const {rect}=placement;
 assert.ok(rect.height>=44&&rect.top>=0&&rect.bottom<=placement.height&&rect.left>=0&&
  rect.right<=placement.width&&placement.hit,'the close action is visible and hit-testable: '+JSON.stringify(placement));
 await page.locator('.stage canvas:visible').first().waitFor();
 assert.equal(await close.evaluate(button=>button===document.activeElement),true);
 assert.equal(await fast.isVisible(),false,'a finished life cannot fast-forward');
 assert.equal(await pause.getAttribute('aria-pressed'),'true','opening leaves a readable still');
 const initial=await paints();
 await play.click();
 await page.waitForFunction(start=>window.endingPaints>=start+3,initial);
 await pause.click();
 // People still being dressed when pause is pressed are finished over the next few frames; then it must stop.
 let still=await countFrames();
 for(let i=0;i<5;i++){const next=await countFrames();if(next===still)break;still=next;}
 assert.equal(await countFrames(),still,'pausing stops world paints');
 await play.click();
 const beforeHiding=await paints();
 await page.waitForFunction(start=>window.endingPaints>=start+2,beforeHiding);
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await page.waitForFunction(()=>document.querySelector('.transport-pause')?.getAttribute('aria-pressed')==='true');
 await page.evaluate(()=>{
  delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await play.waitFor({state:'hidden'});
 assert.equal(await close.isVisible(),true,'reduced motion leaves the exit visible');
 await (width===390?close.tap():close.press('Enter'));
 await page.waitForFunction(expected=>{
  const button=document.getElementById('ending-world-open');
  return button&&Math.abs(button.getBoundingClientRect().top-expected)<3;
 },anchor);
 assert.equal(await open.evaluate(button=>button===document.activeElement),true,'return restores focus to the recap disclosure');
 assert.equal(await page.locator('.stage').isVisible(),false);
 assert.equal(await saved(),before,'animation and navigation keep the saved life intact');
 await open.press('Enter');
 await close.waitFor();
 assert.equal(await play.isVisible(),false);
 await page.keyboard.press('Escape');
 await close.waitFor({state:'hidden'});
 assert.equal(await open.evaluate(button=>button===document.activeElement),true);
}
for(const [width,language] of widths){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900},hasTouch:width===390,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({s,language,worldOnly})=>{
  localStorage.setItem('life-course-v2',JSON.stringify(s));
  localStorage.setItem('life-preferences-v1',JSON.stringify({language,size:worldOnly?'extra':'standard',motion:false}));
  window.endingPaints=0;
  const clear=WebGL2RenderingContext.prototype.clear;
  WebGL2RenderingContext.prototype.clear=function(...args){
   if(this.canvas.classList.contains('world-renderer'))window.endingPaints++;
   return clear.apply(this,args);
  };
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
   if(this.canvas.id==='world')window.endingPaints++;
   return draw.apply(this,args);
  };
 },{s,language,worldOnly});
 let releasePack;
 if(language==='th'&&!worldOnly){
  const held=new Promise(resolve=>{releasePack=resolve;});
  await page.route(/\/language\/th-[a-f0-9]+\.js$/,async route=>{await held;await route.continue();});
 }
 await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 // A finished life opens on the world it was lived in. Assert that default here,
 // then close it: everything below is about the record a player reads after
 // pressing "Read your life record →", including the held Thai pack, which types
 // into a card that is behind the world until it is closed.
 await page.waitForFunction(()=>document.body.classList.contains('show-ending-world'));
 assert.equal(await page.locator('.stage').isVisible(),true,'the ending opens on the world');
 await openRecord(page);
 if(releasePack){
  const card=page.locator('.life-card-tools');
  try{
   await card.locator('summary').click();
   await card.locator('input').fill('Keep the receipt');
  }finally{releasePack();}
  await page.waitForFunction(()=>document.querySelector('#recap')?.dataset.language==='th');
  assert.ok(await card.evaluate(el=>el.open));
  assert.equal(await card.locator('input').inputValue(),'Keep the receipt');
  assert.ok(await card.locator('input').evaluate(el=>el===document.activeElement));
  await card.locator('summary').click();
 }
 await page.waitForFunction(lang=>document.querySelector('#recap')?.dataset.language===lang,language);
 await page.evaluate(()=>document.fonts.ready);
 // The layout checks run on the record. Exercise its world after those
 // measurements so a user-driven focus move cannot skew them.
 if(worldOnly){
  await checkEndingWorld(page,width,language);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,language,endingWorld:'passed at Extra text'}));
  await page.close();
  continue;
 }

 const shape=await page.evaluate(()=>{
  const recap=document.getElementById('recap');
  const lead=recap.querySelector(':scope > .recap-column--lead');
  const data=recap.querySelector(':scope > .recap-column--data');
  const box=el=>{const b=el.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)};};
  return {
   recap:box(recap),
   lead:lead?box(lead):null,data:data?box(data):null,
   verdictInLead:!!lead?.querySelector(':scope > .ending-verdict'),
   routeInLead:!!lead?.querySelector(':scope > .ending-route'),
   routeInBand:!!recap.querySelector(':scope > .ending-route'),
   scoreInData:!!data?.querySelector(':scope > .ending-score'),
   shareInData:!!data?.querySelector(':scope > .ending-share'),
   // The collection is a wide grid of what you found: it is a band, not a ribbon in a narrow column.
   almanacInBand:!!recap.querySelector(':scope > .almanac-drawer'),
   almanacInScore:!!recap.querySelector('.ending-score .almanac-drawer'),
   // The full record — the numbers, the chart, the life you did not choose — stays full width.
   numbersInBand:!!recap.querySelector(':scope > .full-life-record.ending-numbers'),
   numbersInColumn:!!recap.querySelector('.recap-column .full-life-record'),
  };
 });
 assert.ok(shape.lead&&shape.data,`${width}: the recap is not two stacks`);
 assert.ok(shape.verdictInLead,`${width}: the verdict left the left stack`);
 assert.ok(shape.routeInLead||shape.routeInBand,`${width}: the route map left the recap`);
 assert.ok(shape.scoreInData,`${width}: the score left the right stack`);
 assert.ok(shape.shareInData,`${width}: the share left the right stack`);
 assert.ok(shape.almanacInBand&&!shape.almanacInScore,`${width}: the collection is still inside the score`);
 assert.ok(shape.numbersInBand&&!shape.numbersInColumn,`${width}: the full record is inside a column`);

 if(width>=960){
  // The law: no half-empty column. The two stacks must end together — never more
  // than a hand's width apart, and never a quarter shorter than the taller one.
  const gap=Math.abs(shape.lead.h-shape.data.h),taller=Math.max(shape.lead.h,shape.data.h);
  assert.ok(gap<=160&&gap<=taller*0.25,`${width}: the two stacks differ by ${gap}px — one side of the recap is empty`);
  assert.ok(shape.lead.y===shape.data.y,`${width}: the stacks do not start together`);
  assert.ok(shape.lead.x<shape.data.x,`${width}: the stacks are not side by side`);
 }else{
  // One column on a phone: the life is read, then the map, then the numbers.
  assert.ok(shape.data.y>=shape.lead.y+shape.lead.h-1,`${width}: the stacks overlap`);
  assert.ok(shape.routeInLead,'the map of the life comes before the score on a phone');
 }

 const ending=await page.evaluate(()=>{
  const text=el=>el?.textContent?.trim()??'';
  const walker=document.createTreeWalker(document.getElementById('recap'),NodeFilter.SHOW_TEXT);
  const names=[];let node;
  while(node=walker.nextNode()){const t=node.textContent.trim();if(t&&/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(t))names.push(t);}
  return {
   beats:[...document.querySelectorAll('.ending-verdict .arc-beats dt')].map(text),
   did:document.querySelectorAll('.ending-verdict .verdict-did li').length,
   routeLabel:document.querySelector('.ending-route canvas')?.getAttribute('aria-label')??'',
   metricNames:[...document.querySelectorAll('.ending-reading dl dt')].map(text),
   chartLabel:document.querySelector('.ending-chart')?.getAttribute('aria-label')??'',
   pointLabels:[...document.querySelectorAll('.ending-chart g[role=button]')].map(g=>g.getAttribute('aria-label')??''),
   ticks:[...document.querySelectorAll('.ending-chart text')].map(text),
   total:text(document.querySelector('.ending-score .score-total')),
   goals:[...document.querySelectorAll('.ending-score .score-goals li')].map(text),
   names,
  };
 });
 assert.deepEqual(ending.names,[],`${width}: a machine name reached the page`);
 assert.deepEqual(ending.beats,language==='th'?['ขึ้น','จุดหักเห','จบ']:['Rise','Twist','End'],`${width}: the verdict beats are wrong`);
 assert.ok(ending.did>=1,`${width}: the verdict lists none of the life`);
 assert.ok(ending.routeLabel.length>0,`${width}: the route map has no name`);
 assert.deepEqual(ending.metricNames.slice(0,2),language==='th'?THAI_METRICS:METRICS,`${width}: the metric names are wrong`);
 assert.ok((language==='th'?THAI_MONEY:MONEY).includes(ending.metricNames[2]),`${width}: the money metric is wrong — ${ending.metricNames[2]}`);
 assert.ok(ending.chartLabel.length>0,`${width}: the chart has no name`);
 assert.ok(ending.pointLabels.length>0,`${width}: the chart has no points`);
 for(const label of ending.pointLabels){
  assert.match(label,language==='th'?/^อายุ \d+: .+ \S+$/:/^Age \d+: .+ \S+$/,`${width}: a chart point is unnamed — ${label}`);
 }
 assert.ok(ending.ticks.includes(language==='th'?'อายุ':'Age'),`${width}: the chart has no age axis`);
 assert.ok(/^\D+ ?\d+$/.test(ending.total),`${width}: the score total does not carry its word — ${ending.total}`);
 for(const goal of ending.goals)assert.match(goal,/^[✓✗] /,`${width}: a goal is not marked — ${goal}`);
 await checkEndingWorld(page,width,language);
 if(width===1024){
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.querySelector('.recap-column--lead > .ending-route'));
 }
 const card=page.locator('.life-card-tools');
 await card.locator('summary').click();
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.mouse.move(Math.round(page.viewportSize().width*.65),400);
 await page.mouse.wheel(0,2400);
 await page.waitForFunction(()=>window.scrollY>100);
 const bottom=card.locator('button').first();
 await bottom.scrollIntoViewIfNeeded();
 assert.ok(await bottom.isVisible(),'expanded life card controls can be reached');
 await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'});});
 await page.waitForFunction(()=>scrollY<100);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({width,language,stacks:{lead:shape.lead.h,data:shape.data.h},total:ending.total,metrics:ending.metricNames}));
 await page.close();
}
await browser.close();
