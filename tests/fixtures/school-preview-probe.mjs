// Follow the featured birth from landing through two real phone playthroughs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {CHILD_CHOICES} from '../../dist/course/childhood-choices.js';
import {encodeBirth} from '../../dist/course/birthcode.js';
import {pendingPivots,openOptions} from '../../dist/course/pivots.js';
import {translate} from '../../dist/course/i18n.js';
import {validate} from '../../dist/course/sim.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4219';
const language=process.env.SCHOOL_PREVIEW_LANGUAGE||'en';
const width=Number(process.env.SCHOOL_PREVIEW_WIDTH||390);
const height=Number(process.env.SCHOOL_PREVIEW_HEIGHT||844);
const t=message=>translate(message,language);
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome',headless:true});
const child=CHILD_CHOICES.find(q=>q.age===9&&q.options.some(o=>o.id==='school_ask_teacher'));
const filePrefix=process.env.SCHOOL_PREVIEW_SHOTS;
try{
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<=1024,reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];
 const rendererWarnings=[];
 await page.addInitScript(()=>window.addEventListener('life-first-frame',()=>{window.firstWorldFrame=true;},{once:true}));
 page.on('console',message=>{
  if(/3D (?:interrupted|unavailable)|Shader Error|Geometry.*NaN/i.test(message.text()))rendererWarnings.push(message.text());
 });
 async function expect3D(label){
  await page.waitForFunction(()=>window.firstWorldFrame);
  assert.deepEqual(rendererWarnings,[],label);
  await page.locator('canvas.world-renderer:visible').waitFor().catch(error=>{
   assert.deepEqual(rendererWarnings,[],label);
   throw error;
  });
  assert.deepEqual(rendererWarnings,[],label);
  assert.ok(await page.locator('canvas#world').isHidden(),label);
  const png=await page.locator('canvas.world-renderer').screenshot();
  const toneCount=await page.evaluate(async data=>{
   const image=new Image();
   image.src='data:image/png;base64,'+data;
   await image.decode();
   const sample=document.createElement('canvas');
   sample.width=48;
   sample.height=48;
   const ctx=sample.getContext('2d');
   ctx.drawImage(image,0,0,48,48);
   const pixels=ctx.getImageData(0,0,48,48).data;
   const tones=new Set();
   for(let i=0;i<pixels.length;i+=4){
    tones.add([pixels[i]>>4,pixels[i+1]>>4,pixels[i+2]>>4].join(','));
   }
   return tones.size;
  },png.toString('base64'));
  assert.ok(toneCount>=12,label+' rendered world tones: '+toneCount);
 }
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(/127\.0\.0\.1|localhost/.test(base)?20000:40000);
 if(process.env.SCHOOL_PREVIEW_SIZE){
  await page.addInitScript(size=>{
   localStorage.setItem('life-preferences-v1',JSON.stringify({language:'en',size,motion:false,stage:'hybrid',palette:'auto',v:3}));
  },process.env.SCHOOL_PREVIEW_SIZE);
 }
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('life-course-v2')));
 const seen=page.locator('.decision-dialog[open]');
 const review=page.locator('.school-review');
 const next=page.locator('#year-event-continue:visible,#decision-continue:visible,#next-moment:visible').first();
 const shot=async label=>{if(filePrefix)await page.screenshot({path:filePrefix+'-'+label+'.png'});};
 await page.goto(base+'/?lang='+language,{waitUntil:'domcontentloaded'});
 const ordinary=page.locator('#overview .actions .begin');
 await page.waitForFunction(()=>document.querySelector('#overview .actions .begin')?.href.includes('next=1'));
 await ordinary.click();
 await page.locator('#birth-card[open] #birth-begin').waitFor();
 assert.equal(await read(),null);
 await page.goto(base+'/?featured=school&lang='+language,{waitUntil:'domcontentloaded'});
 const play=page.locator('#overview .actions .begin');
 await page.waitForFunction(()=>document.querySelector('#overview .actions .begin')?.href.includes('featured=school'));
 await play.click();
 const birth=page.locator('#birth-card[open]');
 await birth.waitFor();
 await birth.getByRole('heading',{name:t('Featured life · Born in 1975'),exact:true}).waitFor();
 assert.equal(await read(),null,'opening the birth card does not write a save');
 await shot('birth');
 await birth.locator('#birth-begin').click();
 await page.waitForURL(url=>url.pathname==='/course/'&&url.searchParams.get('lang')===language,{waitUntil:'domcontentloaded'});

 async function openChoices(){
  const pager=seen.locator('.decision-pager:visible');
  if(await pager.count()&&(await pager.innerText()).includes('→'))await pager.click();
 }
 async function answer(id){
  await seen.locator('#child-title').waitFor();
  await openChoices();
  const option=child.options.find(o=>o.id===id);
  const choice=seen.locator('.pivot-option').filter({hasText:t(option.label)});
  if(width<=1024)await choice.tap();
  else await choice.click();
  await seen.locator('#child-continue').click();
 }

 async function reachReview(watchFinal=false){
  const snapshots=[];
  let watching=false;
  for(let step=0;step<65;step++){
   const state=await read();
   if(process.env.VERBOSE)console.log(step,state.age,state.stage,await seen.count(),await next.count(),pendingPivots(state).map(p=>p.id));
   if(await review.isVisible()&&!(await seen.count()))return {state,snapshots};
   const nextId=await next.evaluateAll(els=>els[0]?.id??null);
   if(nextId){
    if(watching&&nextId==='next-moment'){
     await page.locator('#year-event-continue:visible,.decision-dialog[open],.school-review:visible').first().waitFor();
    }else await page.locator('#'+nextId+':visible').click().catch(()=>{});
    continue;
   }
   if(await seen.count()){
    await openChoices();
    const pivot=await seen.locator('#pivot-title').count()?pendingPivots(state)[0]:null;
    if(pivot){
     const options=openOptions(pivot,state);
     const answer=options.find(o=>['merit','apprentice','out','stay'].includes(o.id))??options[0];
     snapshots.push(pivot.id);
     await seen.locator('.pivot-option:visible').filter({hasText:t(answer.label)}).first().click();
    }else await seen.locator('.encounter-choice:visible:enabled').first().click();
    continue;
   }
   const choices=page.locator('.chapter-choice:visible');
   if(!(await choices.count())){
    await page.locator('.decision-dialog[open],.school-review:visible,.chapter-choice:visible,#commit:visible:enabled,#next-moment:visible').first().waitFor();
    if(await seen.count()||await next.count()||await review.isVisible())continue;
    await page.locator('#commit:visible:enabled').click();
    continue;
   }
   const id={10:'friends',15:'band',20:'career'}[state.age];
   assert.ok(id,'waiting for a reachable age-25 review at '+state.age);
   const pathway=page.locator('#chapter-pathway:visible');
   if(state.age===15&&await pathway.count())await pathway.selectOption('vocational');
   await choices.filter({has:page.locator('strong')}).and(page.locator('[data-chapter-plan="'+id+'"]')).click();
   if(watchFinal&&state.age===20){
    await page.locator('.chapter-watch:visible').getByText(t('Watch these years'),{exact:true}).click();
    watching=true;
   }else await page.locator('#commit:visible').click();
  }
  assert.fail('the age-25 review was not reached');
 }

 await seen.getByRole('heading',{name:t(child.title),exact:true}).waitFor();
 await expect3D('opening classroom');
 if(width===390&&height===844){
  await page.setViewportSize({width:844,height:390});
  const landscape=await page.evaluate(()=>{
   const world=document.querySelector('.world-renderer').getBoundingClientRect();
   const choice=document.querySelector('.decision-dialog[open]').getBoundingClientRect();
   return {sceneHeight:world.height,sceneRight:world.right,choiceLeft:choice.left,
    choiceBottom:choice.bottom,viewportHeight:innerHeight};
  });
  assert.ok(landscape.sceneHeight>=150,JSON.stringify(landscape));
  assert.ok(landscape.sceneRight<=landscape.choiceLeft+1,JSON.stringify(landscape));
  assert.ok(landscape.choiceBottom<=landscape.viewportHeight+1,JSON.stringify(landscape));
  await page.setViewportSize({width,height});
 }
 assert.equal(await seen.locator('.child-replay-memory').count(),0);
 assert.equal(await review.count(),0,'the first childhood does not reveal the adult result');
 await openChoices();
 const teacher=child.options.find(o=>o.id==='school_ask_teacher');
 const teacherAction=seen.locator('.pivot-option').filter({hasText:t(teacher.label)});
 assert.equal(await teacherAction.locator('.pivot-cost').innerText(),t('A scholarship could help. Your family still has to work out what it can afford.'));
 assert.equal(await seen.locator('.pivot-option .pivot-cost').count(),1);
 if(width<=1024)assert.ok(await seen.locator('.pivot-option').evaluateAll(options=>
  options.every(option=>option.getBoundingClientRect().height>=44)),
 'the childhood choices have 44px touch targets');
 assert.ok(!await read().then(state=>state.childhood.choices.length),'the hint is shown before committing');
 await shot('child');
 await answer('school_say');
 await expect3D('after first childhood choice');
 const first=await reachReview();
 const firstCode=encodeBirth(first.state);
 assert.ok(validate(first.state));
 assert.ok(!first.snapshots.includes('college-cost'));
 assert.match(await review.innerText(),new RegExp(t('At twenty, this life had no college-funding choice.').slice(0,-1)));
 async function expectScene(action){
  const expected=t(action);
  await page.waitForFunction(caption=>document.querySelector('#scene-caption')?.textContent===caption,expected);
  assert.equal(await page.locator('.transport-pause').getAttribute('aria-pressed'),'true');
  const caption=page.locator('#scene-caption:visible');
  await caption.waitFor();
  assert.ok(await caption.evaluate(element=>{
   const rect=element.getBoundingClientRect();
   return rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight&&
    element.scrollWidth<=element.clientWidth+1&&getComputedStyle(element).backgroundColor!=='rgba(0, 0, 0, 0)';
  }),'the activity caption fits and has a readable background');
  await expect3D(expected);
  return page.locator('canvas.world-renderer').screenshot();
 }
 const workFrame=await expectScene('Learning a trade');
 await shot('first');
 await review.locator('.school-replay').click();
 await seen.locator('.child-replay-memory').waitFor();
 await answer('school_ask_teacher');
 const replay=await reachReview(true);
 assert.ok(validate(replay.state));
 assert.equal(encodeBirth(replay.state),firstCode);
 assert.ok(replay.snapshots.includes('college-cost'));
 assert.equal(replay.state.history.at(-1).pathway,'college');
 assert.notEqual(first.state.history.at(-1).pathway,'college');
 assert.ok((await review.innerText()).includes(t('Say your cousin should go')));
 assert.ok((await review.innerText()).includes(t('Ask a teacher what other ways there are')));
 const funding=replay.state.history.at(-1).pivots.find(p=>p.pivot==='college-cost');
 assert.equal(funding.choice,'merit');
 assert.equal(funding.effects.cash,-2000);
 const record=await review.innerText();
 assert.ok(record.includes(t(funding.note)));
 assert.ok(record.includes(t('Household buffer change: {cash}.').replace('{cash}','−฿2,000')));
 const collegeFrame=await expectScene('At college');
 assert.ok(!collegeFrame.equals(workFrame),'the school and trade worlds paint different frames');
 await shot('replay');
 await page.reload({waitUntil:'domcontentloaded'});
 await review.waitFor();
 await expectScene('At college');
 assert.equal(await review.innerText(),record);
 const awaitSavedChoice=choice=>page.waitForFunction(choice=>
  JSON.parse(localStorage.getItem('life-course-v2'))?.childhood?.choices[0]?.choice===choice,choice);
 await review.getByRole('button',{name:t('Open the first run')}).click();
 await awaitSavedChoice('school_say');
 await review.waitFor();
 assert.equal((await read()).childhood.choices[0].choice,'school_say');
 await expectScene('Learning a trade');
 await review.getByRole('button',{name:t('Open the replay')}).click();
 await awaitSavedChoice('school_ask_teacher');
 await review.waitFor();
 assert.equal((await read()).childhood.choices[0].choice,'school_ask_teacher');
 assert.equal(await review.innerText(),record);
 assert.deepEqual(errors,[]);
 if(filePrefix){
  await writeFile(filePrefix+'-trade.json',JSON.stringify(first.state,null,2)+'\n');
  await writeFile(filePrefix+'-college.json',JSON.stringify(replay.state,null,2)+'\n');
 }

 // Loss of WebGL is supported through the same classroom action and save path.
 const fallback=await browser.newPage({viewport:{width,height},hasTouch:true,
  reducedMotion:'reduce',serviceWorkers:'block'});
 await fallback.addInitScript(()=>{
  window.addEventListener('life-first-frame',()=>{window.firstWorldFrame=true;},{once:true});
  const getContext=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type.startsWith('webgl')?null:getContext.call(this,type,...args);
  };
 });
 fallback.setDefaultTimeout(/127\.0\.0\.1|localhost/.test(base)?20000:60000);
 fallback.setDefaultNavigationTimeout(60000);
 const fallbackErrors=[];
 fallback.on('pageerror',error=>fallbackErrors.push(error.message));
 const fallbackWarnings=[];
 fallback.on('console',message=>{
  if(/3D unavailable/.test(message.text()))fallbackWarnings.push(message.text());
 });
 await fallback.goto(base+'/?featured=school&lang='+language,{waitUntil:'domcontentloaded'});
 const fallbackPlay=fallback.locator('#overview .actions .begin[href*="featured=school"]');
 await fallbackPlay.click();
 await fallback.locator('#birth-card[open] #birth-begin').click();
 await fallback.waitForFunction(()=>window.firstWorldFrame);
 assert.equal(fallbackWarnings.length,1,'WebGL initialization selected the Canvas fallback');
 await fallback.locator('canvas#world:visible').waitFor();
 assert.ok(await fallback.locator('canvas.world-renderer').isHidden());
 const dialog=fallback.locator('.decision-dialog[open]');
 await dialog.locator('#child-title').waitFor();
 const pager=dialog.locator('.decision-pager:visible');
 if(await pager.count()&&(await pager.innerText()).includes('→'))await pager.click();
 const give=child.options.find(option=>option.id==='school_say');
 await dialog.locator('.pivot-option').filter({hasText:t(give.label)}).focus();
 await fallback.keyboard.press('Enter');
 await dialog.locator('#child-continue').focus();
 await fallback.keyboard.press('Enter');
 await fallback.waitForFunction(()=>JSON.parse(localStorage.getItem('life-course-v2'))?.childhood?.choices[0]?.choice==='school_say');
 assert.deepEqual(fallbackErrors,[]);
 await fallback.close();
 console.log(JSON.stringify({language,width,firstPath:first.state.history.at(-1).pathway,
  replayPath:replay.state.history.at(-1).pathway,firstLearning:first.state.history.at(-1).pathwayLearning,
  replayLearning:replay.state.history.at(-1).pathwayLearning,age:replay.state.age}));
}catch(error){
 const [page]=browser.contexts().flatMap(context=>context.pages());
 if(filePrefix&&page)await page.screenshot({path:filePrefix+'-failed.png'});
 throw error;
}finally{await browser.close();}
