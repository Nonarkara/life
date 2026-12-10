// Exercise the built pilot against a fresh preview server (BASE defaults to :4219).
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({
  headless:true,
  ...(process.env.LIFE_BROWSER_CHANNEL ? {channel:process.env.LIFE_BROWSER_CHANNEL} : {})
});
const base = process.env.BASE || 'http://127.0.0.1:4219';
const url = new URL('/study/pixel-chapter.html',base);
const shots = process.env.PIXEL_SHOTS;
const key = 'life-pixel-chapter-v1';
const courseKey = 'life-course-v2';

try {
  const page = await browser.newPage({
    viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  const localFailures = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('requestfailed',request=>{
    if (new URL(request.url()).origin===url.origin && request.failure()?.errorText!=='net::ERR_ABORTED') {
      localFailures.push(request.url());
    }
  });
  const snapshot = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const getButton = name => page.getByRole('button',{name,exact:true});
  const screenshot = async name => {
    if (!shots) return;
    await mkdir(shots,{recursive:true});
    await page.screenshot({path:join(shots,name+'.png')});
  };

  const response = await page.goto(url.href,{waitUntil:'domcontentloaded'});
  assert.ok(response.ok());
  assert.match(await page.locator('meta[name="life-build"]').getAttribute('content'),/^[a-f0-9]{12}$/);
  await getButton('Motorbike').waitFor();
  await page.evaluate(k=>localStorage.setItem(k,'course-save-sentinel'),courseKey);

  const geometry = [];
  for (const [width,height] of [[320,844],[390,844],[768,900],[1024,900],[1440,900]]) {
    await page.setViewportSize({width,height});
    const box = await page.evaluate(()=>{
      const canvas = document.querySelector('canvas').getBoundingClientRect();
      return {
        canvasWidth:Math.round(canvas.width),
        canvasHeight:Math.round(canvas.height),
        controlsHeight:Math.round(document.querySelector('.scene-tools').getBoundingClientRect().height),
        actionsBottom:Math.round(document.querySelector('#chapter-actions').getBoundingClientRect().bottom),
        overflow:document.documentElement.scrollWidth>innerWidth
      };
    });
    assert.equal(box.overflow,false,`opening overflows at ${width}px`);
    assert.ok(box.actionsBottom<=height,`the initial destinations are below the fold at ${width}px`);
    assert.ok(box.controlsHeight<=(width===320 ? 106 : 64),`movement controls exceed their space at ${width}px`);
    geometry.push({width,height,...box});
    await screenshot('opening-'+width);
  }

  await page.setViewportSize({width:390,height:844});
  const directions = [
    ['Walk down','south',[49,100]],['Walk left','west',[45,100]],
    ['Walk up','north',[45,96]],['Walk right','east',[49,96]]
  ];
  let prior = await page.locator('canvas').evaluate(canvas=>canvas.toDataURL());
  for (const [button,direction,position] of directions) {
    await getButton(button).tap();
    const {actor} = await snapshot();
    assert.deepEqual([actor.x,actor.y],position);
    assert.equal(actor.direction,direction);
    const now = await page.locator('canvas').evaluate(canvas=>canvas.toDataURL());
    assert.notEqual(now,prior,`the frame did not change when moving ${direction}`);
    prior = now;
  }

  await page.locator('h1').click();
  for (let steps=0;steps<12;steps++) await page.keyboard.press('ArrowRight');
  await getButton('Look closer · Motorbike').waitFor();
  await page.keyboard.press('Enter');
  assert.equal(await getButton('Wait and work through it').evaluate(el=>document.activeElement===el),true);
  await page.keyboard.press('Enter');
  await page.getByText('The pain went quiet.',{exact:true}).waitFor();
  assert.match(await page.locator('.effects').innerText(),/Health\s+[-−]12\s+Wellbeing\s+[-−]4/);
  assert.equal((await snapshot()).choice,'wait');
  await screenshot('wait-now-390');

  await getButton('Five years later').tap();
  await page.getByText('It went quiet, and it came back worse two years later.',{exact:true}).waitFor();
  assert.equal(await page.locator('#date').innerText(),'2000');
  await page.getByText('The daily man',{exact:true}).waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByText('The daily man',{exact:true}).waitFor();
  assert.equal((await snapshot()).advanced,true);
  await screenshot('wait-later-390');

  await getButton('Replay chapter').tap();
  assert.equal((await snapshot()).choice,null);
  assert.equal(await page.locator('#date').innerText(),'1995');
  await getButton('Private clinic').tap();
  await getButton('Sell the motorbike and pay').tap();
  await page.getByText('They fixed it.',{exact:true}).waitFor();
  assert.match(await page.locator('.effects').innerText(),/Cash\s+[-−]20,000 ฿\s+Health\s+\+4\s+Wellbeing\s+[-−]6/);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByText('They fixed it.',{exact:true}).waitFor();
  assert.equal((await snapshot()).choice,'sell');
  await screenshot('sell-now-390');
  await getButton('Five years later').tap();
  await page.getByText('You walked to jobs for a year, and there were fewer jobs within walking distance.',{exact:true}).waitFor();
  await screenshot('sell-later-390');

  for (const lang of ['th','zh-CN','ja','ko']) {
    await page.goto(url.href+'?lang='+lang,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    assert.notEqual(await page.locator('h1').innerText(),'The motorbike or the hospital');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await page.evaluate(()=>localStorage.setItem('life-preferences-v1',JSON.stringify({language:'en',size:'extra'})));
  await page.setViewportSize({width:320,height:844});
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await getButton('Replay chapter').tap();
  assert.equal(await page.locator('html').getAttribute('data-text-size'),'extra');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),courseKey),'course-save-sentinel');
  assert.deepEqual(errors,[]);
  assert.deepEqual(localFailures,[]);
  console.log(JSON.stringify({branches:['wait','sell'],savedReload:true,replay:true,keyboard:true,touch:true,geometry},null,2));
} finally {
  await browser.close();
}
