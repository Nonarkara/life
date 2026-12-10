import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {configureLife,newLife,validate} from '../../dist/course/sim.js';
import {SAVE_KEY} from '../../dist/course/save.js';

const base=process.env.BASE||'http://127.0.0.1:4543';
const browser=await chromium.launch({headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
const source="The driver's son is your age and quicker at sums than you are. Your mother has noticed you playing together and has said nothing yet.";
const householdPath=/\/course\/kin-plan\.js(?:\?|$)/;
const koreanPath=/\/language\/ko-[a-f\d]+\.js(?:\?|$)/;
const life=seed=>configureLife(newLife(seed),{birthYear:1975,class:'middle_class',sex:'female'});

async function open(seed){
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const saved=life(seed);
 await context.addInitScript(({key,saved})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(saved));
 },{key:SAVE_KEY,saved});
 return context;
}
async function holdRequest(page,path){
 let release;
 const seen=page.waitForRequest(request=>path.test(request.url()));
 const held=new Promise(resolve=>{release=resolve;});
 await page.route(path,async route=>{
  if(await held)await route.abort();
  else await route.continue();
 });
 return {seen,release};
}
async function copyDialogueOnNavigation(page){
 await page.addInitScript(source=>{
  document.addEventListener('DOMContentLoaded',()=>{
   const dialogue=document.createElement('p');
   dialogue.id='household-probe-line';
   dialogue.textContent=source;
   document.body.append(dialogue);
  },{once:true});
 },source);
}

try{
 const defaultContext=await open(7);
 try{
  assert.equal(life(7).birth.household,'parents');
  const page=await defaultContext.newPage();
  const requests=[];
  page.on('request',request=>{if(householdPath.test(request.url()))requests.push(request.url());});
  await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
  await page.locator('#arrival-choice:visible').click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).progressAge>=6,SAVE_KEY);
  assert.deepEqual(requests,[],'default household begins play without downloading the plan');
 }finally{await defaultContext.close();}

 for(const first of ['language','household']){
  const context=await open(30);
  try{
   assert.equal(life(30).birth.household,'fathers');
   const page=await context.newPage();
   await copyDialogueOnNavigation(page);
   const [kin,ko]=await Promise.all([holdRequest(page,householdPath),holdRequest(page,koreanPath)]);
   await page.goto(base+'/course/?lang=ko',{waitUntil:'domcontentloaded'});
   await Promise.all([kin.seen,ko.seen]);
   const line=page.locator('#household-probe-line');
   if(first==='language'){
    ko.release();
    await line.filter({hasText:'어머니'}).waitFor();
    // A different part of the game may copy this already-localized text into a new node.
    await line.evaluate(node=>node.replaceWith(node.cloneNode(true)));
    const failed=page.waitForEvent('requestfailed',request=>householdPath.test(request.url()));
    kin.release(true);
    await failed;
    await page.unroute(householdPath);
    const retried=page.waitForResponse(response=>response.ok()&&householdPath.test(response.url()));
    await page.locator('#arrival-choice:visible').click();
    const retry=new URL((await retried).url());
    assert.equal(retry.searchParams.get('v'),new URL((await kin.seen).url()).searchParams.get('v'));
    assert.equal(retry.searchParams.get('retry'),'1');
   }else{
    const arrived=page.waitForEvent('requestfinished',request=>householdPath.test(request.url()));
    kin.release();
    await arrived;
    assert.equal(await line.innerText(),source);
    ko.release();
   }
   await line.filter({hasText:'다른 아버지'}).waitFor();
   assert.doesNotMatch(await line.innerText(),/어머니/);
   const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY);
   const saved=await read();
   assert.ok(validate(saved)&&saved.birth.household==='fathers');
   await page.reload({waitUntil:'domcontentloaded'});
   await line.filter({hasText:'다른 아버지'}).waitFor();
   assert.deepEqual(await read(),saved);
  }finally{await context.close();}
 }
}finally{await browser.close();}
