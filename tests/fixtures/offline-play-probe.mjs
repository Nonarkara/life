import assert from 'node:assert/strict';
import {configureLife,newLife,validate} from '../../dist/course/sim.js';
import {encodeBirth} from '../../dist/course/birthcode.js';
import {SAVE_KEY} from '../../dist/course/save.js';
import {translate} from '../../dist/course/i18n.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
const base=process.env.BASE||'http://127.0.0.1:4219';
const context=await browser.newContext({
 viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'
});
try{
 const page=await context.newPage();
 page.setDefaultTimeout(15_000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 let downloads=0;
 page.on('request',request=>{
  if(new URL(request.url()).pathname==='/offline-kit.json')downloads++;
 });
 const go=path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
 const t=text=>translate(text,'th');
 const shown=status=>page.getByRole('status').filter({hasText:t(status)}).waitFor();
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
 const blocked='**/language/ja-*.js';
 await page.route(blocked,route=>route.abort(),{times:1});
 await download.click();
 await shown('Offline download failed. Reload online and try again.');
 assert.deepEqual(await page.evaluate(()=>caches.keys()),[],'an interrupted download leaves no partial copy');
 await download.click();
 await shown('Ready for offline play on this device.');
 assert.equal(downloads,2);
 assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
 assert.equal(await read(),null,'downloading alone creates no ordinary save');
 await form.getByRole('button',{name:t('Close'),exact:true}).click();

 await context.setOffline(true);
 // Cloudflare's public route is extensionless. The bookmarked .html link works too.
 for(const path of ['/course/july-1997','/course/july-1997.html']){
  const response=await go(path+'?lang=th');
  assert.ok(response.fromServiceWorker());
  await launch.waitFor();
 }
 await launch.click();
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
 const next=page.locator('#year-event-continue:visible,#decision-continue:visible,#child-continue:visible').first();
 const chooseOrdinary=dialog.locator('.pivot-option:visible:enabled,.encounter-choice:visible:enabled').first();
 const commit=page.locator('#commit:visible:enabled');
 const plan=page.locator('.chapter-choice:visible').first();
 const moment=page.locator('#next-moment:visible');
 for(let step=0;step<35&&(await read())?.age<10;step++){
  const controls=[next,chooseOrdinary,plan,moment,commit];
  const action=controls.reduce((any,control)=>any.or(control));
  await action.first().waitFor();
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
 assert.equal(await page.evaluate(async()=>fetch('/build.json').then(()=>true,()=>false)),false);
 assert.deepEqual(errors,[]);
 console.log('Interrupted and retried download, reopened both routes offline, replayed July, and recovered ordinary save.');
}finally{await browser.close();}
