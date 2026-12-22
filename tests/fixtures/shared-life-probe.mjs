// A shared life must open as the same life.
//
// The ending offers "Share this result" and "Copy result". The promise the product
// makes is that the link in that payload reopens the birth the player actually
// lived - not a new draw, not a broken page. scripts/verify-result-sharing.py
// asserts that the deployed bytes match the local ones; it never presses the
// button, so nothing in the release path has ever tested the promise itself.
//
// This probe presses the button, takes whatever the UI actually produced (the
// clipboard when copying works, the manual fallback textarea when it does not),
// opens that link in a browser with empty storage, and requires the same birth.
import assert from 'node:assert/strict';
import {newLife,begin,live,configureLife,validate} from '../../dist/course/sim.js';
import {pendingPivots,applyPivot,openOptions} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';
import {planBucket} from '../../dist/course/bucket-list.js';
import {dealtStops,setStop} from '../../dist/course/life-collection.js';
import {encodeBirth} from '../../dist/course/birthcode.js';
import {SAVE_KEY} from '../../dist/course/save.js';
import {openRecord} from './recap-record.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4543';

// A finished life, built exactly the way ending-dom-probe builds one.
let s=begin(configureLife(newLife(5426),{class:'middle_class',sex:'female',birthYear:1960}));
for(let i=0;i<90&&s.stage!=='recap';i++){
 for(let j=0;j<12;j++){const q=pendingPivots(s)[0];if(!q)break;s=applyPivot(s,q,openOptions(q,s)[0].id);}
 if(s.story?.pending){const e=encounterById(s.story.pending.id);s=resolveEncounter(s,e.options.find(o=>choiceAvailable(s,o)).id,.5);continue;}
 if(s.age>=15){s=planBucket(s,'library',s.age+1);s=setStop(s,dealtStops(s)[0]);}
 s=live(s);
}
assert.equal(validate(s),true,'the fixture life is a valid life');
assert.equal(s.stage,'recap','the fixture life reached its ending');
const code=encodeBirth(s);
assert.ok(code,'the fixture life encodes to a birth code');

const browser=await chromium.launch({headless:true,channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
try{
 // --- the player, at the ending, pressing Copy -----------------------------
 const context=await browser.newContext({viewport:{width:1024,height:900},serviceWorkers:'block',permissions:['clipboard-read','clipboard-write']});
 const errors=[];
 try{
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(state=>{
   localStorage.setItem('life-course-v2',JSON.stringify(state));
   localStorage.setItem('life-preferences-v1',JSON.stringify({language:'en',size:'standard',motion:false}));
  },s);
  await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#recap')?.dataset.language==='en');
  await openRecord(page);

  const share=page.locator('.ending-share');
  await share.waitFor();
  // The card tools carry their own status line, so every locator here is a
  // direct child of the share section and cannot borrow it.
  const preview=(await page.locator('.ending-share > p.fine').first().innerText()).trim();
  assert.ok(preview.length>0,'the ending shows the words that will be shared');

  const copy=page.getByRole('button',{name:'Copy result',exact:true});
  await copy.click();
  const status=page.locator('.ending-share > p.fine[role="status"]');
  await status.waitFor();
  await page.waitForFunction(()=>{
   const el=document.querySelector('.ending-share > p.fine[role="status"]');
   return el&&!el.hidden&&!/^Preparing/.test(el.textContent);
  });
  const said=(await status.innerText()).trim();

  // Whatever path the UI took, the player must end up holding a link.
  let payload='';
  if(/^Copied/.test(said)){
   payload=await page.evaluate(()=>navigator.clipboard.readText());
  }else{
   const manual=page.locator('.ending-share > textarea');
   await manual.waitFor({state:'visible'});
   payload=await manual.inputValue();
  }
  const match=/(\/intake\/\?birth=[^\s]+)/.exec(payload);
  assert.ok(match,'the share payload carries an intake link, not just words: '+JSON.stringify({said,payload}));
  assert.ok(payload.includes(String(s.age)),'the shared words name the age reached');

  // --- a stranger, opening that link in an empty browser --------------------
  const fresh=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  try{
   const page2=await fresh.newPage();
   const errors2=[];
   page2.on('pageerror',error=>errors2.push(error.message));
   await page2.goto(base+match[1],{waitUntil:'domcontentloaded'});
   await page2.locator('#birth-card[open] #birth-begin').waitFor();
   await page2.locator('#birth-card[open] #birth-begin').tap();
   await page2.waitForURL('**/course/**',{waitUntil:'domcontentloaded'});
   const drawn=await page2.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY);
   assert.equal(encodeBirth(drawn),code,'the shared link reopens the same birth');
   // The link carries more than a birth: `them` is the sharer's age at death,
   // their three measures and every pivot choice they made. If that is dropped
   // in transit the stranger silently loses the whole point of the link.
   const road=await page2.evaluate(()=>{
    try{return JSON.parse(localStorage.getItem('life-them'));}catch{return null;}
   });
   assert.ok(road,'the stranger keeps the road the sharer took');
   assert.equal(road.code,code,'the road belongs to this birth');
   assert.match(road.them,/^\d+\.\d+\.\d+\.\d+\./,'the road carries an age, three measures and the choices');
   assert.ok(road.them.includes('child-sponsor')||road.them.includes(':'),'the road names the choices made');
   assert.deepEqual(errors2,[],'the shared link opens without errors');
   console.log(JSON.stringify({shared:match[1].slice(0,60)+'…',path:said,preview:preview.slice(0,60),birth:code,road:road.them.slice(0,80),sameBirth:true}));
  }finally{await fresh.close();}

  assert.deepEqual(errors,[],'the ending raised no errors while sharing');
 }finally{await context.close();}
}finally{await browser.close();}
