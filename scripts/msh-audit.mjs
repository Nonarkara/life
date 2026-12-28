// MSH audit on rendered pixels — the geometry half of the release gate.
//
//   node scripts/msh-audit.mjs <outdir> [stages]   BASE=http://localhost:4220 UI_LANG=th SIZES=390x844,1024x768
//   node scripts/msh-audit.mjs --check <geometry.json>   re-applies the budgets to saved measurements
//
// The budgets live in `scripts/lib/gate-budgets.mjs` and the measurement in
// `scripts/lib/page-measure.mjs`, both shared with `audit-product.mjs`. Two
// instruments that answer the same question two ways are how a page passes
// one gate and fails another.
import { createServer } from 'node:http';
import fs from 'node:fs';
import { readFile, stat, realpath } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHROME_BANDS, DENSE, BOX_FIT, VIEWPORTS, LANGUAGES, readBaseline, loadWaivers, PRIMARY_ACTION } from './lib/gate-budgets.mjs';
import { measureSource } from './lib/page-measure.mjs';
import { classify } from './lib/gate-rules.mjs';
import { rankSource, pixelSource, classifyBoarding } from './lib/boarding-pass.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MEASURE_OPTS = { bands: CHROME_BANDS, dense: DENSE, maxBoxWidth: BOX_FIT.maxWidth, maxBoxHeight: BOX_FIT.maxHeight, primarySource: PRIMARY_ACTION.source };

// ---------------------------------------------------------------- -- check mode
// Re-apply the budgets to measurements that were taken earlier. This is the
// mode a reviewer runs to ask "does the saved evidence still pass?" — it must
// be able to fail, or it is decoration.
if (process.argv[2] === '--check') {
  try {
    const saved = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
    // The baseline that belongs to this evidence sits beside it.
    const baseline = readBaseline(dirname(resolve(process.argv[3])));
    const waivers = loadWaivers();
    const rows = saved.measurements || saved;
    const all = [];
    for (const [key, m] of Object.entries(rows)) {
      // The same ratchet key the run used: the SURFACE (stage-width). A check
      // that re-applies the budgets with a different key is not a check of
      // that run — it is a weaker instrument that happens to share a file.
      const { findings, waived } = classify(m, m.vw, baseline, waivers, key);
      findings.push(...classifyBoarding(m.boarding, m.vw));
      for (const f of findings) all.push(`${key}: ${f.severity} · ${f.rule} — ${f.what}${f.evidence ? '  ' + f.evidence : ''}`);
      for (const f of waived) all.push(`${key}: waived · ${f.rule} — ${f.what}`);
    }
    const blocking = all.filter(l => l.includes(' high · ') || l.includes(' medium · '));
    console.log(all.join('\n') || 'BUDGETS_PASS');
    console.log(`${blocking.length} blocking, ${all.length - blocking.length} advisory`);
    process.exit(blocking.length ? 1 : 0);
  } catch (error) {
    console.error('msh-audit --check failed: ' + (error?.message ?? error));
    process.exit(1);
  }
}

// ---------------------------------------------------------------- -- self-host
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = process.argv[2] || 'review/msh-geometry';
fs.mkdirSync(out, { recursive: true });
const only = process.argv.slice(3).find(a => !a.startsWith('-'));
const UI = process.env.UI_LANG ?? 'en';
const SIZES = process.env.SIZES ? process.env.SIZES.split(',').map(s => s.split('x').map(Number)) : VIEWPORTS;

// The build renames out/, so a preview server started before the build keeps
// serving the previous directory: measure what is on disk, and prove it.
const stamp = await readFile(join(ROOT, 'out', 'build.json'), 'utf8').catch(() => { throw new Error('out/build.json is missing — run npm run build first'); });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.txt': 'text/plain' };
const fileCache = new Map();
async function serveAsset(root, p) {
  let hit = fileCache.get(p);
  if (hit) return hit;
  let f = resolve(root, '.' + p);
  if (f !== root && !f.startsWith(root + sep)) throw new Error('Outside preview');
  if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
  f = await realpath(f);
  if (!f.startsWith(root + sep)) throw new Error('Outside preview');
  hit = { type: TYPES[extname(f)] ?? 'application/octet-stream', body: await readFile(f) };
  fileCache.set(p, hit);
  return hit;
}
let server = null, BASE = process.env.BASE ?? null;
if (!BASE) {
  const OUT = await realpath(join(ROOT, 'out'));
  server = createServer(async (req, res) => { try { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const { type, body } = await serveAsset(OUT, p); res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); } catch { res.writeHead(404); res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  BASE = 'http://127.0.0.1:' + server.address().port;
  const served = await fetch(BASE + '/build.json', { signal: AbortSignal.timeout(10_000) });
  if (!served.ok || JSON.parse(await served.text()).build !== JSON.parse(stamp).build) throw new Error('the served build is not the build on disk — refusing to measure a stale tree');
  console.log('Self-hosting out/ at ' + BASE + ' · build ' + JSON.parse(stamp).build);
} else {
  try { await fetch(BASE, { signal: AbortSignal.timeout(10_000) }); }
  catch (error) { throw new Error('the audited base does not answer: ' + BASE + ' (' + (error?.message ?? error) + ')'); }
}

// ---------------------------------------------------------------- -- the state builder
const build = async (page, stage) => page.evaluate(async stage => {
  const v = new URL(document.querySelector('script[src*=boot]').src).search; const I = m => import('/course/' + m + '.js' + v);
  const [{ newLife, begin, live }, { encounterById, resolveEncounter }, { choiceAvailable }, { pendingPivots, applyPivot, openOptions }] = await Promise.all(['sim', 'encounters', 'finance', 'pivots'].map(I));
  if (stage.startsWith('real')) { const { configureLife } = await I('sim'), age = +stage.slice(4); let s = begin(configureLife(newLife(77), { class: 'working_class', region: 'samut-prakan', birthYear: 1975, moves: null }));
    for (let i = 0; i < 160 && s.stage === 'review'; i++) { const p = pendingPivots(s)[0]; if (p) { const o = openOptions(p, s)[0]; if (o) { s = applyPivot(s, p, o.id); continue; } } const e = encounterById(s.story.pending?.id); if (e) { s = resolveEncounter(s, e.options.find(o => choiceAvailable(s, o)).id, .2); continue; } if (s.age === age) return s; s = live(s); } return s; }
  const seed = 11 * 7919; let s = newLife(seed);
  if (stage === 'childhood') return { ...s, progressAge: 6.05, childhood: { origin: { cash: s.cash, health: s.health, wellbeing: s.wellbeing }, choices: [], startsAt: 6 } };
  if (stage === 'birth') return { ...s, progressAge: 2.5 };
  s = begin(s);
  const target = { review15: 15, review40: 40, question: 20, encounter: 25 }[stage] ?? 99;
  while (s.stage === 'review' && s.age < target) { s = live(s); if (s.stage !== 'review') break; if (s.age >= target && stage !== 'review15' && stage !== 'review40') break; for (const p of pendingPivots(s)) { if (stage === 'question' && s.age >= target) break; const o = openOptions(p, s)[0]; if (o) s = applyPivot(s, p, o.id); } const ps = s.story?.pending; if (ps && !(stage === 'encounter' && s.age >= target)) { s = resolveEncounter(s, encounterById(ps.id).options.find(o => choiceAvailable(s, o)).id, .2); } }
  if (stage === 'encounter') { if (!s.story.pending) { let g = 0; while (!s.story.pending && g++ < 8 && s.stage === 'review') { for (const p of pendingPivots(s)) { const o = openOptions(p, s)[0]; if (o) s = applyPivot(s, p, o.id); } s = live(s); } } for (const p of pendingPivots(s)) { const o = openOptions(p, s)[0]; if (o) s = applyPivot(s, p, o.id); } }
  if (stage === 'review15' || stage === 'review40') { for (const p of pendingPivots(s)) { const o = openOptions(p, s)[0]; if (o) s = applyPivot(s, p, o.id); } if (s.story?.pending) s = resolveEncounter(s, encounterById(s.story.pending.id).options.find(o => choiceAvailable(s, o)).id, .2); }
  if (stage === 'question' && s.story?.pending) s = { ...s, story: { ...s.story, pending: null } };
  return s;
}, stage);

// ---------------------------------------------------------------- -- the run
const GPU_ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan,Metal'];
const SOFT_ARGS = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'];
// 'real10' and 'real45' are lives with a birth year, a place and a class: what a player actually sees.
// The older fixtures have none, and for a month this sweep passed plan screens no player ever meets.
const stages = ['landing', 'intake', 'birth', 'childhood', 'review15', 'question', 'encounter', 'review40', 'real10', 'real45', 'recap', 'record'];
// THE LANGUAGES THIS PRODUCT SHIPS.
//
// A sweep that reads one language and calls the result a verdict is a verdict
// about nothing in particular: Thai, Chinese, Japanese and Korean lay out
// differently, and the same geometry can be slop in one and clean in another.
// The Chinese sweep found a 312px void under the landing page and a 31px tap
// target on the recap that the English sweep could not see at all.
//
// UI_LANG narrows the sweep to one language, for a quick look.
const LANGS = (process.env.UI_LANG ?? LANGUAGES.join(',')).split(',').map(s => s.trim()).filter(Boolean);
const summaries = [];
let code = 1;
try {
  const b = await chromium.launch({ args: process.env.MSH_GL === 'swiftshader' ? SOFT_ARGS : GPU_ARGS });
  let renderer = 'unknown', software = false;
  const rendererOf = async page => await page.evaluate(() => { const c = document.querySelector('canvas'); if (!c) return 'no canvas'; const gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return 'no webgl'; const ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
  // The course route is 4.3 MB decoded over 24 requests and builds a three.js
  // world. Under a loaded machine its `load` event can outrun Playwright's
  // default 30 s, and the whole sweep then fails on a page that is fine — a
  // gate that fails when nothing is wrong trains people to re-run until it
  // passes. So: a longer budget, and one retry, but only for a timeout.
  // A page that refuses or 404s still fails on the first try, and a page that
  // never loads still throws after the second.
  const NAV_TIMEOUT = 90_000, NAV_TRIES = 2;
  let navRetries = 0;
  const go = async (page, url) => {
    let last;
    for (let attempt = 1; attempt <= NAV_TRIES; attempt++) {
      try {
        const r = await page.goto(url, { timeout: NAV_TIMEOUT, waitUntil: 'load' });
        if (!r || !r.ok()) throw new Error('the page did not load: ' + url + ' (' + (r ? r.status() : 'no response') + ')');
        return r;
      } catch (error) {
        last = error;
        const timedOut = /timeout/i.test(String(error?.message ?? error));
        if (!timedOut || attempt === NAV_TRIES) break;
        navRetries++;
        console.log('  navigation timed out after ' + (NAV_TIMEOUT / 1000) + 's, retrying once: ' + url);
      }
    }
    throw last;
  };
  const fontCache = new Map();
  const attachFontCache = ctx => ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, async route => {
    const url = route.request().url();
    if (!fontCache.has(url)) {
      fontCache.set(url, (async () => {
        try {
          const res = await route.fetch({ timeout: 8000 });
          const ct = res.headers()['content-type'] || 'application/octet-stream';
          return { status: res.status(), contentType: ct, headers: { 'access-control-allow-origin': '*' }, body: await res.body() };
        } catch {
          return null;
        }
      })());
    }
    const hit = await fontCache.get(url);
    if (hit) await route.fulfill(hit);
    else await route.abort();
  });
  for (const lang of LANGS) {
   const langOut = join(out, lang);
   fs.mkdirSync(langOut, { recursive: true });
   const res = {};
   // Three screens at a time: more would starve the 3D view of the time it needs to settle.
   const queue = stages.filter(stage => !only || only.split(',').includes(stage)), wanted = [...queue];
   await Promise.all(Array.from({ length: 3 }, async () => { for (let stage; (stage = queue.shift());) {
    // The widths do not depend on each other, so they are read side by side.
    await Promise.all(SIZES.map(async ([w, h]) => {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await attachFontCache(ctx);
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
      await page.addInitScript(language => { try { localStorage.setItem('life-preferences-v1', JSON.stringify({ language, size: 'normal', motion: false, stage: 'painted', v: 2 })); } catch { } }, lang);
      if (stage === 'landing') await go(page, BASE + '/start/');
      else if (stage === 'intake') await go(page, BASE + '/intake/');
      else {
        await go(page, BASE + '/course/'); await page.waitForTimeout(600);
        let st;
        if (stage === 'recap' || stage === 'record') st = await page.evaluate(async () => { const v = new URL(document.querySelector('script[src*=boot]').src).search; const I = m => import('/course/' + m + '.js' + v); const [{ newLife, begin, live }, { encounterById, resolveEncounter }, { choiceAvailable }, { pendingPivots, applyPivot, openOptions }] = await Promise.all(['sim', 'encounters', 'finance', 'pivots'].map(I)); let s = begin(newLife(3 * 7919)); while (s.stage === 'review' && s.age < 80) { s = live(s); if (s.stage !== 'review') break; for (const p of pendingPivots(s)) { const os = openOptions(p, s); const o = os[3 % os.length]; if (o) s = applyPivot(s, p, o.id); } const ps = s.story?.pending; if (ps) { const os = encounterById(ps.id).options.filter(o => choiceAvailable(s, o)); s = resolveEncounter(s, os[3 % os.length].id, .2); } } return s; });
        else st = await build(page, stage);
        await page.evaluate(s => localStorage.setItem('life-course-v2', JSON.stringify(s)), st);
        await go(page, BASE + '/course/'); await page.waitForTimeout(stage === 'birth' || stage === 'childhood' ? 2500 : 2000);
      }
      if (stage === 'record') await page.click('#ending-world-close').catch(() => {});
      await page.waitForTimeout(800);
      // Course pages hold a waiting drawing, then dissolve it into the town.
      // A fixed timeout can screenshot that placeholder or the dissolve, and
      // the boarding pass then reads contrast and empty space off a frame the
      // player is not being asked to judge. Wait until the town is on screen.
      if (stage !== 'landing' && stage !== 'intake' && stage !== 'record') {
        try {
          await page.waitForFunction(() => {
            if (document.querySelector('#load-state')) return false;
            if (document.body.classList.contains('drawing-town')) return false;
            if (document.querySelector('.waiting-drawing')) return false;
            return [...document.querySelectorAll('canvas.world-renderer, canvas#world')]
              .some(canvas => canvas.clientWidth > 1 && canvas.clientHeight > 1);
          }, null, { timeout: NAV_TIMEOUT, polling: 250 });
        } catch (error) {
          const state = await page.evaluate(() => ({
            load: !!document.querySelector('#load-state'),
            drawing: document.body.classList.contains('drawing-town'),
            overlay: !!document.querySelector('.waiting-drawing'),
            caption: document.querySelector('#scene-caption')?.textContent,
            canvases: [...document.querySelectorAll('canvas.world-renderer, canvas#world')]
              .map(canvas => ({ id: canvas.id, cls: canvas.className, w: canvas.clientWidth, h: canvas.clientHeight, hidden: canvas.hidden }))
          })).catch(() => null);
          throw new Error('the town did not arrive at ' + stage + ' ' + w + 'px · ' + JSON.stringify(state) + ' · ' + (error?.message ?? error));
        }
        await page.waitForTimeout(100);
        // The town canvas can be in the layout before the first 3D frame lands.
        // A screenshot of that blank clear is what the boarding pass then reads
        // as empty space. Wait until the visible world canvas can actually be
        // captured.
        const paintDeadline = Date.now() + NAV_TIMEOUT;
        let painted = false;
        while (Date.now() < paintDeadline) {
          try {
            const buf = await page.locator('canvas.world-renderer:visible, canvas#world:visible').first().screenshot({ timeout: 5000 });
            if (buf.length > 15000) { painted = true; break; }
          } catch { /* compositor still busy */ }
          await page.waitForTimeout(250);
        }
        if (!painted) throw new Error('the town canvas did not paint at ' + stage + ' ' + w + 'px');
      }
      await page.evaluate(() => document.fonts?.ready ?? Promise.resolve());
      // The falsifier: put a known defect back and the sweep must go red.
      if (process.env.MSH_INJECT) await page.addStyleTag({ content: process.env.MSH_INJECT });
      // Wait for something to measure; a page still blank after this fails below.
      // The landing page is laid out but hidden until its language arrives, so ask about visibility too.
      await page.waitForFunction(() => [...document.querySelectorAll('a,button')].some(e => e.checkVisibility({ visibilityProperty: true })), null, { timeout: 20000 }).catch(() => {});
      const m = await page.evaluate(measureSource(MEASURE_OPTS));
      m.errs = errs;
      // An instrument that measured nothing must not pass: a blank page is a
      // failure of the run, not a clean screen.
      if (!m || !m.chrome || (!m.taps.length && !m.boxes.count)) throw new Error('the page rendered nothing at ' + stage + ' ' + w + 'px · ' + JSON.stringify(await page.evaluate(() => ({ url: location.href, ready: document.readyState, html: document.body.innerHTML.length, buttons: document.querySelectorAll('a,button').length, sheets: document.styleSheets.length, body: document.body.getBoundingClientRect().toJSON(), visibility: getComputedStyle(document.body).visibility }))) + ' chrome ' + JSON.stringify(m?.chrome) + ' ' + errs.join(' | '));
      if (renderer === 'unknown') { const r = await rendererOf(page); if (r && r !== 'no canvas') { renderer = r; software = /swiftshader|llvmpipe|software/i.test(renderer); } }
      m.renderer = renderer; m.software = software;
      const ranks = await page.evaluate(rankSource());
      // Fonts can be ready while the compositor is still busy with the town.
      // Playwright then sits in page.screenshot until its 30s budget dies.
      // One retry, same as a navigation timeout: a page that never paints still fails.
      let shot;
      try {
        shot = await page.screenshot({ path: `${langOut}/${stage}-${w}.png` });
      } catch (error) {
        if (!/Timeout/i.test(String(error?.message ?? error))) throw error;
        console.log('  screenshot timed out after 30s, retrying once: ' + stage + ' ' + w + 'px');
        shot = await page.screenshot({ path: `${langOut}/${stage}-${w}.png` });
      }
      m.boarding = { ...ranks, ...await page.evaluate(pixelSource(shot.toString('base64'))) };
      res[stage + '-' + w] = m; await ctx.close();
    }));
   } }));
   for (const stage of wanted) for (const [w] of SIZES) { const k = stage + '-' + w, m = res[k]; delete res[k]; res[k] = m; }
   if (!Object.keys(res).length) throw new Error('nothing was measured in ' + lang + ' — refusing to report a clean capture');

   // ------------------------------------------------------------- classify
   // The baseline belongs to the language it was measured in: Thai chrome is
   // not English chrome, and a ratchet that compares them is noise.
   const baseline = readBaseline(langOut);
   const waivers = loadWaivers();
   const findings = [];
   const waived = [];
   for (const [key, m] of Object.entries(res)) {
     if (m.errs?.length) findings.push({ severity: 'high', rule: 'page error', what: key + ': ' + m.errs[0], evidence: '' });
     // The ratchet key is the SURFACE, not just the width: the landing page and
     // the review stage are different screens, and one screen's chrome says
     // nothing about the other's.
     const { findings: f, waived: w } = classify(m, m.vw, baseline, waivers, key);
     f.push(...classifyBoarding(m.boarding, m.vw));
     for (const x of f) findings.push({ ...x, what: key + ': ' + x.what, evidence: x.evidence });
     for (const x of w) waived.push({ ...x, what: key + ': ' + x.what, evidence: x.evidence });
   }
   const blocking = findings.filter(f => f.severity === 'high' || f.severity === 'medium');
   fs.writeFileSync(langOut + '/geometry.json', JSON.stringify({ build: JSON.parse(stamp).build, when: new Date().toISOString(), renderer, software, lang, measurements: res }, null, 1));
   // The verdict, machine-readable, so the readiness document is derived from
   // the gates and not written by hand.
   const counts = { high: 0, medium: 0, low: 0 };
   for (const f of findings) counts[f.severity] = (counts[f.severity] || 0) + 1;
   fs.writeFileSync(langOut + '/verdict.json', JSON.stringify({
     instrument: 'scripts/msh-audit.mjs',
     build: JSON.parse(stamp).build,
     when: new Date().toISOString(),
     renderer, software,
     // The language this sweep was measured in. A verdict that does not say
     // which language it read is a verdict about nothing in particular:
     // Thai, Chinese, Japanese and Korean lay out differently, and one
     // English sweep does not speak for them.
     lang,
     counts,
     // A run that needed a navigation retry is recorded as one. Evidence that
     // hides how it was obtained is not evidence.
     navRetries,
     verdict: counts.high ? 'BLOCK' : counts.medium ? 'REVISE' : 'PASS',
     findings, waived
   }, null, 1));

   const lines = [];
   lines.push('renderer: ' + renderer + (software ? ' (SOFTWARE — do not read visual defects from these shots)' : renderer === 'unknown' ? ' (UNKNOWN — do not read visual defects from these shots)' : ' (hardware)'));
   for (const [key, m] of Object.entries(res)) {
     const ref = m.chrome ? (m.vw <= 430 ? '18%' : m.vw >= 1024 ? '12%' : 'n/a') : '?';
     lines.push(`${key} · chrome ${m.chrome?.px}px (${Math.round((m.chrome?.share || 0) * 100)}%, content-site ref ${ref}) · boxes ${m.boxes?.count} · fonts ${m.caps?.fonts} · scroller ${m.pageScroller || 'document'}`);
   }
   lines.push('');
   if (findings.length) for (const f of findings) lines.push(`- **${f.severity}** · ${f.rule} — ${f.what}${f.evidence ? '  ' + f.evidence : ''}`);
   else lines.push('BUDGETS_PASS — no finding');
   if (waived.length) {
     lines.push('');
     lines.push('Waived by the owner\'s allowlist (recorded, not hidden):');
     for (const f of waived) lines.push(`- **waived** · ${f.rule} — ${f.what}`);
   }
   const report = ['# MSH audit — ' + lang, '', `Build ${JSON.parse(stamp).build} · ${new Date().toISOString()} · renderer ${renderer}`, '',
     'The budgets and the measurement are shared with `scripts/audit-product.mjs` (`scripts/lib/`).', '',
     '## The run', '', ...lines.slice(0, Object.keys(res).length + 2), '', '## Findings', '', ...lines.slice(Object.keys(res).length + 2)].join('\n');
   fs.writeFileSync(langOut + '/REPORT.md', report);
   console.log('=== ' + lang + ' ===');
   console.log(lines.join('\n'));
   console.log(`${blocking.length} blocking, ${findings.length - blocking.length} advisory`);

   // The baseline for this instrument is PER SURFACE, and per language: nine
   // stages at three widths, in the language the screen was read in. A
   // baseline that belongs to one screen cannot ratchet another.
   // It is derived from a run, never written by hand.
   if (process.argv.includes('--write-baseline')) {
     const chrome = {};
     for (const [key, m] of Object.entries(res)) chrome[key] = m.chrome.share;
     const record = {
       build: JSON.parse(stamp).build,
       when: new Date().toISOString(),
       lang,
       chrome,
       note: 'Recorded from this run by `node scripts/msh-audit.mjs review/msh-geometry --write-baseline`. The key is the surface (stage-width); the value is the chrome band union as a share of that viewport, in ' + lang + '.'
     };
     fs.writeFileSync(join(langOut, 'baseline.json'), JSON.stringify(record, null, 1));
     console.log('baseline written for ' + lang + ': ' + Object.keys(chrome).length + ' surfaces');
   }
   summaries.push({ lang, build: JSON.parse(stamp).build, when: new Date().toISOString(), verdict: counts.high ? 'BLOCK' : counts.medium ? 'REVISE' : 'PASS', counts, blocking: blocking.length, advisory: findings.length - blocking.length });
  }
  await b.close();
  if (!process.env.BASE) { const now = await readFile(join(ROOT, 'out', 'build.json'), 'utf8'); if (now !== stamp) throw new Error('the build changed during the audit — the measurements are of two different trees'); }

  // The roll-up of every language this sweep read. The readiness document is
  // derived from this, so it cannot claim a language it never measured.
  fs.writeFileSync(join(out, 'verdicts.json'), JSON.stringify({
    instrument: 'scripts/msh-audit.mjs',
    build: JSON.parse(stamp).build,
    when: new Date().toISOString(),
    renderer, software,
    navRetries,
    languages: summaries
  }, null, 1));
  code = summaries.some(s => s.counts.high || s.counts.medium) ? 1 : 0;
} catch (error) {
  console.error('msh-audit failed: ' + (error?.message ?? error));
  code = 1;
} finally { if (server) server.close(); }
process.exit(code);
