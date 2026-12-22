import assert from 'node:assert/strict';
import {begin,configureLife,newLife} from '../../dist/course/sim.js';
import {encodeBirth} from '../../dist/course/birthcode.js';
import {SAVE_KEY,BACKUP_KEY} from '../../dist/course/save.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4543';
const browser=await (process.env.LIFE_WEBKIT==='1'?webkit.launch():chromium.launch({headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'}));
const original=begin(configureLife(newLife(29),{birthYear:1981,class:'middle_class',sex:'female'}));
const replacement=configureLife(newLife(31),{birthYear:1975,class:'working_class',sex:'male'});
const replacementCode=encodeBirth(replacement);
try{
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 await context.addInitScript(({key,original})=>{
  if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(original));
 },{key:SAVE_KEY,original});
 const stale=await context.newPage(),writer=await context.newPage();
 const read=page=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
 await stale.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 await stale.locator('#load-state').waitFor({state:'detached'});
 await writer.goto(base+'/intake/?birth='+replacementCode,{waitUntil:'domcontentloaded'});
 await writer.locator('#birth-card[open] #birth-begin').click();
 await writer.waitForURL('**/course/',{waitUntil:'domcontentloaded'});
 await writer.locator('#load-state').waitFor({state:'detached'});
 const active=JSON.parse(await read(writer));
 assert.equal(encodeBirth(active),replacementCode);
 const archived=await writer.evaluate(()=>JSON.parse(localStorage.getItem('life-turning-points-v1')).find(entry=>entry.scene.startsWith('resume-')));
 assert.equal(encodeBirth(archived.state),encodeBirth(original));
 await stale.evaluate(()=>window.dispatchEvent(new Event('life-preferences')));
 await stale.locator('body>header>#save-status:visible').waitFor();
 assert.match(await stale.locator('#save-status').textContent(),/another tab/);
 assert.equal(encodeBirth(JSON.parse(await read(stale))),replacementCode);
 await writer.goto(base+'/course/?turning='+encodeURIComponent(archived.id),{waitUntil:'domcontentloaded'});
 await writer.locator('#load-state').waitFor({state:'detached'});
 assert.equal(encodeBirth(JSON.parse(await read(writer))),encodeBirth(original));
 await context.close();

 const corrupt=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 await corrupt.addInitScript(({save,backup})=>{
  localStorage.setItem(save,'{bad original');
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(key===backup)throw new DOMException('test quota','QuotaExceededError');
   return set.call(this,key,value);
  };
 },{save:SAVE_KEY,backup:BACKUP_KEY});
 await corrupt.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 await corrupt.locator('#load-state').waitFor({state:'detached'});
 assert.equal(await read(corrupt),'{bad original');
 assert.equal(await corrupt.evaluate(key=>localStorage.getItem(key),BACKUP_KEY),null);
 await corrupt.locator('body>header>#save-status:visible').waitFor();
 assert.match(await corrupt.locator('#save-status').textContent(),/original save is still/);
 await corrupt.close();

 // A failure while reading the property itself used to abort the language module.
 for(const fault of ['getter','read']){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',entry=>{if(entry.type()==='error'&&entry.text().includes('Life2.0 could not open'))errors.push(entry.text());});
  await page.addInitScript(fault=>{
   const deny=()=>{throw new DOMException('test denied','SecurityError');};
   if(fault==='getter')Object.defineProperty(window,'localStorage',{get:deny});
   else Storage.prototype.getItem=deny;
  },fault);
  if(fault==='getter')await page.route(/\/population\.js(?:\?|$)/,route=>route.abort());
  await page.goto(base+'/course/?lang=en',{waitUntil:'domcontentloaded'});
  await page.locator('#load-state').waitFor({state:'detached',timeout:12_000});
  const skip=page.locator('#arrival-choice:visible,#skip-child-tutorial:visible').first();
  const answer=page.locator('.decision-dialog[open] .pivot-option:enabled').first();
  await skip.or(answer).first().waitFor();
  if(await skip.isVisible())await skip.tap({timeout:3000}).catch(error=>{if(error.name!=='TimeoutError')throw error;});
  await answer.tap();
  await page.locator('#child-continue:visible').tap();
  await page.waitForFunction(()=>Number(document.querySelector('#age-track').getAttribute('aria-valuenow'))>=7);
  assert.match(await page.locator('#save-status').textContent(),/could not save/);
  assert.deepEqual(errors,[]);
  await page.close();
 }

 const branch=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 const points='life-checkpoints-v1';
 await branch.addInitScript(({key,original,points})=>{
  if(!localStorage.getItem(key)){
   localStorage.setItem(key,JSON.stringify(original));
   localStorage.setItem(points,JSON.stringify({seed:original.seed,backs:0,points:{20:{...original,age:20}}}));
  }
  const set=Storage.prototype.setItem;
  window.saveFault='quota';
  window.checkpointWrites=0;
  Storage.prototype.setItem=function(k,v){
   if(k===points)window.checkpointWrites++;
   if(k===key&&window.saveFault)throw new DOMException('test quota','QuotaExceededError');
   return set.call(this,k,v);
  };
  const remove=Storage.prototype.removeItem;
  Storage.prototype.removeItem=function(k){
   if(k===points)window.checkpointWrites++;
   return remove.call(this,k);
  };
 },{key:SAVE_KEY,original,points});
 await branch.goto(base+'/course/?lang=en',{waitUntil:'domcontentloaded'});
 await branch.locator('#load-state').waitFor({state:'detached'});
 const prior=await read(branch);
 const fork={...JSON.parse(prior),cash:original.cash+123};
 const chooseFork=()=>branch.evaluate(detail=>document.dispatchEvent(new CustomEvent('life-branch',{detail})),fork);
 const checkpoints=()=>branch.evaluate(key=>localStorage.getItem(key),points);
 const before=await checkpoints();
 await chooseFork();
 assert.equal(await read(branch),prior);
 assert.equal(await checkpoints(),before);
 assert.match(await branch.locator('#save-status').textContent(),/could not save/);
 assert.equal(await branch.evaluate(()=>window.checkpointWrites),0);
 await chooseFork();
 assert.equal(await read(branch),prior);
 assert.equal(await checkpoints(),before);
 await branch.evaluate(()=>{window.saveFault=null;});
 await chooseFork();
 // The earlier record stays intact. The active save owns the timeline boundary.
 assert.equal(await checkpoints(),before);
 const branched=JSON.parse(await read(branch));
 assert.equal(branched.checkpointBranch.age,fork.age);
 assert.equal(branched.checkpointBranch.backs,0);
 assert.equal(await branch.evaluate(()=>window.checkpointWrites),0);
 assert.equal(JSON.parse(await read(branch)).cash,fork.cash);
 await branch.reload({waitUntil:'domcontentloaded'});
 await branch.locator('#load-state').waitFor({state:'detached'});
 assert.equal(JSON.parse(await read(branch)).cash,fork.cash);
 // The cutoff itself, not just its fields in the save: after reload the
 // abandoned review at 20 is not offered back, even to a reader aged past it.
 const agesAfterReload=await branch.evaluate(async key=>{
  const m=await import('/course/checkpoints.js');
  const saved=JSON.parse(localStorage.getItem(key));
  return m.pointAges(localStorage,{...saved,age:25,stage:'review'});
 },SAVE_KEY);
 assert.ok(!agesAfterReload.includes(20),'abandoned review stays unavailable after reload: '+agesAfterReload);
 await branch.close();
}finally{await browser.close();}
