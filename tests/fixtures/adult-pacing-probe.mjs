// Follow the reported birth through the ordinary chapter controls.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { SAVE_KEY } from '../../dist/course/save.js';
import { openRecord } from './recap-record.mjs';

const base = process.env.BASE ?? 'http://127.0.0.1:4219';
const browserType = process.env.PACING_ENGINE === 'webkit' ? webkit : chromium;
const browser = await browserType.launch(browserType === chromium
  ? { channel: process.env.LIFE_BROWSER_CHANNEL || 'chrome' } : {});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 }, hasTouch: true,
  reducedMotion: 'reduce', serviceWorkers: 'block',
});
const errors = [];
const decisions = [];
const motion = [];
const checkMotion = process.env.PACING_MOTION === '1';
if (checkMotion) {
  await page.addInitScript(() => {
    window.worldPaints = 0;
    const clear = WebGL2RenderingContext.prototype.clear;
    WebGL2RenderingContext.prototype.clear = function (...args) {
      if (this.canvas.classList.contains('world-renderer')) window.worldPaints++;
      return clear.apply(this, args);
    };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (this.canvas.id === 'world') window.worldPaints++;
      return draw.apply(this, args);
    };
  });
}
async function sampleWorld(age) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const camera of ['follow', 'district']) {
    await page.locator('#world-view').selectOption(camera);
    const start = await page.evaluate(() => window.worldPaints);
    await page.locator('.transport-play:enabled').click();
    await page.waitForFunction(start => window.worldPaints >= start + 12, start);
    const renderer = await page.locator('canvas.world-renderer:visible').count() ? 'WebGL' : 'Canvas';
    motion.push({ age, camera, renderer, paints: await page.evaluate(start => window.worldPaints - start, start) });
    await page.locator('.transport-pause:enabled').click();
  }
  await page.locator('#world-view').selectOption('follow');
  await page.emulateMedia({ reducedMotion: 'reduce' });
}
page.on('pageerror', error => errors.push(error.message));
const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
const dialog = page.locator('.decision-dialog[open]');
try {
  await page.goto(base + '/intake/?birth=1kspxh-fl55-13123-tg&lang=en', { waitUntil: 'domcontentloaded' });
  await page.locator('#birth-card[open] #birth-begin').click();
  await page.locator('#arrival-choice:visible').click();
  for (let step = 0; step < 240; step++) {
    const life = await read();
    if (life.stage === 'recap') break;
    const next = dialog.locator('#chapter-story-continue:visible,#year-event-continue:visible,#decision-continue:visible,#child-continue:visible').first();
    if (await next.count()) {
      await next.click();
      continue;
    }
    const pager = dialog.locator('.decision-pager:visible');
    if (await pager.count() && await dialog.getAttribute('data-reading-stage') === 'context') {
      await pager.click();
      continue;
    }
    const options = dialog.locator('.pivot-option:visible:enabled,.encounter-choice:visible:enabled');
    if (await options.count()) {
      const title = await dialog.locator('#title,#pivot-title,#child-title').first().innerText();
      decisions.push({ age: life.age, title });
      await options.first().click();
      continue;
    }
    const plan = page.locator('.chapter-choice:visible').first();
    if (await plan.count()) {
      if (checkMotion && [20, 40, 65].includes(life.age)) await sampleWorld(life.age);
      if (life.age === 40) {
        const queue = decisions.filter(item => item.age === 40);
        console.log(JSON.stringify({ queue }));
        assert.ok(queue.some(item => item.title.includes('Your mother is ill')), 'the family decision survives');
        if (!process.env.PACING_OBSERVE_BASELINE) {
          assert.ok(queue.length <= 2, 'at most two required decisions before age-40 planning');
          assert.ok(await page.locator('#career-offer').isVisible(), 'the routine job is available in Plan');
        }
      }
      await plan.click();
      await page.locator('#commit:visible:enabled').click();
      continue;
    }
    const stepJourney = page.locator('#next-moment:visible');
    if (await stepJourney.count()) {
      await stepJourney.click();
      continue;
    }
    await page.locator('.decision-dialog[open],.chapter-choice:visible,#next-moment:visible,.ending-verdict:visible').first().waitFor();
  }
  assert.ok(decisions.some(item => item.age === 40));
  const ending = await read();
  assert.equal(ending.stage, 'recap');
  if (!process.env.PACING_OBSERVE_BASELINE) {
    const pivots = ending.history.flatMap(review => review.pivots ?? []);
    assert.ok(!pivots.some(record => /^(mkt|lg)-/.test(record.pivot)), 'ordinary play opens neither stock offers nor football');
  }
  await openRecord(page);
  const card = page.locator('.life-card-tools summary');
  await card.click();
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.mouse.move(250, 400);
  await page.mouse.wheel(0, 2400);
  await page.waitForFunction(() => {
    const scroller = document.scrollingElement;
    return scroller.scrollTop > 100;
  });
  await page.locator('.life-card-tools').getByRole('button', { name: 'Download card', exact: true }).scrollIntoViewIfNeeded();
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ending: (await read()).age, decisions, motion }));
} finally {
  await browser.close();
}
