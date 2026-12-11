import assert from 'node:assert/strict';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4219';
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome'});
try {
 for(const [width,height,lang] of [
  [320,760,'en'],[390,844,'en'],[1024,768,'en'],[1440,900,'en'],
  [390,844,'th'],[1024,768,'th'],[1024,768,'zh-CN'],[1024,768,'ja'],[1024,768,'ko'],
 ]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await page.goto(base+'/start/?lang='+lang,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
  await page.evaluate(()=>document.fonts.ready);
  const links=page.locator('.cover .say .actions > a');
  assert.equal(await links.count(),2);
  for(const link of await links.all()){
   const placement=await link.evaluate(el=>{
    const range=document.createRange();
    range.selectNodeContents(el);
    const parts=[...range.getClientRects()].filter(rect=>rect.width>0);
    const action=el.getBoundingClientRect(), group=el.parentElement.getBoundingClientRect();
    return {
     text:el.textContent.trim(),
     minimum:innerWidth<=720&&el.classList.contains('begin')?44:32,
     height:action.height,
     lines:new Set(parts.map(rect=>Math.round(rect.y))).size,
     fits:action.left>=group.left-1&&action.right<=group.right+1,
     visible:action.top>=0&&action.bottom<=innerHeight+1,
    };
   });
   const label=lang+' '+width+'px '+placement.text;
   assert.equal(placement.lines,1,label+' keeps its label and arrow together');
   assert.ok(placement.fits,label+' stays in the action group');
   assert.ok(placement.visible,label+' stays above the fold');
   assert.ok(placement.height>=placement.minimum,label+' meets its target height');
  }
  await page.close();
 }
} finally {await browser.close();}
