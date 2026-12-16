import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {configureLife,newLife,validate} from '../../dist/course/sim.js';
import {encodeBirth} from '../../dist/course/birthcode.js';
import {SAVE_KEY} from '../../dist/course/save.js';
import {translate} from '../../dist/course/i18n.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const channel=process.env.LIFE_BROWSER_CHANNEL||'chrome';
const base=process.env.BASE||'http://127.0.0.1:4219';
const profile=channel==='webkit'?await mkdtemp(join(tmpdir(),'life-offline-webkit-')):null;
const browser=profile?null:await chromium.launch({channel});
const options={viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'};
const context=profile?await webkit.launchPersistentContext(profile,options):await browser.newContext(options);
try{
 const errors=[];
 async function newTab(){
  const tab=await context.newPage();
  tab.setDefaultTimeout(15_000);
  tab.on('pageerror',error=>errors.push(error.message));
  return tab;
 }
 let page=await newTab();
 let downloads=0;
 page.on('request',request=>{
  if(new URL(request.url()).pathname==='/offline-kit.json')downloads++;
 });
 const go=path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
 const t=text=>translate(text,'th');
 async function shown(status){
  try{
   await page.getByRole('status').filter({hasText:t(status)}).waitFor({timeout:110_000});
  }catch(error){
   const progress=await page.evaluate(async()=>{
    const keys=await caches.keys();
    return {message:document.querySelector('.offline-option [role=status]')?.textContent,
     cached:await Promise.all(keys.map(async key=>(await (await caches.open(key)).keys()).length))};
   });
   console.error('Offline Settings',progress);
   throw error;
  }
 }
 const read=(key=SAVE_KEY)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const offer=t('A finance company offers nearly a third more pay for a job starting in 1996.');
 await go('/course/july-1997.html?lang=th');
 const launch=page.getByRole('link',{name:t('Play the Yaowarat episode →')});
 await launch.waitFor();
 await page.locator('[data-settings]').click();
 const form=page.locator('#settings-dialog[open]');
 await form.locator('#setting-size').selectOption('extra');
 const download=form.getByRole('button',{name:t('Download for offline play')});
 await download.waitFor();
 assert.equal(downloads,0,'opening the game and Settings downloads no offline assets');
 assert.equal(await page.evaluate(async()=>!!await navigator.serviceWorker.getRegistration()),false);
 const bounds=await download.boundingBox(),modalWidth=(await form.boundingBox()).width;
 await download.focus();
 assert.ok(bounds.height>=44&&bounds.y>=0&&bounds.y+bounds.height<=844,'download fits above the fold at Thai Extra');
 await page.evaluate(async()=>{
  if(navigator.locks)await caches.open('life-offline-kit-abandoned');
 });
 // The ordinary entry is in the first batch. Interrupt it without first
 // waiting for the CDN to transfer nearly the entire offline copy.
 const blocked=url=>url.pathname==='/course/';
 await page.route(blocked,route=>route.abort(),{times:1});
 await download.press('Enter');
 await shown('Offline download failed. Reload online and try again.');
 assert.equal(await download.evaluate(element=>element===document.activeElement),true);
 assert.equal((await form.boundingBox()).width,modalWidth);
 assert.deepEqual(await page.evaluate(()=>caches.keys()),[],'an interrupted download leaves no partial copy');
 await download.press('Enter');
 await shown('Ready for offline play on this device.');
 assert.equal(await download.evaluate(element=>element===document.activeElement),true);
 assert.equal(await download.getAttribute('aria-disabled'),'true');
 assert.equal((await form.boundingBox()).width,modalWidth);
 assert.equal(downloads,2);
 assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
 assert.equal(await read(),null,'downloading alone creates no ordinary save');
 await form.getByRole('button',{name:t('Close'),exact:true}).click();

 await page.close();
 await context.setOffline(true);
 page=await newTab();
 const offlineLaunch=page.getByRole('link',{name:t('Play the Yaowarat episode →')});
 // Cloudflare's public route is extensionless. The bookmarked .html link works too.
 for(const path of ['/course/july-1997','/course/july-1997.html']){
  const response=await go(path+'?lang=th');
  assert.ok(response.fromServiceWorker());
  await offlineLaunch.waitFor();
 }
 await offlineLaunch.click();
 const dialog=page.locator('.decision-dialog[open]');
 await dialog.getByRole('heading',{name:offer}).waitFor();
 const choose=async label=>{
  const pager=dialog.locator('.decision-pager:visible');
  if(await pager.count()&&await dialog.getAttribute('data-reading-stage')==='context')await pager.click();
  await dialog.locator('.pivot-option').filter({hasText:t(label)}).click();
 };
 await choose('Take the finance job');
 await page.reload({waitUntil:'domcontentloaded'});
 await dialog.getByRole('heading',{name:t('The envelope on the table')}).waitFor();
 await choose('Put money in the envelope');
 await page.getByRole('button',{name:t('Live through the chapter →')}).click();
 await dialog.getByRole('heading',{name:t('The envelope in 1997')}).waitFor();
 await dialog.locator('#year-event-continue').click();
 await page.getByRole('heading',{name:t('What happened to your promise?')}).waitFor();
 const july=await read('july-1997:'+SAVE_KEY);
 assert.equal(july.age,25);
 assert.ok(validate(july));
 await page.getByRole('button',{name:t('Return to the job offer →')}).click();
 await dialog.getByRole('heading',{name:offer}).waitFor();
 assert.ok((await dialog.innerText()).includes(t('In your previous life, the baht floated on 2 July 1997.')));
 assert.equal(await read(),null,'July uses its own save while offline');

 const code=encodeBirth(configureLife(newLife(5),{birthYear:1975,class:'low_class',sex:'female'}));
 const response=await go('/intake/?birth='+code+'&lang=th');
 assert.ok(response.fromServiceWorker());
 await page.locator('#birth-card[open] #birth-begin').click();
 await page.locator('#arrival-choice:visible').click();
 const next=page.locator('#chapter-story-continue:visible,#year-event-continue:visible,#decision-continue:visible,#child-continue:visible').first();
 const chooseOrdinary=dialog.locator('.pivot-option:visible:enabled,.encounter-choice:visible:enabled').first();
 const commit=page.locator('#commit:visible:enabled');
 const plan=page.locator('.chapter-choice:visible').first();
 const moment=page.locator('#next-moment:visible');
 const controls=[next,chooseOrdinary,plan,moment,commit];
 for(let step=0;step<35;step++){
  // Read the save and the controls in one browser task. A transition can land
  // on the target review between a localStorage read and a Playwright action.
  try{
   await page.waitForFunction(key=>{
    const life=JSON.parse(localStorage.getItem(key));
    if(life?.age>=10)return true;
    const actions='#chapter-story-continue,#year-event-continue,#decision-continue,#child-continue,'+
     '.decision-dialog[open] :is(.pivot-option,.encounter-choice),.chapter-choice,#next-moment,#commit';
    return [...document.querySelectorAll(actions)].some(el=>!el.disabled&&
     el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
   },SAVE_KEY);
  }catch(error){
   const life=await read();
   console.error({age:life?.age,stage:life?.stage,errors,screen:(await page.locator('body').innerText()).slice(-1400)});
   throw error;
  }
  if((await read())?.age>=10)break;
  for(const control of controls){
   if(!await control.count())continue;
   await control.first().click();
   if(control===plan)await commit.click();
   break;
  }
 }
 const ordinary=await read();
 assert.ok(ordinary?.age>=10&&validate(ordinary),'the ordinary life advances offline');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#load-state').waitFor({state:'detached'});
 assert.deepEqual(await read(),ordinary);
 assert.equal(encodeBirth(await read()),code);
 assert.equal((await read('july-1997:'+SAVE_KEY)).age,20);
 assert.deepEqual(errors,[],'no page errors during download, play, or reopen');
 // WebKit reports the next deliberate cache miss as a service-worker error.
 const external=await page.evaluate(()=>Promise.all(['/build.json','/course/july-1997.css?not-downloaded'].map(
  path=>fetch(path).then(()=>true,()=>false)
 )));
 assert.deepEqual(external,[false,false],'the browser and its worker both have no network');
 console.log('Interrupted and retried download, reopened both routes offline, replayed July, and recovered ordinary save.');
}finally{
 await context.close();
 if(browser)await browser.close();
 if(profile)await rm(profile,{recursive:true,force:true});
}
