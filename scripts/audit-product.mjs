// A product audit, not a screenshot review. Drives the real game in a real
// browser and measures the things a shipping product has to get right:
// accessible names, contrast, keyboard order and focus, resilience when the
// save or the art is broken, the weight of a view, and frame pacing.
//
//   node scripts/audit-product.mjs                 # against the local preview
//   LIFE_BASE=https://life.nonarkara.org node scripts/audit-product.mjs
//
// Writes review/product-audit/REPORT.md and review/product-audit/report.json.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { readFile, stat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { newLife, configureLife, begin, live } from '../dist/course/sim.js';
import { resolveEncounter, encounterById } from '../dist/course/encounters.js';
// The budgets and the measurement are shared with scripts/msh-audit.mjs, so
// one quantity has one answer. See scripts/lib/gate-budgets.mjs.
import { CHROME_BANDS, DENSE, BOX_FIT, CAPS, readBaseline, chromeReference, weightGrew, loadWaivers, PRIMARY_ACTION } from './lib/gate-budgets.mjs';
import { measureSource } from './lib/page-measure.mjs';
import { classify } from './lib/gate-rules.mjs';

// The audit must measure the tree that is actually served. The build renames
// out/, so a preview server left running keeps serving the previous build's
// directory and every number below becomes an artefact. With no LIFE_BASE it
// serves out/ itself and proves the build id matches before it measures.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const startServer = async () => {
  const root = await realpath('out');
  const createServer = (await import('node:http')).createServer;
  const instance = createServer(async (request, response) => {
    try {
      const requested = decodeURIComponent(new URL(request.url, 'http://x').pathname);
      let file = resolve(root, '.' + requested);
      if (!file.startsWith(root)) throw new Error('outside the tree');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      file = await realpath(file);
      if (!file.startsWith(root)) throw new Error('outside the tree');
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(done => instance.listen(0, '127.0.0.1', done));
  return { instance, origin: `http://127.0.0.1:${instance.address().port}` };
};
let server = null;
let BASE = (process.env.LIFE_BASE || '').replace(/\/$/, '');
if (!BASE) {
  const started = await startServer();
  server = started.instance;
  BASE = started.origin;
}
const REMOTE = !BASE.includes('127.0.0.1');

// The evidence of a LOCAL gate run and the evidence of the DEPLOYED site are
// different things and must not overwrite each other. A local run writes to
// review/product-audit/; a run against a live host writes to
// review/product-audit-live/, so the release evidence survives the next pull
// request. (An earlier local run quietly replaced the committed live
// evidence; that is why this is now structural.)
const outDir = resolve(process.env.AUDIT_OUT || (REMOTE ? 'review/product-audit-live' : 'review/product-audit'));
mkdirSync(outDir, { recursive: true });

// The named regions this product is made of. Preservation is measured by their
// presence, not written into a table cell.
const PRESERVE = [
  { key: 'world', selector: 'canvas#world', what: 'the world' },
  { key: 'title', selector: 'h1#title', what: 'the chapter title' },
  { key: 'narrative', selector: '#narrative', what: 'the decision text' },
  { key: 'console', selector: '.console-nav', what: 'the console navigation' },
  { key: 'reader', selector: '.console-reader', what: 'the reading panel' },
  { key: 'age', selector: '#age', what: 'the age readout' },
  { key: 'save', selector: '#save-status', what: 'the saved-life notice' }
];
// One chrome definition for the whole product (docs/design/SLOP-BINDING.md §3.1.1).
// The limits are in scripts/lib/gate-budgets.mjs: the guide §7 figure is a
// CONTENT-SITE budget and is reported; the gate is the Book's own fit rule,
// the phone nav limit, the ceiling and the ratchet.
const chromeRefText = vw => {
  const r = chromeReference(vw);
  return r === null ? 'no guide figure' : Math.round(r * 100) + '%';
};

const settle = s => {
  if (!s.story?.pending) return s;
  const enc = encounterById(s.story.pending.id);
  return resolveEncounter(s, enc.options[0].id, 0.5);
};
let life = begin(configureLife(newLife(11), { upbringing: 'middle', region: 'bang-na' }));
while (life.age < 30 && life.stage === 'review') life = settle(live(settle(life)));
life = settle(life);

class CDP {
  constructor(url) { this.url = url; this.id = 1; this.pending = new Map(); this.logs = []; this.requests = new Map(); }
  async connect() {
    this.ws = new WebSocket(this.url);
    await new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = no; });
    this.ws.onmessage = e => {
      const d = JSON.parse(e.data);
      if (d.id && this.pending.has(d.id)) {
        const { resolve: ok, reject: no } = this.pending.get(d.id);
        this.pending.delete(d.id);
        d.error ? no(new Error(d.error.message)) : ok(d.result);
      } else if (d.method === 'Runtime.consoleAPICalled') {
        this.logs.push({ kind: d.params.type, text: d.params.args.map(a => a.value ?? a.description ?? '').join(' ') });
      } else if (d.method === 'Runtime.exceptionThrown') {
        this.logs.push({ kind: 'exception', text: d.params.exceptionDetails?.exception?.description ?? d.params.exceptionDetails?.text ?? '' });
      } else if (d.method === 'Network.responseReceived') {
        this.requests.set(d.params.requestId, { url: d.params.response.url, type: d.params.type, status: d.params.response.status });
      } else if (d.method === 'Network.loadingFinished') {
        const entry = this.requests.get(d.params.requestId);
        if (entry) entry.bytes = d.params.encodedDataLength;
      }
    };
  }
  send(method, params = {}) {
    const id = this.id++;
    this.ws.send(JSON.stringify({ id, method, params }));
    const label = method;
    return new Promise((ok, no) => {
      const timer = setTimeout(() => { this.pending.delete(id); no(new Error(label + ' did not answer in 20s')); }, 20000);
      this.pending.set(id, { resolve: v => { clearTimeout(timer); ok(v); }, reject: e => { clearTimeout(timer); no(e); } });
    });
  }
  async evaluate(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''));
    return r.result.value;
  }
  async key(key, code, keyCode) {
    for (const type of ['keyDown', 'keyUp']) await this.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  }
  async shot(name) {
    const s = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(outDir, name), Buffer.from(s.data, 'base64'));
  }
  close() { this.ws?.close(); }
}

// The owner's machine measures with the installed Chrome app. A headless Chrome
// for Testing session is throttled, and every measurement then lands on the
// loading screen, so that app is the first choice when it is actually there.
//
// The verify workflow has no such app. It runs on Ubuntu, sets
// LIFE_BROWSER_CHANNEL=chromium, and installs Playwright's Chromium — the same
// browser the probes use. Spawning the macOS path there fails with ENOENT, the
// DevTools port never opens, and the only thing the gate used to record was
// "fetch failed".
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LINUX_CHROMES = [
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
  '/opt/google/chrome/chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
async function playwrightChromium() {
  try {
    const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
    const exe = chromium.executablePath();
    return exe && existsSync(exe) ? exe : '';
  } catch {
    return '';
  }
}
async function resolveChrome() {
  const fromEnv = process.env.LIFE_CHROME;
  if (fromEnv) {
    if (!existsSync(fromEnv)) throw new Error('LIFE_CHROME does not exist: ' + fromEnv);
    return fromEnv;
  }
  // The workflow names the browser. Use it, or the audit measures a different
  // program from the probes that just passed.
  if (process.env.LIFE_BROWSER_CHANNEL === 'chromium') {
    const exe = await playwrightChromium();
    if (exe) return exe;
    throw new Error('LIFE_BROWSER_CHANNEL=chromium but Playwright Chromium is not installed');
  }
  if (existsSync(MAC_CHROME)) return MAC_CHROME;
  for (const candidate of LINUX_CHROMES) if (existsSync(candidate)) return candidate;
  const exe = await playwrightChromium();
  if (exe) return exe;
  throw new Error('no Chrome binary found; set LIFE_CHROME');
}
const CHROME = await resolveChrome();
// Metal is the Mac GPU. On Linux a forced ANGLE/SwiftShader switch crashes
// Chrome for Testing before the DevTools port opens; --enable-unsafe-swiftshader
// is what the probes pass, and Chrome then picks SwiftShader itself.
const glArgs = process.platform === 'darwin'
  ? ['--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist']
  : ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// The GitHub runner has no user namespace for the sandbox and a tiny /dev/shm.
// Playwright adds these for every probe; without them this same binary crashes
// and the port never opens.
const runnerArgs = process.platform === 'darwin' ? [] : ['--no-sandbox', '--disable-dev-shm-usage'];
const browser = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9500', '--remote-debugging-address=127.0.0.1', '--window-size=1440,900',
  '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'audit-')), '--no-first-run', '--no-default-browser-check',
  // A headless window that nobody can see is throttled: no animation frames, so the world never
  // paints and every measurement lands on the loading screen. Measure a page that is running.
  '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
  ...runnerArgs,
  ...glArgs,
], { stdio: ['ignore', 'pipe', 'pipe'] });
let spawnError = null;
let browserLog = '';
const keepLog = (chunk) => {
  browserLog += chunk;
  if (browserLog.length > 12000) browserLog = browserLog.slice(-12000);
};
browser.on('error', (error) => { spawnError = error; });
browser.stdout.on('data', keepLog);
browser.stderr.on('data', keepLog);
const findings = [];
const record = (area, severity, what, evidence = '') => findings.push({ area, severity, what, evidence });
// Hoisted: the report below is written even when the audit fails part way.
const perViewport = {};
const checks = [];
let auditedBuild = null;
let measuredWeight = null;

try {
  // A dead preview makes every finding an artefact. Say so instead.
  const alive = await fetch(BASE + '/course/', { cache: 'no-store' }).then(r => r.ok).catch(() => false);
  if (!alive) throw new Error('the audited base does not answer: ' + BASE);
  // Prove which tree is being measured before any number is taken from it.
  const onDisk = JSON.parse(readFileSync(resolve('out/build.json'), 'utf8')).build;
  const served = await fetch(BASE + '/build.json', { cache: 'no-store' }).then(r => r.json()).catch(() => null);
  if (!served || served.build !== onDisk) {
    throw new Error(`the served tree is build ${served?.build ?? 'unknown'}, the tree on disk is ${onDisk}. Refusing to measure a stale build.`);
  }
  auditedBuild = onDisk;
  // The recorded baseline: the numbers this product has already agreed to.
  // A gate lands only after its baseline exists, so it is read once, here.
  const baseline = readBaseline(outDir);
  let devtools = false;
  for (let i = 0; i < 80 && !spawnError && browser.exitCode == null; i++) {
    await new Promise(r => setTimeout(r, 250));
    try { const r = await fetch('http://127.0.0.1:9500/json/version'); if (r.ok) { devtools = true; break; } } catch {}
  }
  if (!devtools) {
    const why = spawnError ? spawnError.message : (browser.exitCode != null ? 'exited ' + browser.exitCode : 'DevTools port never opened');
    const lines = browserLog.trim().split('\n').filter(line => line.trim());
    const detail = (lines.length > 20 ? [...lines.slice(0, 12), '…', ...lines.slice(-4)] : lines).join('\n');
    throw new Error('could not start ' + CHROME + ' (' + why + ')' + (detail ? '\n' + detail : ''));
  }
  const targets = await (await fetch('http://127.0.0.1:9500/json/list')).json();
  const client = new CDP((targets.find(t => t.type === 'page') || targets[0]).webSocketDebuggerUrl);
  await client.connect();
  await client.send('Page.enable'); await client.send('Runtime.enable'); await client.send('Network.enable');
  await client.send('Accessibility.enable');

  const open = async (width, height, { life: saved = life, preference = null, fresh = false } = {}) => {
    await client.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    // The save is written on a real page of this origin: a JSON file is an
    // opaque document and cannot hold storage.
    await client.send('Page.navigate', { url: BASE + '/intake/' });
    await new Promise(r => setTimeout(r, 600));
    const written = await client.evaluate(`(()=>{try{localStorage.clear();}catch(e){}
      ${saved === null ? '' : `localStorage.setItem('life-course-v2', ${JSON.stringify(JSON.stringify(saved))});`}
      ${preference ? `localStorage.setItem('life-preferences-v1', ${JSON.stringify(JSON.stringify(preference))});` : ''}
      return true;})()`);
    if (!written) throw new Error('the save could not be written on ' + BASE);
    client.logs.length = 0; client.requests.clear();
    await client.send('Page.navigate', { url: BASE + '/course/' });
    await new Promise(r => setTimeout(r, fresh ? 9000 : 7000));
  };

  const phase=name=>console.error('· '+name);
  // ---------------------------------------------------------------- boot
  phase('boot');
  await open(1440, 900);
  // First load compiles modules; measure a booted page, not a racing one.
  await client.evaluate(`(async()=>{const t0=Date.now();while(document.body.classList.contains('loading')&&Date.now()-t0<15000)await new Promise(r=>setTimeout(r,250));return true;})()`);
  const boot = await client.evaluate(`(()=>({
    title: document.title,
    lang: document.documentElement.lang,
    loading: document.body.classList.contains('loading'),
    hasLoadState: !!document.getElementById('load-state'),
    age: document.getElementById('age')?.textContent?.trim(),
    palette: document.documentElement.dataset.palette,
    stage: document.getElementById('scene-caption')?.textContent?.trim(),
  }))()`);
  if (boot.hasLoadState) record('boot', 'high', 'the boot placeholder is still on the page', JSON.stringify({ ...boot, logs: client.logs.slice(0, 5) }));
  if (!boot.lang) record('boot', 'medium', 'the document language is not set');
  if (boot.loading) record('boot', 'medium', 'the body is still marked loading');

  // -------------------------------------------------- accessible names
  phase('ax-tree');
  const ax = await client.send('Accessibility.getFullAXTree');
  const unnamed = ax.nodes.filter(n => !n.ignored && n.role?.value && ['button', 'link', 'checkbox', 'radio', 'switch', 'textbox', 'combobox', 'slider', 'menuitem'].includes(n.role.value))
    .filter(n => !String(n.name?.value ?? '').trim());
  if (unnamed.length) record('a11y', 'high', unnamed.length + ' interactive elements have no accessible name',
    unnamed.slice(0, 6).map(n => n.role.value + '#' + (n.backendDOMNodeId ?? '')).join(', '));

  const unnamedCanvas = ax.nodes.filter(n => !n.ignored && n.role?.value === 'image' && !String(n.name?.value ?? '').trim());
  if (unnamedCanvas.length) record('a11y', 'medium', unnamedCanvas.length + ' images have no accessible name');

  // Every control must be reachable and must say what it changes.
  phase('controls');
  const controls = await client.evaluate(`(()=>{
    const out=[];
    for(const el of document.querySelectorAll('button,select,input,a[href]')){
      const name=(el.getAttribute('aria-label')||el.textContent||el.title||'').trim();
      const r=el.getBoundingClientRect();
      if(r.width===0&&r.height===0)continue;
      out.push({tag:el.tagName,id:el.id||'',name:name.slice(0,40),w:Math.round(r.width),h:Math.round(r.height),label:(el.textContent||'').trim().slice(0,30),inline:el.tagName==='A'&&!!el.closest('p,li,details,.method,.fine,.hint,.focus-source')});
    }
    return out;})()`);
  const tiny = controls.filter(c => c.w > 0 && c.h > 0 && (c.h < 24 || c.w < 24) && !(c.tag === 'A' && c.inline));
  if (tiny.length) record('a11y', 'medium', tiny.length + ' controls are smaller than 24px', JSON.stringify(tiny.slice(0, 5)));

  // ------------------------------------------------------------ contrast
  phase('contrast');
  const contrast = await client.evaluate(`(()=>{
    const lum=c=>{const m=c.match(/[\\d.]+/g);if(!m)return null;const[r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
    const parse=c=>{const m=c.match(/[\\d.]+/g);return m?m.slice(0,3).map(Number):null;};
    const alpha=c=>{const m=c.match(/[\\d.]+/g);return m&&m.length>3?Number(m[3]):1;};
    const surface=el=>{const stack=[];let n=el;while(n&&n!==document.documentElement){const st=getComputedStyle(n);const bg=st.backgroundColor;
      if(bg&&bg!=='rgba(0, 0, 0, 0)'&&alpha(bg)>0.02)stack.push({bg,alpha:alpha(bg)});n=n.parentElement;}
      let base=[255,255,255];for(const s of stack.reverse()){const c=parse(s.bg);const a=s.alpha;base=base.map((v,i)=>v*(1-a)+c[i]*a);}
      return 'rgb('+base.map(Math.round).join(', ')+')';};
    const ratio=(a,b)=>{const A=lum(a),B=lum(b);if(A===null||B===null)return null;return +(((Math.max(A,B)+.05)/(Math.min(A,B)+.05)).toFixed(2));};
    const out=[];
    for(const el of document.querySelectorAll('body *')){
      const text=[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');
      if(!text)continue;
      const st=getComputedStyle(el);if(st.visibility==='hidden'||st.display==='none'||+st.opacity===0)continue;
      const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;
      if(!parse(st.color))continue;
      const value=ratio(st.color,surface(el));if(value===null)continue;
      const size=parseFloat(st.fontSize),bold=+st.fontWeight>=700;
      const need=(size>=24||(size>=18.66&&bold))?3:4.5;
      if(value<need)out.push({sel:(el.id||el.className||el.tagName).toString().slice(0,40),ratio:value,need,size:Math.round(size),text:text.slice(0,28)});
    }
    return out;})()`);
  const byRatio = [...contrast].sort((a, b) => a.ratio - b.ratio);
  for (const c of byRatio.slice(0, 8)) record('contrast', c.ratio < 3 ? 'high' : 'medium',
    `text at ${c.ratio}:1 (needs ${c.need}:1)`, `${c.sel} · ${c.size}px · "${c.text}"`);

  // ------------------------------------------------------- keyboard order
  phase('keyboard');
  await client.evaluate(`document.body.focus();true`);
  const order = [];
  for (let i = 0; i < 40; i++) {
    await client.key('Tab', 'Tab', 9);
    order.push(await client.evaluate(`(()=>{const a=document.activeElement;if(!a||a===document.body)return null;
      const r=a.getBoundingClientRect();const st=getComputedStyle(a);
      return {tag:a.tagName,id:a.id||'',name:(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,26),w:Math.round(r.width),h:Math.round(r.height),
        ring:st.outlineStyle!=='none'&&parseFloat(st.outlineWidth)>0||st.boxShadow!=='none'};})()`));
  }
  const noRing = order.filter(o => o && !o.ring);
  if (noRing.length) record('keyboard', 'medium', noRing.length + ' focused controls show no focus indicator', JSON.stringify(noRing.slice(0, 4)));
  const offscreen = order.filter(o => o && (o.w === 0 || o.h === 0));
  if (offscreen.length) record('keyboard', 'low', offscreen.length + ' focused controls have no size', JSON.stringify(offscreen.slice(0, 4)));

  // A dialog must trap and release the focus.
  phase('dialog');
  await client.evaluate(`document.querySelector('[data-settings]')?.click();true`);
  await new Promise(r => setTimeout(r, 600));
  const dialog = await client.evaluate(`(()=>{const d=document.getElementById('settings-dialog');
    return {open:!!d?.open,focus:d?document.activeElement?.id||document.activeElement?.tagName:null,labelled:!!d?.getAttribute('aria-label')||!!d?.querySelector('h2')};})()`);
  if (dialog.open) {
    if (!dialog.labelled) record('a11y', 'low', 'the settings dialog opens without an explicit accessible name', JSON.stringify(dialog));
    await client.key('Escape', 'Escape', 27);
    await new Promise(r => setTimeout(r, 400));
    const closed = await client.evaluate(`!document.getElementById('settings-dialog')?.open`);
    if (!closed) record('keyboard', 'high', 'Escape does not close the settings dialog');
  }

  // -------------------------------------------------------------- weight
  phase('weight');
  // The DECODED size, not the transferred size. A transferred size depends on
  // the server: Cloudflare sends brotli, the local preview sends nothing. The
  // old number compared the two and fired a finding on every local run while
  // measuring a tree that was byte-identical to the live one.
  const weight = await client.evaluate(`(()=>{const n=performance.getEntriesByType('resource');
    const decoded=n.reduce((a,r)=>a+(r.decodedBodySize||0),0);
    const transferred=n.reduce((a,r)=>a+(r.transferSize||0),0);
    return {requests:n.length,decoded,transferred};})()`);
  const dom = await client.evaluate(`({nodes:document.querySelectorAll('*').length,buttons:document.querySelectorAll('button').length})`);
  measuredWeight = { decoded: weight.decoded, transferred: weight.transferred, requests: weight.requests };
  const weightRecord = `one view costs ${weight.requests} requests and ${Math.round(weight.decoded / 1024)} kB of code (${Math.round(weight.transferred / 1024)} kB over the wire)`;
  const growth = weightGrew(baseline, weight.decoded);
  if (!baseline) {
    // No recorded baseline yet: report the number and say plainly that the
    // gate is not armed. A gate with no baseline is a gate that guesses.
    record('performance', 'low', `${weightRecord}. No baseline is recorded, so this number is a reading and not a gate.`, JSON.stringify({ weight, dom }));
  } else if (growth) {
    record('performance', 'medium', `${weightRecord}. The baseline was ${Math.round(growth.agreed / 1024)} kB; the view grew past the 10% ratchet.`, JSON.stringify({ weight, baseline, dom }));
  } else {
    record('performance', 'low', `${weightRecord}. Baseline ${Math.round(baseline.decodedBytes / 1024)} kB.`, JSON.stringify({ weight, baseline, dom }));
  }

  // ---------------------------------------------------------- frame pace
  phase('frames');
  const frames = await client.evaluate(`(()=>new Promise(resolve=>{let n=0;const t0=performance.now();
    const finish=()=>resolve({frames:n,ms:Math.round(performance.now()-t0)});
    const timer=setTimeout(finish,3000);
    const tick=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(tick);else{clearTimeout(timer);finish();}};
    requestAnimationFrame(tick);}))()`);
  const fps = Math.round(frames.frames / (frames.ms / 1000));
  if (frames.frames > 0) record('performance', fps < 30 ? 'high' : 'low', `browser schedules about ${fps} animation callbacks per second (not renderer FPS)`, JSON.stringify(frames));
  else record('performance', 'low', 'frame pacing could not be measured in this browser', JSON.stringify(frames));

  // ------------------------------------------------------- the year band
  phase('year');
  // The year is an explicit World record. Plan intentionally gives its space
  // back to the stage; measuring an unselected record is not a product failure.
  await client.evaluate(`(()=>{document.querySelector('.console-nav button[aria-controls="console-world"]')?.click();return true;})()`);
  await new Promise(r => setTimeout(r, 1200));
  const year = await client.evaluate(`(()=>{const n=document.querySelector('.world-now');
    if(!n)return null;const r=n.getBoundingClientRect();
    return {w:Math.round(r.width),h:Math.round(r.height),visible:r.width>0&&r.height>0,chart:!!n.querySelector('svg'),meters:n.querySelectorAll('.world-meter').length};})()`);
  if (!year || !year.visible) record('console', 'high', 'the selected World record is not visible', JSON.stringify(year));
  else if (!year.chart || year.meters < 3) record('console', 'medium', 'the year band is missing its chart or meters', JSON.stringify(year));

  await client.evaluate(`(()=>{document.querySelector('.reader-close')?.click();return true;})()`);
  const released = await client.evaluate(`({plan:document.body.dataset.consoleView==='plan',hidden:document.querySelector('.console-reader')?.hidden})`);
  if (!released.plan || !released.hidden) record('console','high','Close does not release the reader back to the world',JSON.stringify(released));

  // ------------------------------------------------------- resilience
  phase('fresh-visit');
  await open(1440, 900, { life: null, fresh: true });
  const fresh = await client.evaluate(`({age:document.getElementById('age')?.textContent?.trim(),broken:!!document.getElementById('load-state')})`);
  if (fresh.broken) record('resilience', 'high', 'a first-time visit does not reach the game', JSON.stringify(fresh));

  phase('corrupt-save');
  await client.evaluate(`localStorage.setItem('life-course-v2','{not json');true`);
  await client.send('Page.navigate', { url: BASE + '/course/' });
  await new Promise(r => setTimeout(r, 9000));
  const corrupt = await client.evaluate(`({age:document.getElementById('age')?.textContent?.trim(),broken:!!document.getElementById('load-state'),body:document.body.className})`);
  if (corrupt.broken || !corrupt.age) record('resilience', 'high', 'a corrupted save leaves the player with no game', JSON.stringify(corrupt));

  phase('broken-shape');
  await client.evaluate(`localStorage.setItem('life-course-v2',JSON.stringify({stage:'review',age:'x',history:'y'}));true`);
  await client.send('Page.navigate', { url: BASE + '/course/' });
  await new Promise(r => setTimeout(r, 9000));
  const brokenShape = await client.evaluate(`({age:document.getElementById('age')?.textContent?.trim(),broken:!!document.getElementById('load-state')})`);
  if (brokenShape.broken || !brokenShape.age) record('resilience', 'high', 'a save with the wrong shape leaves the player with no game', JSON.stringify(brokenShape));

  // The save must survive a reload exactly.
  phase('save-roundtrip');
  await open(1440, 900);
  const before = await client.evaluate(`localStorage.getItem('life-course-v2')?.length`);
  await client.send('Page.navigate', { url: BASE + '/course/' });
  await new Promise(r => setTimeout(r, 2500));
  const after = await client.evaluate(`localStorage.getItem('life-course-v2')?.length`);
  if (before && after && Math.abs(before - after) > 400) record('state', 'medium', 'the saved life changes size across a reload', before + ' → ' + after);

  // ------------------------------------------------------ console hygiene
  for (const log of client.logs) {
    if (log.kind === 'error' || log.kind === 'exception') record('console', 'high', 'console error', log.text.slice(0, 200));
    else if (log.kind === 'warning') record('console', 'medium', 'console warning', log.text.slice(0, 200));
  }

  phase('shots');

  // ------------------------------------------------- THE BOOK ship gate
  // B1–B18, the five measurements (§5.6) and the caps (§6.2). Measured on the
  // live page; anything that needs a human judgement is reported as unverified
  // rather than passed. The geometry half is measured by the shared module in
  // scripts/lib/page-measure.mjs — the same code msh-audit.mjs runs.
  const measureGate = async () => {
    const m = await client.evaluate(measureSource({ bands: CHROME_BANDS, dense: DENSE, maxBoxWidth: BOX_FIT.maxWidth, maxBoxHeight: BOX_FIT.maxHeight, primarySource: PRIMARY_ACTION.source }));
    // The parts only this instrument can answer: what the reader is asked to
    // do, what must survive, and the ship basics.
    const extra = await client.evaluate(`(()=>{
      const vw=innerWidth,vh=innerHeight;
      const seen=(el)=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0;};
      // B1 task visibility: the primary action and the headline, in the first screen.
      const action=[...document.querySelectorAll('button,a[href]')].filter(seen).map(el=>({el,r:el.getBoundingClientRect(),label:(el.getAttribute('aria-label')||el.textContent||'').trim()}));
      const primary=action.filter(a=>!/fast forward|review pace|time stops/i.test(a.label)&&/answer|commit|choose|begin|continue|start|play/i.test(a.label)).map(a=>({label:a.label,top:Math.round(a.r.top)}));
      const belowFold=primary.filter(a=>a.top>vh);
      const logoBoxes=[...document.querySelectorAll('header img,header svg,.logo')].filter(seen).filter(el=>{const st=getComputedStyle(el);return (parseFloat(st.borderWidth)>0||st.boxShadow!=='none'||(st.backgroundColor&&st.backgroundColor!=='rgba(0, 0, 0, 0)'&&!st.backgroundColor.startsWith('rgba(0, 0, 0, 0)')));}).length;
      const imgs=[...document.querySelectorAll('img')];
      const noAlt=imgs.filter(i=>!i.hasAttribute('alt')).length;
      const unlabelled=[...document.querySelectorAll('input,select,textarea')].filter(el=>{const r=el.getBoundingClientRect();if(r.width===0&&r.height===0)return false;return !el.getAttribute('aria-label')&&!el.labels?.length&&!el.getAttribute('title');}).length;
      const lang=document.documentElement.lang||'';
      const viewport=document.querySelector('meta[name=viewport]')?.content||'';
      const title=document.querySelector('h1')?.textContent?.trim()||'';
      // B14 preservation: the named regions. PRESERVED means still in the
      // document — a section hidden at this life stage has not been deleted,
      // and measuring "visible" would call a stage change a lost feature.
      const preserve=${JSON.stringify(PRESERVE)}.map(p=>{const el=document.querySelector(p.selector);const visible=!!el&&seen(el);return {key:p.key,what:p.what,present:!!el,visible};});
      const controls=document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=tab]').length;
      return {task:{primary:primary.slice(0,4),belowFold:belowFold.length},
        caps:{logoBoxes},
        preserve, controls,
        basics:{noAlt,unlabelled,lang,viewport,title}};
    })()`);
    return { ...m, ...extra };
  };

  // The Book's five measurements (§5.6), taken at every width the law names.
  // The geometry half — chrome, box fit, void, caps, targets, scroll traps —
  // comes from the shared classifier so that this instrument and
  // scripts/msh-audit.mjs cannot disagree about one quantity.
  // NOTE: `checks` is the array declared above the try block, not a second
  // one. A shadowing declaration here left the report's "checks that passed"
  // section permanently empty, so every pass looked like "none recorded".
  const checkBook = (gate, at) => {
    const classified = classify(gate, gate.vw, baseline, loadWaivers());
    for (const f of classified.findings) {
      record('book', f.severity, `${at}: ${f.what}`, f.evidence);
    }
    for (const f of classified.waived) {
      record('waiver', 'low', `${at}: ${f.what} — waived by the owner's allowlist`, f.evidence);
    }
    // The Book's own checks that this instrument answers.
    const B = (id, pass, fail, evidence = '') => {
      checks.push({ id, at, pass, what: pass ? `${id} passes at ${at}` : `${id} fails at ${at} — ${fail}`, evidence });
      if (!pass) record('book', 'high', `${id} fails at ${at} — ${fail}`, evidence);
    };
    B('B1 first-screen task', gate.task.belowFold === 0, `${gate.task.belowFold} primary actions sit below the fold`, JSON.stringify(gate.task.primary));
    B('B10 logos unboxed', gate.caps.logoBoxes === 0, `${gate.caps.logoBoxes} logos carry a box`);
    B('B13 ship basics', gate.basics.noAlt === 0 && gate.basics.unlabelled === 0 && !!gate.basics.lang && /width=device-width/.test(gate.basics.viewport),
      `alt ${gate.basics.noAlt}, unlabelled ${gate.basics.unlabelled}, lang "${gate.basics.lang}"`, JSON.stringify(gate.basics));
    // B14 preservation: measured, not asserted.
    const missing = gate.preserve.filter(region => !region.present);
    if (missing.length) record('preservation', 'high', `${at}: ${missing.length} named regions are missing — ${missing.map(m => m.what).join(', ')}`, JSON.stringify(gate.preserve));
  };

  const gate = await measureGate();
  perViewport[gate.vw] = gate;
  checkBook(gate, gate.vw);

  await client.shot('audit-1440.png');
  // 1024 is a width THE-BOOK names (line 248) and no measurement used to take.
  await open(1024, 768);
  const tablet = await measureGate();
  perViewport[tablet.vw] = tablet;
  checkBook(tablet, tablet.vw);
  await client.shot('audit-1024.png');
  await open(390, 844);
  const phoneGate = await measureGate();
  perViewport[phoneGate.vw] = phoneGate;
  checkBook(phoneGate, phoneGate.vw);
  await client.shot('audit-390.png');
  const phone = await client.evaluate(`({taps:[...document.querySelectorAll('button,a[href],input,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;}).map(e=>({e,r:e.getBoundingClientRect()})).map(x=>{
      const st=getComputedStyle(x.e);
      const dense=!!x.e.closest(${JSON.stringify(DENSE)});
      return {tag:x.e.tagName,id:x.e.id||'',label:(x.e.getAttribute('aria-label')||x.e.textContent||'').trim().slice(0,22),w:Math.round(x.r.width),h:Math.round(x.r.height),inline:x.e.tagName==='A'&&!!x.e.closest('p,li,details,.method,.fine,.hint,.focus-source'),dense};
    }).filter(x=>x.r===undefined||true).filter(x=>x.h>0),overflow:document.documentElement.scrollHeight-document.documentElement.clientHeight,
    overlap:(()=>{const s=document.querySelector('.stage').getBoundingClientRect(),r=document.querySelector('.console-reader').getBoundingClientRect();
      return !(s.right<=r.left||r.right<=s.left||s.bottom<=r.top||r.top>=s.bottom);})()})`);
  if (phone.overflow > 0) record('layout', 'high', `the phone page scrolls by ${phone.overflow}px`, JSON.stringify(phone));
  // Owner law (10 Nov 2026): an isolated primary action gets 44 px; a dense row
  // of text controls keeps 32 px; nothing interactive sits below 24 px.
  const isolatedTiny=phone.taps.filter(t=>!(t.tag==='A'&&t.inline)&&!t.dense&&(t.h<44||t.w<44));
  const denseTiny=phone.taps.filter(t=>!t.inline&&t.dense&&(t.h<32||t.w<32));
  const belowFloor=phone.taps.filter(t=>t.h<24||t.w<24);
  if (isolatedTiny.length) record('book', 'high', `B13: ${isolatedTiny.length} isolated phone controls are under 44×44`, JSON.stringify(isolatedTiny.slice(0,10)));
  if (denseTiny.length) record('book', 'high', `B13: ${denseTiny.length} dense-group phone controls are under 32×32`, JSON.stringify(denseTiny.slice(0,10)));
  if (belowFloor.length) record('a11y', 'medium', belowFloor.length + ' controls are smaller than 24px', JSON.stringify(belowFloor.slice(0,5)));
  if (phone.overlap) record('layout', 'high', 'the phone scene and the console overlap', JSON.stringify(phone));

  client.close();
} catch (error) {
  record('audit', 'high', 'the audit itself failed', String(error && error.message || error));
} finally {
  browser.kill();
  if (server) server.close();
}

// ------------------------------------------------------------------ report
const order = { high: 0, medium: 1, low: 2 };
findings.sort((a, b) => order[a.severity] - order[b.severity]);
const summary = { base: BASE, build: auditedBuild ?? null, when: new Date().toISOString(), counts: { high: 0, medium: 0, low: 0 } };
for (const f of findings) summary.counts[f.severity]++;
writeFileSync(join(outDir, 'report.json'), JSON.stringify({ summary, measurements: perViewport, findings, checks }, null, 1));

// The verdict block of §5.7, written next to the findings. Every cell of the
// measurements table is a number this run took. "see findings" in a table is
// a claim wearing a table's clothes.
const high = findings.filter(f => f.severity === 'high').length;
const medium = findings.filter(f => f.severity === 'medium').length;
const verdict = high ? 'BLOCK' : medium ? 'REVISE' : 'PASS';
const cell = (gate, pick) => {
  if (!gate) return 'not measured';
  const value = pick(gate);
  return value === null || value === undefined ? 'none' : String(value);
};
const widths = [1440, 1024, 390];
const spreadOf = g => {
  const t = g?.caps?.titleSize, b = g?.caps?.bodySize;
  if (t && b) return (t / b).toFixed(1) + '× title:body';
  return 'no title on screen';
};
const defects = findings.filter(f => f.severity === 'high' || f.severity === 'medium');
const advisories = findings.filter(f => f.severity === 'low');
const report = [
  '# Product audit · the Book\'s ship gate', '',
  `Base: ${BASE} · build ${auditedBuild ?? 'unknown'} · ${summary.when}`, '',
  `Verdict: **${verdict}** (${high} high, ${medium} medium)`, '',
  'Auditor: the automated product audit (`scripts/audit-product.mjs`), run against the built page.',
  'Builder ≠ auditor: the page was built by other agents; this gate walks it, and a human walk is still required.', '',
  'The budgets and the geometry measurement are shared with `scripts/msh-audit.mjs` (`scripts/lib/`), so one quantity has one answer.', '',
  '## The five measurements per viewport (THE-BOOK §5.6)', '',
  '| Viewport | Chrome cost (share / content-site reference) | Task visibility | Geometry | Hierarchy | Preservation |',
  '| --- | --- | --- | --- | --- | --- |',
  ...widths.map(width => {
    const gate = perViewport[width];
    const missing = gate ? gate.preserve.filter(region => !region.present).length : null;
    const shown = gate ? gate.preserve.filter(region => region.visible).length : null;
    return `| ${width} | ${cell(gate, g => `${Math.round(g.chrome.share * 100)}% / ${chromeRefText(g.vw)}`)} | ${cell(gate, g => `${g.task.belowFold} below the fold`)} | ${cell(gate, g => g.voidBand ? `void ${g.voidBand.to - g.voidBand.from}px` : 'no void')} | ${cell(gate, () => spreadOf(gate))} | ${cell(gate, () => missing === null ? null : missing === 0 ? `${gate.preserve.length} kept${shown === null ? '' : `, ${shown} on screen`}` : `${missing} missing`)} |`;
  }), '',
  'The chrome reference is the guide §7 content-site figure (PROPOSED, scoped to content sites). It is reported, not gated; the gate is the Book\'s fit rule, the 56px phone nav, the ceiling and the ratchet.', '',
  '## Findings', '',
  ...(defects.length ? defects.map(f => `- **${f.severity}** · ${f.area} · ${f.what}${f.evidence ? `  \n  ${f.evidence}` : ''}`) : ['- none.']), '',
  '## Checks that passed', '',
  ...(checks.filter(c => c.pass).length ? checks.filter(c => c.pass).map(c => `- ${c.what}${c.evidence ? `  \n  ${c.evidence}` : ''}`) : ['- none recorded.']), '',
  '## Advisories', '',
  ...(advisories.length ? advisories.map(f => `- **${f.severity}** · ${f.area} · ${f.what}${f.evidence ? `  \n  ${f.evidence}` : ''}`) : ['- none.']), '',
  '## Unverified', '',
  '- The feel of motion on real hardware; only a live browser can judge it.',
  '- Native-reader certification for Thai, Chinese, Japanese and Korean.',
  '- Whether the history content is right: a wrong date is the real risk, and that is a human review.',
  '- An independent human walk of B1–B18 on the built page.', ''
].join('\n');
writeFileSync(join(outDir, 'REPORT.md'), report);

// ------------------------------------------------------------------ baseline
// A gate lands only after its baseline exists. The baseline is DERIVED from a
// run, never written by hand: a hand-written number is a claim wearing
// evidence's clothes. `--write-baseline` records what this build measured; it
// is never written by an ordinary run, because a baseline that moves with
// every run is not a baseline.
if (process.argv.includes('--write-baseline')) {
  if (!measuredWeight || !Object.keys(perViewport).length) {
    console.error('the baseline cannot be written from a run that measured nothing');
    process.exit(1);
  }
  const chrome = {};
  for (const [vw, gate] of Object.entries(perViewport)) chrome[vw] = gate.chrome.share;
  const baseline = {
    build: auditedBuild,
    when: summary.when,
    decodedBytes: measuredWeight.decoded,
    requests: measuredWeight.requests,
    chrome,
    note: 'Recorded from review/product-audit/report.json by `node scripts/audit-product.mjs --write-baseline`. The chrome figures are the band union at each width; the weight is the decoded size of one view.'
  };
  writeFileSync(join(outDir, 'baseline.json'), JSON.stringify(baseline, null, 1));
  console.log('baseline written: ' + JSON.stringify({ decodedBytes: baseline.decodedBytes, chrome: baseline.chrome }));
}

console.log(report);
if (server) server.close();
// A REVISE verdict is a verdict. It has to stop the process, or "REVISE" is
// a word in a file and nothing else.
process.exit(summary.counts.high || summary.counts.medium ? 1 : 0);
