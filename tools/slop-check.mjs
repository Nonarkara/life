#!/usr/bin/env node
// slop-check.mjs — the runtime law for the families this repo has no instrument for.
//
// It does not replace scripts/msh-audit.mjs or scripts/audit-product.mjs, and it
// does not re-implement the Non-Slop scanner. Those own the generic slop and
// geometry budgets. This one measures what they do not, because the gap is not
// the generic detectors — it is the trilingual, form, print and duplicate-section
// law that only bites a product like this one.
//
//   node tools/slop-check.mjs <url>              audit a live page
//   node tools/slop-check.mjs --serve <dir>     audit a directory (self-test)
//   node tools/slop-check.mjs <url> --shots      also write screenshots
//   node tools/slop-check.mjs <url> --out <dir>  where the evidence packet goes
//
// It emits evidence, never a score. Exit 2 = an S0 is present, 1 = an S1 is
// present, 0 = clean. Every finding names a selector and a measurement.
//
// The laws it measures and where they come from:
//   TH-01/02/03  Thai layout: lang, line-height, tracking, italic
//   FM-01/02/03  forms: focus zoom, labels, input mode
//   AX-04/06/07  one h1, viewport meta, lang
//   MO-07        a reduced-motion path
//   SP-01        horizontal overflow
//   SP-03        duplicated sections
//   SP-12        text spilling out of its box
//   SP-14        scroll traps
//   PR-01/02     a print path: @page and a print stylesheet
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const argv = process.argv.slice(2);
const flag = name => argv.includes(name);
const valueOf = name => {
  const at = argv.indexOf(name);
  if (at === -1) return null;
  const next = argv[at + 1];
  return next && !next.startsWith('--') ? next : null;
};

const SERVE = valueOf('--serve');
const SERVE_PATH = valueOf('--path') ?? '/index.html';
const URL_ = SERVE ? null : argv.find(a => !a.startsWith('--'));
const OUT = valueOf('--out') ?? path.join('review', 'slop');
const SHOTS = flag('--shots');
const WIDE = flag('--wide');

if (!URL_ && !SERVE) {
  console.error('usage: node tools/slop-check.mjs <url> [--out dir] [--shots] [--wide]');
  console.error('       node tools/slop-check.mjs --serve <dir> [--out dir] [--shots]');
  process.exit(64);
}

const VIEWPORTS = [[390, 844], [1024, 768], [1440, 900]].concat(WIDE ? [[1920, 1080]] : []);

// Playwright is a devDependency of this repo. PLAYWRIGHT_MODULE lets a machine
// point at another copy, the same way the browser probes do.
const PW = process.env.PLAYWRIGHT_MODULE ?? 'playwright';
let chromium;
try {
  ({chromium} = await import(PW));
} catch (error) {
  console.error(`slop-check needs playwright. Run: npm ci && npx playwright install chromium`);
  console.error(`(${error.message})`);
  process.exit(70);
}

const serveDir = async dir => {
  const server = http.createServer((request, response) => {
    const requested = decodeURIComponent(request.url.split('?')[0]);
    // A redirect, not a rewrite. If the document is served at a path that does
    // not match its own relative URLs, its stylesheet 404s and the page is
    // measured with no CSS at all — which is how a canvas reads as 1120px
    // wide on a 390px screen.
    if (requested === '/' && SERVE_PATH !== '/index.html') {
      response.writeHead(302, {location: SERVE_PATH}).end();
      return;
    }
    const target = path.join(dir, requested === '/' ? 'index.html' : requested.replace(/^\//, ''));
    if (!target.startsWith(path.resolve(dir))) {
      response.writeHead(403).end();
      return;
    }
    try {
      const body = fs.readFileSync(target);
      const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg'};
      response.writeHead(200, {'content-type': types[path.extname(target).toLowerCase()] ?? 'application/octet-stream'});
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  return {server, origin: `http://127.0.0.1:${port}`};
};

const {server, origin} = SERVE ? await serveDir(path.resolve(SERVE)) : {server: null, origin: URL_};
const TARGET = SERVE ? origin : URL_;

// Every measurement runs in the page. It reads the DOM and computed styles; it
// never clicks, never scrolls for a finding and never mutates the document
// except for the optional scroll sweep, which restores what it changed.
const MEASURE = async () => {
  const doc = document.documentElement;
  const vw = doc.clientWidth;
  const vh = innerHeight;
  const findings = [];
  const advisory = [];
  const add = (pattern, severity, selector, evidence, fix) => findings.push({pattern, severity, selector, evidence, fix});
  const note = (pattern, selector, evidence) => advisory.push({pattern, selector, evidence});

  const sel = element => {
    if (!element || element === document.body) return 'body';
    let s = element.tagName.toLowerCase();
    if (element.id) return `${s}#${element.id}`;
    if (typeof element.className === 'string' && element.className) s += `.${element.className.trim().split(/\s+/).slice(0, 3).join('.')}`;
    const parent = element.parentElement;
    if (parent && parent !== document.body) {
      const index = [...parent.children].indexOf(element) + 1;
      s = `${parent.tagName.toLowerCase()}>${s}:nth-child(${index})`;
    }
    return s;
  };

  // Thai letters and marks only. U+0E3F is the baht sign: it sits in the Thai
  // block but it is a currency symbol, not the script, and treating a price as
  // Thai text is a false positive on every money readout in the product.
  const THAI = /[\u0E01-\u0E3E\u0E40-\u0E4E]/;
  const CJK = /[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;
  const langOf = element => {
    let node = element;
    while (node) {
      const lang = node.getAttribute?.('lang');
      if (lang) return lang.toLowerCase();
      node = node.parentElement;
    }
    return (doc.lang || '').toLowerCase();
  };

  // TH-01/02/03 — Thai and CJK typography.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  const thaiNodes = [];
  while ((node = walker.nextNode())) {
    const text = node.textContent;
    if (!text || !text.trim()) continue;
    const element = node.parentElement;
    if (!element) continue;
    // A language switch names each language in its own script by design
    // (the guide's LN-02). An <option> is a label for another language.
    if (element.closest('option')) continue;
    const isThai = THAI.test(text);
    const isCjk = CJK.test(text);
    if (!isThai && !isCjk) continue;
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize) || 16;
    const lineHeight = parseFloat(style.lineHeight);
    const ratio = lineHeight ? lineHeight / size : 1.2;
    const heading = /^H[1-6]$/.test(element.tagName);
    const lang = langOf(element);
    const scriptOk = isThai ? lang.startsWith('th') : lang.startsWith('zh') || lang.startsWith('ja') || lang.startsWith('ko');
    if (!scriptOk) add('TH-01', 'S1', sel(element), {text: text.trim().slice(0, 30), lang: lang || null}, 'lang on the block: lang="th" or lang="zh-Hans"');
    if (isThai) {
      if (ratio < 1.3) add('TH-02', 'S1', sel(element), {ratio: +ratio.toFixed(2), role: heading ? 'heading' : 'body'}, 'Thai line-height ≥1.3 heading, ≥1.5 body');
      else if (ratio < 1.5 && !heading) add('TH-02', 'S1', sel(element), {ratio: +ratio.toFixed(2), role: 'body'}, 'Thai body line-height ≥1.5');
    }
    if (style.letterSpacing !== '0px' && style.letterSpacing !== 'normal') add('TH-03', 'S1', sel(element), {letterSpacing: style.letterSpacing}, 'no letter-spacing on Thai or CJK');
    if (style.fontStyle === 'italic') add('TH-03', 'S1', sel(element), {italic: true}, 'no synthetic italic on Thai or CJK');
    thaiNodes.push({sel: sel(element), lang, ratio: +ratio.toFixed(2)});
  }
  if (thaiNodes.length) note('TH-CENSUS', 'thai text nodes', {count: thaiNodes.length, sample: thaiNodes.slice(0, 6)});

  // FM-01/02/03 — form geometry.
  const fields = [...document.querySelectorAll('input,select,textarea')].filter(el => {
    if (el.type === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
  for (const field of fields) {
    const style = getComputedStyle(field);
    if (vw <= 430 && (parseFloat(style.fontSize) || 0) < 16) {
      add('FM-01', 'S1', sel(field), {fontSize: style.fontSize}, '≥16px on focusable fields: Safari zooms on focus and the layout bleeds');
    }
    const labelled = field.labels?.length > 0
      || (field.id && document.querySelector(`label[for="${CSS.escape(field.id)}"]`))
      || field.closest('label')
      || field.getAttribute('aria-label')
      || field.getAttribute('aria-labelledby');
    if (!labelled) add('FM-02', 'S1', sel(field), {placeholder: field.getAttribute('placeholder') ?? null}, 'a real <label> or an accessible name; a placeholder is not a label');
    const text = field.value ?? field.placeholder ?? '';
    if (THAI.test(text) && field.getAttribute('autocapitalize') !== 'off') {
      add('FM-03', 'S2', sel(field), {autocapitalize: field.getAttribute('autocapitalize')}, 'autocapitalize="off" on a Thai field');
    }
  }

  // AX-04 — heading hierarchy. The count is a document rule, not a visibility
  // rule: a heading inside a section that is hidden at boot still counts.
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')];
  const h1s = headings.filter(el => el.tagName === 'H1');
  if (h1s.length === 0) add('AX-04', 'S1', 'h1', {count: 0}, 'one h1 per page');
  if (h1s.length > 1) add('AX-04', 'S1', 'h1', {count: h1s.length}, 'one h1 per page');
  let previous = 0;
  for (const heading of headings) {
    const level = Number(heading.tagName.slice(1));
    if (previous && level > previous + 1) {
      add('AX-04', 'S1', sel(heading), {tag: heading.tagName, previous: `h${previous}`}, 'no skipped heading levels');
    }
    previous = level;
  }

  // AX-06 — viewport meta.
  const viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) add('AX-06', 'S1', 'head', {viewportMeta: false}, 'add a viewport meta');
  else {
    const content = viewport.content || '';
    if (!/width=device-width/.test(content)) add('AX-06', 'S1', 'meta[viewport]', {content}, 'width=device-width');
    if (!/initial-scale\s*=\s*1/.test(content)) add('AX-06', 'S2', 'meta[viewport]', {content}, 'initial-scale=1');
    if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/.test(content)) add('AX-06', 'S1', 'meta[viewport]', {content}, 'allow zoom: user-scalable=no is a S1');
  }

  // AX-07 — a lang on the document.
  if (!doc.getAttribute('lang')) add('AX-07', 'S1', 'html', {lang: null}, 'lang on <html>');

  // SP-01 — horizontal overflow.
  const overflowX = doc.scrollWidth - vw;
  if (overflowX > 2) {
    const offenders = [];
    for (const element of document.querySelectorAll('body *')) {
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0) continue;
      if (rect.right > vw + 1 || rect.left < -1) {
        let clipped = false;
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
          const overflowXValue = getComputedStyle(parent).overflowX;
          if (/hidden|clip|auto|scroll/.test(overflowXValue)) { clipped = true; break; }
        }
        if (!clipped) offenders.push({sel: sel(element), left: Math.round(rect.left), right: Math.round(rect.right)});
      }
    }
    add('SP-01', 'S0', 'html', {overflowX, offenders: offenders.slice(0, 10)}, 'fix the offender at source; body clip is a guard, not the fix');
  }

  // SP-12 — text spilling out of its box.
  for (const element of document.querySelectorAll('p,h1,h2,h3,h4,li,td,th,button,a,span,label')) {
    if (element.children.length) continue;
    if (!element.textContent.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(element);
    const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
    if (!rects.length) continue;
    const left = Math.min(...rects.map(rect => rect.left));
    const right = Math.max(...rects.map(rect => rect.right));
    const bottom = Math.max(...rects.map(rect => rect.bottom));
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const paddingRight = parseFloat(style.paddingRight) || 0;
    const paddingBottom = parseFloat(style.paddingBottom) || 0;
    const spillsRight = right > box.right - paddingRight + 2;
    const spillsDown = bottom > box.bottom - paddingBottom + 2;
    // Horizontal spill is always a defect. Vertical spill only is when the text
    // is actually cut: a display setting with line-height:1 on a single line
    // puts the glyph's descent below the line box without clipping anything.
    const lines = new Set([...range.getClientRects()].filter(rect => rect.height > 0).map(rect => Math.round(rect.top))).size;
    const clips = /hidden|clip/.test(style.overflowY);
    if (spillsRight) {
      add('SP-12', 'S1', sel(element), {
        spillRight: Math.round(right - (box.right - paddingRight)),
        spillBottom: Math.round(bottom - (box.bottom - paddingBottom)),
        text: element.textContent.trim().slice(0, 30)
      }, 'overflow-wrap:anywhere on user text; grapheme-safe truncation; never a fixed height on text');
    } else if (spillsDown && clips) {
      add('SP-12', 'S1', sel(element), {
        spillBottom: Math.round(bottom - (box.bottom - paddingBottom)),
        lines, clips: true,
        text: element.textContent.trim().slice(0, 30)
      }, 'the last line is cut: give the box the room its lines need');
    } else if (spillsDown && lines > 1) {
      // Not cut, but the lines are set so tight that the descenders of one
      // line reach the ascenders of the next. That is a leading question, and
      // whether it is a defect is the owner's: STYLE.md may name the setting.
      note('SP-12', sel(element), {spillBottom: Math.round(bottom - (box.bottom - paddingBottom)), lines, clips: false, note: 'tight leading: the lines nearly touch'});
    } else if (spillsDown) {
      note('SP-12', sel(element), {spillBottom: Math.round(bottom - (box.bottom - paddingBottom)), lines, clips: false});
    }
  }

  // SP-03 — duplicated sections, by character 3-gram so Thai and CJK count.
  // Only top-level blocks are compared: a section inside a section has the
  // same text as its parent, and that is not a duplicate.
  const blocks = [...document.querySelectorAll('section, article, main > div')].filter(block =>
    !block.parentElement?.closest('section, article, main > div'));
  const sections = blocks.map(block => (block.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase());
  const grams = text => {
    const set = new Set();
    for (let i = 0; i < text.length - 2; i++) set.add(text.slice(i, i + 3));
    return set;
  };
  const substantial = text => {
    const words = text.split(/\s+/).filter(Boolean).length;
    return THAI.test(text) || CJK.test(text) ? text.length >= 350 : words >= 180;
  };
  for (let i = 0; i < sections.length; i++) {
    for (let j = i + 1; j < sections.length; j++) {
      if (!sections[i] || !sections[j]) continue;
      const a = grams(sections[i]);
      const b = grams(sections[j]);
      let shared = 0;
      for (const gram of a) if (b.has(gram)) shared++;
      const containment = shared / Math.max(1, Math.min(a.size, b.size));
      if (containment > 0.9 && substantial(sections[i]) && substantial(sections[j])) {
        add('SP-03', 'S0', `sections[${i},${j}]`, {containment: +containment.toFixed(2)}, 'every section answers a question no other answers');
      } else if (containment > 0.8) {
        add('SP-03', 'S1', `sections[${i},${j}]`, {containment: +containment.toFixed(2)}, 'look at these two sections');
      }
    }
  }

  // MO-07 — a reduced-motion path. A CSS media block is the full path; a
  // matchMedia check in the page's own scripts honours the preference for
  // scripted motion, which is better than nothing and must not be reported as
  // a missing path.
  let reducedMotion = false;
  let motionInScript = false;
  for (const sheet of document.styleSheets) {
    try {
      if ([...sheet.cssRules].some(rule => (rule.cssText || '').includes('prefers-reduced-motion'))) reducedMotion = true;
    } catch { /* a cross-origin sheet cannot be read */ }
  }
  if (!reducedMotion) {
    // The module graph is not in <script src> tags: boot.js imports the game
    // bundle. Enumerate what the page actually fetched.
    const sources = [...document.querySelectorAll('script')].map(script => script.textContent || '');
    const urls = [...new Set([...document.querySelectorAll('script')].map(script => script.src).filter(Boolean))];
    urls.push(...performance.getEntriesByType('resource').map(entry => entry.name).filter(url => url.includes('.js')));
    for (const url of new Set(urls)) {
      if (!url.startsWith(location.origin)) continue;
      try {
        const body = await fetch(url).then(response => response.text());
        if (body.includes('prefers-reduced-motion')) motionInScript = true;
      } catch { /* a script that cannot be read cannot be proved either way */ }
    }
    for (const source of sources) if (source.includes('prefers-reduced-motion')) motionInScript = true;
  }
  if (!reducedMotion && !motionInScript) add('MO-07', 'S1', 'styles', {reducedMotion: false, motionInScript: false}, 'a prefers-reduced-motion path');
  else if (!reducedMotion) add('MO-07', 'S2', 'styles', {reducedMotion: false, motionInScript: true}, 'the preference is honoured in script only; a CSS path is still missing');

  // PR-01/02 — a print path.
  let pageRule = false;
  let printRule = false;
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of [...sheet.cssRules]) {
        const text = rule.cssText || '';
        if (text.includes('@page')) pageRule = true;
        if (text.includes('@media') && text.includes('print')) printRule = true;
      }
    } catch { /* ignore */ }
  }
  if (!pageRule) add('PR-01', 'S2', 'styles', {atPage: false}, 'an @page size for the printed report');
  if (!printRule) add('PR-02', 'S2', 'styles', {printMedia: false}, 'a @media print block: hide chrome, light tokens, keep the map');

  return {
    findings,
    advisory,
    meta: {vw, vh, overflowX, lang: doc.lang, pageHeight: doc.scrollHeight, viewportHeights: +(doc.scrollHeight / vh).toFixed(1)}
  };
};

// SP-14 — the scroll sweep runs outside the page measurement so it can restore
// what it changed.
const SWEEP = async () => {
  const sel = element => {
    if (!element || element === document.body) return 'body';
    let s = element.tagName.toLowerCase();
    if (element.id) return `${s}#${element.id}`;
    if (typeof element.className === 'string' && element.className) s += `.${element.className.trim().split(/\s+/).slice(0, 3).join('.')}`;
    return s;
  };
  const previous = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = 'auto';
  const vh = innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  let last = -1;
  let stalls = 0;
  let monotonic = true;
  for (let i = 0; i < 20; i++) {
    scrollTo(0, Math.round(i * max / 19));
    const y = scrollY;
    if (y < last - 2) monotonic = false;
    if (Math.abs(y - last) < 2 && y < max - 2) stalls++;
    last = y;
  }
  scrollTo(0, 0);
  document.documentElement.style.scrollBehavior = previous;
  const inner = [...document.querySelectorAll('*')].filter(el => {
    const style = getComputedStyle(el);
    return /auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2;
  }).map(el => ({sel: sel(el), screens: +(el.scrollHeight / el.clientHeight).toFixed(2)}));
  return {monotonic, stalls, reachedBottom: last >= max - 2, innerScrollers: inner.slice(0, 5)};
};

const browser = await chromium.launch({headless: true});
const findings = [];
const advisory = [];
const shots = [];
const pages = [];

for (const [width, height] of VIEWPORTS) {
  const page = await browser.newPage({viewport: {width, height}});
  const consoleErrors = [];
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 200));
  });
  await page.goto(TARGET, {waitUntil: 'networkidle', timeout: 30000}).catch(() => {});
  await page.waitForLoadState('load', {timeout: 10000}).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  // Settle. A canvas that has not been resized to the viewport yet reads as a
  // 1120px overflow on a 390px screen. Measuring a page that is still booting
  // measures the boot, not the product. Three consecutive identical samples
  // and at least 1.2s, so a page that has not started yet cannot pass as stable.
  let signature = '';
  let stable = 0;
  const startedAt = Date.now();
  for (let attempt = 0; attempt < 60; attempt++) {
    const current = await page.evaluate(() => {
      const canvases = [...document.querySelectorAll('canvas')].map(canvas => Math.round(canvas.getBoundingClientRect().width)).join(',');
      const painted = document.querySelectorAll('body *').length;
      return `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}|${canvases}|${painted}`;
    }).catch(() => '');
    if (current && current === signature) stable++;
    else stable = 0;
    signature = current;
    if (stable >= 3 && Date.now() - startedAt > 1200) break;
    await page.waitForTimeout(200);
  }
  const result = await page.evaluate(MEASURE);
  for (const finding of result.findings) findings.push({...finding, viewport: width});
  for (const item of result.advisory) advisory.push({...item, viewport: width});
  const sweep = await page.evaluate(SWEEP);
  if (!sweep.monotonic || sweep.stalls > 2 || !sweep.reachedBottom) {
    findings.push({pattern: 'SP-14', severity: 'S0', viewport: width, selector: 'html', evidence: sweep, fix: 'no scroll-jacking; a cooperative gesture for embedded maps'});
  }
  if (sweep.innerScrollers.length) {
    advisory.push({pattern: 'SP-14', viewport: width, selector: 'inner scrollers', evidence: sweep.innerScrollers});
  }
  if (SHOTS) {
    const file = path.join(OUT, `slop-${width}.png`);
    fs.mkdirSync(OUT, {recursive: true});
    await page.screenshot({path: file});
    shots.push(file);
  }
  pages.push({viewport: width, height, ...result.meta, sweep, consoleErrors});
  await page.close();
}
await browser.close();
if (server) server.close();

const bySeverity = severity => findings.filter(finding => finding.severity === severity).length;
const report = {
  target: TARGET,
  widths: VIEWPORTS.map(([width]) => width),
  generatedAt: new Date().toISOString(),
  counts: {S0: bySeverity('S0'), S1: bySeverity('S1'), S2: bySeverity('S2'), advisory: advisory.length},
  findings,
  advisory,
  pages,
  shots
};

fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(path.join(OUT, 'geometry.json'), JSON.stringify(report, null, 1) + '\n');

const lines = [
  '# Slop check — the families this repo has no other instrument for',
  '',
  `Target: ${TARGET}`,
  `Widths: ${report.widths.join(', ')}`,
  `Generated: ${report.generatedAt}`,
  '',
  `**S0 ${report.counts.S0} · S1 ${report.counts.S1} · S2 ${report.counts.S2} · advisory ${report.counts.advisory}**`,
  ''
];
if (!findings.length) lines.push('No finding. The measured families are clean at every width.');
for (const finding of findings) {
  lines.push(`- **${finding.severity} ${finding.pattern}** @${finding.viewport} \`${finding.selector}\` — ${JSON.stringify(finding.evidence)}`);
  lines.push(`  - ${finding.fix}`);
}
if (advisory.length) {
  lines.push('', '## Advisory');
  for (const item of advisory) lines.push(`- ${item.pattern} @${item.viewport} \`${item.selector}\` — ${JSON.stringify(item.evidence)}`);
}
lines.push('', '## Unverified', '', '- The page was not clicked through. A finding here is a measurement, not a review.');
fs.writeFileSync(path.join(OUT, 'REPORT.md'), lines.join('\n') + '\n');

for (const finding of findings) console.log(`${finding.severity} ${finding.pattern} @${finding.viewport} ${finding.selector} ${JSON.stringify(finding.evidence)}`);
console.log(`SUMMARY S0=${report.counts.S0} S1=${report.counts.S1} S2=${report.counts.S2} advisory=${report.counts.advisory} out=${OUT}`);
process.exit(report.counts.S0 ? 2 : report.counts.S1 ? 1 : 0);
