// A first-time visitor plays one whole life, in one language, on a phone.
// Nothing is preloaded: no save, no preferences, no birth code. The probe fails on
// any console error, page error, failed request or 4xx/5xx response, and it prints
// the birth code so that a red can be replayed at /intake/?birth=<code>.
//
// This is the one property the product exists on - a stranger can live a life from
// the landing page to the ending - and until it was written here it had only ever
// been proved by hand, on one build, in one sitting.
import assert from 'node:assert/strict';
import {SAVE_KEY} from '../../dist/course/save.js';
import {encodeBirth} from '../../dist/course/birthcode.js';

export async function playFreshLife({language,width=390,height=844}){
 const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
 const base=process.env.BASE||'http://127.0.0.1:4543';
 const browser=await chromium.launch({headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<1024,serviceWorkers:'block'});
 const started=Date.now();
 try{
  const page=await context.newPage();
  const firstParty=url=>new URL(url).origin===new URL(base).origin;
  const consoleErrors=[],pageErrors=[],httpFailures=[],requestFailures=[];
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('response',response=>{
   if(response.status()>=400&&firstParty(response.url()))httpFailures.push([response.status(),response.url()]);
  });
  page.on('requestfailed',request=>{
   const reason=request.failure()?.errorText??'unknown';
   // Ordinary navigation cancels retired documents and their deferred requests.
   if(firstParty(request.url())&&!/ERR_ABORTED|cancelled|canceled/i.test(reason))requestFailures.push([reason,request.url()]);
  });
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY);
  const act=(locator,options)=>width<1024?locator.tap(options):locator.click(options);

  // The stranger arrives with an empty browser and picks the language from the URL
  // a share link would carry.
  await page.goto(base+'/?lang='+language,{waitUntil:'domcontentloaded'});
  await act(page.locator('a.begin:visible').first());
  await page.waitForURL('**/intake/**',{waitUntil:'domcontentloaded'});
  // The birth card opens a moment after the route does; never race it.
  await page.locator('#birth-card[open] #birth-begin').waitFor();
  await act(page.locator('#birth-card[open] #birth-begin'));
  await page.waitForURL('**/course/**',{waitUntil:'domcontentloaded'});

  const dialog=page.locator('.decision-dialog[open]');
  const plan=page.locator('.chapter-choice:visible');
  const commit=page.locator('#commit:visible:enabled');
  const next=page.locator('#chapter-story-continue:visible,#year-event-continue:visible,#decision-continue:visible,#child-continue:visible').first();
  const options=dialog.locator('.pivot-option:visible:enabled,.encounter-choice:visible:enabled');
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

  const code=encodeBirth(await read());
  assert.ok(code,'the fresh session drew a valid birth');

  const ages=new Set();
  let steps=0,lastAge;
  for(;steps<240;steps++){
   const life=await read();
   if(!life)throw new Error('the save vanished at step '+steps);
   ages.add(life.age);
   lastAge=life.age;
   if(life.stage==='recap')break;
   if(await next.count()){await next.click();continue;}
   const pager=dialog.locator('.decision-pager:visible');
   if(await pager.count()&&await dialog.getAttribute('data-reading-stage')==='context'){await pager.click();continue;}
   if(await options.count()){await options.first().click();continue;}
   if(await plan.count()){await plan.first().click();await commit.click();continue;}
   if(await page.locator('#next-moment:visible').count()){await page.locator('#next-moment').click();continue;}
   if(await commit.count()){await commit.click();continue;}
   await page.locator('.decision-dialog[open],.chapter-choice:visible,#next-moment:visible,#commit:visible:enabled,.ending-verdict:visible').first().waitFor();
  }

  const life=await read();
  assert.equal(life.stage,'recap','the life reached its ending (last age seen: '+lastAge+', steps: '+steps+')');
  // The record exists, but a finished life opens on the world it was lived in,
  // so the verdict is behind the world rather than in front of the player.
  await page.waitForFunction(()=>document.body.classList.contains('show-ending-world'));
  assert.equal(await page.locator('.ending-verdict').count(),1,'the record is written behind the world');

  // A life ends on the place it was lived. The world opens by itself, so the
  // transport is live and must drive something; then closing the world must take
  // it away, because a control that drives nothing is worse than no control.
  const readTransport=()=>page.evaluate(()=>{
   const el=document.querySelector('#transport');
   const stage=document.querySelector('.stage');
   const fast=document.querySelector('#transport .transport-fast');
   if(!el)return null;
   const rect=el.getBoundingClientRect();
   return {
    hiddenAttribute:el.hasAttribute('hidden'),
    display:getComputedStyle(el).display,
    width:Math.round(rect.width),
    height:Math.round(rect.height),
    fastHidden:fast?fast.hasAttribute('hidden'):null,
    stageDisplay:stage?getComputedStyle(stage).display:null,
    endingWorld:document.body.classList.contains('show-ending-world')
   };
  });
  const transport=await readTransport();

  const htmlLang=await page.evaluate(()=>document.documentElement.lang);
  const seconds=Math.round((Date.now()-started)/1000);
  console.log(JSON.stringify({
   language,htmlLang,birth:code,steps,seconds,
   ages:ages.size,endingAge:life.age,
   transport,
   consoleErrors:consoleErrors.length,pageErrors:pageErrors.length,
   httpFailures:httpFailures.length,requestFailures:requestFailures.length
  }));

  assert.equal(htmlLang,language,'the page is really in '+language);
  assert.ok(transport,'the transport exists in the markup');
  assert.equal(transport.endingWorld,true,'a finished life opens on the world it was lived in');
  assert.notEqual(transport.stageDisplay,'none','the world is on screen at the ending');
  assert.equal(transport.hiddenAttribute,false,'the transport is live while the world is open');
  assert.notEqual(transport.display,'none','the transport renders while the world is open');
  assert.equal(transport.fastHidden,true,'a finished life cannot fast-forward');

  // Closing the world must leave no dead keys behind.
  await page.locator('#ending-world-close').click();
  await page.waitForFunction(()=>!document.body.classList.contains('show-ending-world'));
  const closed=await readTransport();
  assert.equal(closed.hiddenAttribute,true,'the closed recap hides the transport');
  assert.equal(closed.display,'none','the closed recap renders no transport');
  assert.equal(closed.stageDisplay,'none','the closed recap hides the stage');

  assert.deepEqual(consoleErrors,[],'no console errors');
  assert.deepEqual(pageErrors,[],'no page errors');
  assert.deepEqual(httpFailures,[],'no 4xx or 5xx responses');
  assert.deepEqual(requestFailures,[],'no failed requests');
  return {life,transport};
 }finally{
  await context.close();
  await browser.close();
 }
}
