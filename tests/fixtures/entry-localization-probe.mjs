// Check the painted entry routes and their accessible labels, including cold
// navigation with the selected language pack still in flight.
import assert from 'node:assert/strict';
import {translate} from '../../dist/course/i18n.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4219';
const browser=await (process.env.LIFE_WEBKIT==='1'?webkit.launch():chromium.launch({
 channel:process.env.LIFE_BROWSER_CHANNEL||'chrome',headless:true
}));
const languages=['en','th','zh-CN','ja','ko'];
const pending='html[data-entry-language-pending]';
const prefs='life-preferences-v1';
const waitForLanguage=(page,lang)=>page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
async function checkManual(page,lang,width){
 const short=width<=390;
 const labels=short?['Care','Record']:['Conditions & care','Record & research'];
 for(const [sheet,label] of [['conditions',labels[0]],['record',labels[1]]]){
  const localized=translate(label,lang);
  if(lang!=='en')assert.notEqual(localized,label,lang+' pack serves '+label);
  const button=page.locator('.menu').getByRole('button',{name:localized,exact:true});
  await button.waitFor();
  assert.equal(await button.getAttribute('data-sheet'),sheet);
 }
 const firstAction=page.locator('#overview .actions a.begin').first();
 await firstAction.waitFor();
 assert.ok(await firstAction.getAttribute('href'),'primary action has a destination');
 const how=page.locator('.menu [data-sheet="how"]');
 const explicit=new URL(page.url()).searchParams.has('lang');
 await how.click();
 await page.getByText(translate('A life, stage by stage',lang),{exact:true}).waitFor();
 await page.locator('.menu [data-sheet="record"]').click();
 await page.getByRole('region',{name:translate('Record & research',lang),exact:true}).waitFor();
 const query=new URL(page.url()).searchParams;
 if(explicit)assert.equal(query.get('lang'),lang);
 // The conditions sheet's own way into intake carries the language too.
 // A URL-chosen language lives only in memory, so an unrewritten href
 // silently drops it — the overview rewrite alone does not cover this link.
 if(explicit){
  await page.locator('.menu [data-sheet="conditions"]').click();
  const conditionsAction=page.locator('#conditions a.begin');
  await conditionsAction.waitFor();
  assert.equal(new URL(await conditionsAction.getAttribute('href'),page.url()).searchParams.get('lang'),lang,'conditions link carries lang');
  await conditionsAction.click();
  await page.waitForURL(url=>url.searchParams.get('lang')===lang&&url.pathname.endsWith('/intake/'),{waitUntil:'domcontentloaded'});
  await waitForLanguage(page,lang);
  await page.getByRole('heading',{name:translate('Who will you become?',lang),exact:true}).waitFor();
 }
}
async function checkIntake(page,lang){
 const heading=page.getByRole('heading',{name:translate('Who will you become?',lang),exact:true});
 const draw=page.getByRole('button',{name:translate('Draw a life →',lang),exact:true});
 await heading.waitFor();
 await draw.waitFor();
 const alternate=page.getByRole('navigation',{name:translate('Other lives',lang),exact:true});
 await alternate.getByRole('link',{name:translate('Play July 1997 →',lang),exact:true}).waitFor();
 if(page.viewportSize().width===1440){
  const nav=page.getByRole('navigation',{name:translate('Pamphlet sections',lang),exact:true});
  const care=nav.getByRole('link',{name:translate('Care & consent',lang),exact:true});
  await care.waitFor();
  if(new URL(page.url()).searchParams.get('lang')===lang){
   await care.click();
   await page.waitForURL(url=>url.searchParams.get('lang')===lang&&url.hash==='#care',{waitUntil:'domcontentloaded'});
   await waitForLanguage(page,lang);
   await page.getByRole('region',{name:translate('Conditions & care',lang),exact:true}).waitFor();
  }
 }
}
try{
 for(const lang of languages){
  console.log('Checking entry locale '+lang);
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const width of [390,391,1440]){
   await page.setViewportSize({width,height:width<500?844:900});
   await page.goto(base+'/start/?lang='+lang,{waitUntil:'domcontentloaded'});
   await waitForLanguage(page,lang);
   await checkManual(page,lang,width);
   await page.goto(base+'/intake/?lang='+lang,{waitUntil:'domcontentloaded'});
   await waitForLanguage(page,lang);
   await checkIntake(page,lang);
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
 for(const path of ['/','/intake/']){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({language:'th'})),prefs);
  let resume;
  const delayed=new Promise(resolve=>{resume=resolve;});
  await page.route(/\/language\/th-[a-f0-9]+\.js/,async route=>{await delayed;await route.continue();});
  try{
   await page.goto(base+path,{waitUntil:'commit'});
   await page.locator('#entry-opening:visible').waitFor({timeout:3000});
   assert.equal(await page.locator(pending).count(),1);
   assert.equal(await page.locator('.menu:visible').count(),0);
   assert.equal(await page.locator('html').getAttribute('lang'),'en');
   resume();
   await waitForLanguage(page,'th');
   await page.locator(pending).waitFor({state:'detached'});
   if(path==='/')await checkManual(page,'th',390);
   else await checkIntake(page,'th');
  }finally{resume();await page.close();}
 }
 // Delay the intake module itself. The native link still respects an explicit
 // English override when the saved preference is for a different language.
 const early=await browser.newPage({viewport:{width:1440,height:900}});
 await early.addInitScript(key=>localStorage.setItem(key,JSON.stringify({language:'th'})),prefs);
 let finishIntake;
 const pendingIntake=new Promise(resolve=>{finishIntake=resolve;});
 await early.route(/\/intake\/intake\.js(?:\?|$)/,async route=>{await pendingIntake;await route.continue().catch(()=>{});});
 try{
  await early.goto(base+'/intake/?lang=en',{waitUntil:'commit'});
  await early.getByRole('link',{name:'Care & consent',exact:true}).click();
  await early.waitForURL(url=>url.searchParams.get('lang')==='en'&&url.hash==='#care',{waitUntil:'domcontentloaded'});
  await waitForLanguage(early,'en');
 }finally{finishIntake();await early.close();}
 const fallback=await browser.newPage();
 await fallback.route(/\/language\/ja-[a-f0-9]+\.js/,route=>route.abort());
 await fallback.goto(base+'/intake/?lang=ja',{waitUntil:'domcontentloaded'});
 await fallback.locator(pending).waitFor({state:'detached'});
 await checkIntake(fallback,'en');
 assert.equal(await fallback.locator('html').getAttribute('lang'),'en');
 await fallback.close();
 // A pack that failed at startup must be retriable in-page: the settings
 // select shows the rendered language (en), so choosing Thai is a real
 // change and reloads the pack instead of stranding the page in English.
 const retry=await browser.newPage({viewport:{width:390,height:844}});
 let aborted=false;
 await retry.route(/\/language\/th-[a-f0-9]+\.js/,async route=>{
  if(!aborted){aborted=true;return route.abort();}
  return route.continue();
 });
 await retry.goto(base+'/intake/?lang=th',{waitUntil:'commit'});
 await retry.locator(pending).waitFor({state:'detached',timeout:9000});
 assert.equal(await retry.locator('html').getAttribute('lang'),'en');
 await retry.locator('[data-settings]').first().click();
 const languageSelect=retry.locator('#setting-language');
 assert.equal(await languageSelect.inputValue(),'en','the select shows the rendered language, not the failed preference');
 await languageSelect.selectOption('th');
 await waitForLanguage(retry,'th');
 await retry.getByRole('heading',{name:translate('Who will you become?','th'),exact:true}).waitFor();
 await retry.close();
 // With a saved life waiting, the overview route rewrite is skipped (the
 // bar action belongs to the saved life); its intake link must still carry
 // an explicit language chosen only in the URL.
 const savedLife=await browser.newPage({viewport:{width:390,height:844}});
 await savedLife.addInitScript(()=>localStorage.setItem('life-course-v2',JSON.stringify({stage:'review',age:10,birth:{place:'Bangkok'}})));
 await savedLife.goto(base+'/start/?lang=th',{waitUntil:'domcontentloaded'});
 await waitForLanguage(savedLife,'th');
 const overviewHref=await savedLife.locator('#overview .actions a.begin').first().getAttribute('href');
 assert.equal(new URL(overviewHref,base).searchParams.get('lang'),'th','overview link carries lang with a saved life: '+overviewHref);
 await savedLife.close();
 // A pack slower than the 4s deadline opens the English entry first, then
 // still lands and re-localises when it arrives — never stranded.
 const slow=await browser.newPage({viewport:{width:390,height:844}});
 await slow.route(/\/language\/th-[a-f0-9]+\.js/,async route=>{await new Promise(resolve=>setTimeout(resolve,5500));await route.continue().catch(()=>{});});
 await slow.goto(base+'/intake/?lang=th',{waitUntil:'commit'});
 await slow.locator(pending).waitFor({state:'detached',timeout:9000});
 assert.equal(await slow.locator('html').getAttribute('lang'),'en','deadline opens English');
 await waitForLanguage(slow,'th');
 await slow.getByRole('heading',{name:translate('Who will you become?','th'),exact:true}).waitFor();
 await slow.close();
 console.log('Five locales at 390, 391 and 1440 px. Delayed and unavailable language packs checked.');
}finally{await browser.close();}
