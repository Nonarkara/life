import assert from 'node:assert/strict';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:48573';
const canvasOnly=process.env.INTERIOR_CANVAS_ONLY==='1';
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome',headless:true,args:canvasOnly?['--disable-webgl']:[]});
try{
 for(const width of canvasOnly?[390]:[390,1024,1440]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.stack??error.message));
  await page.addInitScript(()=>addEventListener('life-first-frame',()=>{window.interiorReady=true;}));
  await page.goto(base+'/study/interiors.html',{waitUntil:'domcontentloaded'});
  await page.getByText('Walking home',{exact:true}).waitFor();
  await page.locator('#moment').selectOption({label:'Family breakfast'});
  await page.getByText('Breakfast at home',{exact:true}).waitFor();
  await page.waitForFunction(()=>window.interiorReady===true);
  const plan=page.locator('#plan');
  const cutaway=page.locator(canvasOnly?'#interior-world:visible':'.cutaway .world-renderer:visible');
  await cutaway.waitFor();
  const homeView=await cutaway.screenshot();
  const home=await plan.screenshot();
  await page.locator('#building').selectOption('school');
  await page.locator('#moment').selectOption({label:'At the desk'});
  await page.getByText('At school',{exact:true}).waitFor();
  assert.ok(!home.equals(await plan.screenshot()));
  assert.ok(!homeView.equals(await cutaway.screenshot()));
  await page.locator('#zone').selectOption({label:'School desk'});
  assert.match(await plan.getAttribute('aria-label'),/School desk/);
  await page.locator('#zoom').click();
  assert.equal(await page.locator('#zoom').getAttribute('aria-pressed'),'true');
  assert.ok(await page.locator('main').evaluate(main=>main.scrollWidth<=main.clientWidth+1));
  assert.equal(await page.evaluate(()=>localStorage.getItem('life-course-v2')),null);
  assert.deepEqual(errors,[]);
  if(process.env.INTERIOR_SHOTS)await page.screenshot({path:process.env.INTERIOR_SHOTS+'-'+width+'.png'});
  await page.close();
 }
}finally{await browser.close();}
