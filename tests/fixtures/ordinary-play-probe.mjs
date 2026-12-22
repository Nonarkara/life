// Play ordinary shared births through the public entry and chapter controls.
import assert from 'node:assert/strict';
import {openRecord} from './recap-record.mjs';
import {configureLife,newLife,validate} from '../../dist/course/sim.js';
import {encodeBirth} from '../../dist/course/birthcode.js';
import {SAVE_KEY} from '../../dist/course/save.js';
import {LIVES_KEY,lifeId} from '../../dist/course/lives.js';
import {pendingPivots,openOptions} from '../../dist/course/pivots.js';
import {CHILD_CHOICES} from '../../dist/course/childhood-choices.js';
import {translate} from '../../dist/course/i18n.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4543';
const engine=process.env.ORDINARY_REPLAY_ENGINE==='webkit'?webkit:chromium;
const browser=await engine.launch(engine===chromium?{headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'}:{});
const requestedJourney=process.env.ORDINARY_JOURNEY;
const school=CHILD_CHOICES.find(q=>q.options.some(o=>o.id==='school_say'));
const language=process.env.ORDINARY_REPLAY_LANGUAGE||'en';
const width=Number(process.env.ORDINARY_REPLAY_WIDTH||390);
const height=Number(process.env.ORDINARY_REPLAY_HEIGHT||844);
const t=phrase=>translate(phrase,language);
const births=[
 [5,1975,'low_class','female'],
 [29,1981,'middle_class','female'],
 [31,1997,'working_class','male']
];

async function play(birth,watch,toEnd=false){
 const [seed,birthYear,cls,sex]=birth??[];
 const discovery=!birth;
 let code=birth?encodeBirth(configureLife(newLife(seed),{birthYear,class:cls,sex})):null;
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<1024,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await context.newPage();
  const stamp=await context.request.get(base+'/build.json');
  assert.ok(stamp.ok(),'the journey target supplies its build id');
  const {build}=await stamp.json();
  assert.ok(build);
  if(process.env.ORDINARY_EXPECT_BUILD)assert.equal(build,process.env.ORDINARY_EXPECT_BUILD);
  const act=(locator,options)=>width<1024?locator.tap(options):locator.press('Enter',options);
  if(process.env.ORDINARY_REPLAY_SIZE)await page.addInitScript(size=>{
   const pref=JSON.parse(localStorage.getItem('life-preferences-v1')||'{}');
   localStorage.setItem('life-preferences-v1',JSON.stringify({...pref,size}));
  },process.env.ORDINARY_REPLAY_SIZE);
  if(process.env.ORDINARY_REPLAY_FALLBACK)await page.route(/fonts\.(googleapis|gstatic)\.com/,route=>route.abort());
  const shot=name=>toEnd&&process.env.ORDINARY_REPLAY_SHOTS
   ?page.screenshot({path:process.env.ORDINARY_REPLAY_SHOTS+'-'+name+'.png'}):null;
  const errors=[],httpFailures=[],requestFailures=[];
  page.on('pageerror',error=>errors.push(error.message));
  const firstParty=url=>new URL(url).origin===new URL(base).origin;
  page.on('response',response=>{
   if(response.status()>=400&&firstParty(response.url()))httpFailures.push([response.status(),response.url()]);
  });
  page.on('requestfailed',request=>{
   const reason=request.failure()?.errorText??'unknown';
   // Ordinary navigation cancels retired documents and their deferred requests.
   if(firstParty(request.url())&&!/ERR_ABORTED|cancelled|canceled/i.test(reason))requestFailures.push([reason,request.url()]);
  });
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY);
  const dialog=page.locator('.decision-dialog[open]');
  const plan=page.locator('.chapter-choice:visible');
  const button=page.locator('#commit:visible:enabled');
  const next=page.locator('#chapter-story-continue:visible,#year-event-continue:visible,#decision-continue:visible,#child-continue:visible').first();
  const options=dialog.locator('.pivot-option:visible:enabled,.encounter-choice:visible:enabled');
  if(discovery){
   await page.goto(base+'/?lang='+language,{waitUntil:'domcontentloaded'});
   await act(page.locator('a.begin:visible').first());
   await page.waitForURL('**/intake/**',{waitUntil:'domcontentloaded'});
  }else await page.goto(base+'/intake/?birth='+code+'&lang='+language,{waitUntil:'domcontentloaded'});
  await act(page.locator('#birth-card[open] #birth-begin'));
  await page.waitForURL('**/course/**',{waitUntil:'domcontentloaded'});
  const skip=page.locator('#arrival-choice:visible,#skip-child-tutorial:visible').first();
  const firstChoice=page.locator('.decision-dialog[open],.chapter-choice:visible,#childhood-decide:visible').first();
  await skip.or(firstChoice).first().waitFor();
  if(await skip.isVisible()){
   try{await act(skip,{timeout:2500});}
   catch(error){
    // The timed opening may finish during a touch action on a slower load.
    if(error.name!=='TimeoutError')throw error;
    await firstChoice.waitFor();
   }
  }
  if(discovery){
   code=encodeBirth(await read());
   assert.ok(code,'the fresh session drew a valid birth');
  }
  let review,replayed=false,replayReview,ending,watched=false,lastAge,target;
  let finalLife, diverged=false;
  const receipt=page.locator('.ordinary-school-review');
  async function reviewReady(shotName){
   const disclosure=receipt.locator('summary').filter({hasText:t('What changed by twenty-five?')});
   await disclosure.waitFor();
   if(shotName)await shot(shotName+'-closed');
   if(await receipt.getAttribute('open')===null)await disclosure.press('Enter');
   await receipt.locator('p:visible').first().waitFor();
  }
  for(let step=0;step<240;step++){
   const life=await read();
   if(life.stage==='recap'){
    await openRecord(page);
    await page.locator('.ending-verdict').waitFor();
    if(discovery&&replayed){finalLife=life;break;}
    assert.ok(toEnd&&(review||discovery)&&!replayed);
    ending=life;
    await act(page.locator('.replay-childhood'));
    await dialog.locator('.decision-rehearse').waitFor();
    assert.equal(encodeBirth(await read()),code);
    if(discovery)assert.equal((await read()).progressAge,6,'ordinary replay starts at age six');
    replayed=true;
    continue;
   }
   // Compare the review after its arrival incident and mandatory questions are resolved.
   if(!discovery&&life.age===25&&(!review||replayed)&&life.stage==='review'&&!life.story?.pending&&!pendingPivots(life).length&&!await dialog.count()){
    const row=life.history.find(row=>row.age===25);
    assert.ok(row&&validate(life));
    if(replayed){
     replayReview=row;
     assert.equal(row.pathway,'college');
     const award=row.pivots.find(p=>p.pivot==='college-cost'&&p.choice==='merit');
     assert.equal(award.effects.cash,-2000);
     await reviewReady('replay');
     const reviewText=await receipt.innerText();
     for(const phrase of [t(award.note),t(school.options[0].label),t(school.options[2].label),'−฿2,000']){
      assert.ok(reviewText.includes(phrase),phrase);
     }
     await shot('replay');
     await page.reload({waitUntil:'domcontentloaded'});
     await reviewReady();
     assert.deepEqual((await read()).history,life.history);
     assert.equal(await receipt.innerText(),reviewText);
     const notebook=async()=>{
      await page.goto(base+'/intake/?lang='+language,{waitUntil:'domcontentloaded'});
      const shelf=page.locator('#turning-points');
      await shelf.locator('summary').click();
      return shelf;
     };
     const first=await notebook();
     await first.getByRole('link',{name:t('Open the ending'),exact:true}).click();
     await openRecord(page);
     await page.locator('.ending-verdict:visible').waitFor();
     assert.deepEqual((await read()).history,ending.history);
     const second=await notebook();
     await second.getByRole('link',{name:t('Resume'),exact:true}).click();
     await reviewReady();
     assert.deepEqual((await read()).history,life.history);
     assert.equal(await receipt.innerText(),reviewText);
     break;
    }
    review=row;
    if(seed===5){
     assert.equal(row.pathway,'vocational');
     await reviewReady('first');
     assert.ok((await receipt.innerText()).includes(t('At twenty, this life had no college-funding choice.')));
     await shot('first');
     await receipt.locator('summary').press('Enter');
    }
    if(!toEnd)break;
   }
   if(await next.count()){await next.click();continue;}
   const childTitle=dialog.locator('#child-title');
   const isSchool=await childTitle.count()&&await childTitle.textContent()===t(school.title);
   const memory=dialog.locator('.child-replay-memory:visible');
   if(!discovery&&replayed&&isSchool&&await memory.count()&&await memory.getAttribute('open')===null){
    await dialog.locator('.decision-rehearse').filter({hasText:t(school.options[0].label)}).waitFor();
    await memory.locator('summary').click();
    const remembered=memory.locator('p');
    await remembered.waitFor();
    assert.match(await remembered.innerText(),/20/);
    if(width>height&&height<=550&&width<=1279){
     await shot('child-memory-opening');
     await page.waitForFunction(()=>{
      const note=document.querySelector('.child-replay-memory[open] p');
      const reading=note?.closest('.child-reading');
      if(!reading)return false;
      const rect=note.getBoundingClientRect();
      const pane=reading.getBoundingClientRect();
      return rect.top>=pane.top-1&&rect.bottom<=Math.min(pane.bottom,innerHeight)+1&&
       note.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
     });
    }
    await shot('child-memory');
   }
   const pager=dialog.locator('.decision-pager:visible');
   if(await pager.count()&&await dialog.getAttribute('data-reading-stage')==='context'){await pager.click();continue;}
   if(await options.count()){
    if(seed===5&&isSchool){
     const answer=school.options.find(o=>o.id===(replayed?'school_ask_teacher':'school_say'));
     if(replayed)await shot('child-choices');
     await options.filter({hasText:t(answer.label)}).click();continue;
    }
    const pivot=await dialog.locator('#pivot-title').count()?pendingPivots(life)[0]:null;
    if(seed===5&&pivot){
     const allowed=openOptions(pivot,life);
     const answer=allowed.find(o=>['merit','apprentice','out','stay'].includes(o.id))??allowed[0];
     await options.filter({hasText:t(answer.label)}).first().click();continue;
    }
    if(discovery){
     const alternate=replayed&&!diverged&&await childTitle.count()&&await options.count()>1;
     await act(alternate?options.nth(1):options.first());
     if(alternate)diverged=true;
    }else await options.first().click();
    continue;
   }
   if(await plan.count()){
    target=life.age+5;
    const pathway=page.locator('#chapter-pathway:visible');
    if(seed===5&&life.age===15&&await pathway.count())await pathway.selectOption('vocational');
    const id=seed===5?{10:'friends',15:'band',20:'career'}[life.age]:null;
    if(id)await plan.and(page.locator('[data-chapter-plan="'+id+'"]')).click();
    else await plan.first().click();
    if(watch){await page.locator('.chapter-watch:visible').filter({hasText:t('Watch these years')}).click();watched=true;}
    else await button.click();
    continue;
   }
   if(!watch&&await page.locator('#next-moment:visible').count()){
    await page.locator('#next-moment').click();
    continue;
   }
   if(watch&&target>life.age&&await page.locator('#next-moment:visible').count()){
    // A reduced-motion Watch reaches the next event or the next review on its own.
    await page.waitForFunction(({key,age})=>JSON.parse(localStorage.getItem(key)).age>=age||
     !!document.querySelector('.decision-dialog[open]'),{key:SAVE_KEY,age:target});
    continue;
   }
   if(await button.count()){await button.click();continue;}
   await page.locator('.decision-dialog[open],.chapter-choice:visible,#next-moment:visible,#commit:visible:enabled,.ending-verdict:visible').first().waitFor();
   lastAge=life.age;
  }
  if(discovery){
   assert.ok(ending&&finalLife&&diverged,'both fresh and replayed lives reached the ending (last wait: '+lastAge+')');
   const summaries=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),LIVES_KEY);
   assert.equal(encodeBirth(finalLife),code);
   assert.notEqual(lifeId(ending),lifeId(finalLife));
   assert.ok([ending,finalLife].every(life=>summaries.some(entry=>entry.id===lifeId(life))));
   console.log(JSON.stringify({build,language,birth:code,ending:ending.age,replayEnding:finalLife.age,httpErrors:httpFailures.length,failedRequests:requestFailures.length}));
  }else{
   assert.ok(review,'the ordinary life reached its age-25 record (last wait: '+lastAge+')');
   if(watch)assert.ok(watched);
   if(toEnd)assert.ok(replayed&&replayReview,'ordinary life reached its ending and replay consequence');
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(httpFailures,[]);
  assert.deepEqual(requestFailures,[]);
  return review;
 }finally{await context.close();}
}

try{
 const [first,...others]=births;
 if(requestedJourney==='discovery')await play(null,false,true);
 else if(requestedJourney==='controlled'||process.env.ORDINARY_REPLAY_SHOTS)await play(first,false,true);
 else{
  const [quick,watched]=await Promise.all([
   play(first,false,true),
   play(first,true),
   ...others.map(birth=>play(birth,false))
  ]);
  for(const key of ['pathway','event','earnings','setback','finance','events','pivots']){
   assert.deepEqual(watched[key],quick[key],key+' agrees across Quick advance and Watch');
  }
 }
}finally{await browser.close();}
