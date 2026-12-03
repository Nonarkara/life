// A one-off measurement: what is the motto's real line-height in each
// language, and does the Thai setting fit?
//
//   node scripts/probe-motto.mjs
//
// It prints; it never fails. The gate on Thai typography is a human and
// native-reader judgement, and this only supplies the numbers for it.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, realpath } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const OUT = await realpath(join(ROOT, 'out'));
const server = createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = resolve(OUT, '.' + p);
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    f = await realpath(f);
    res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
    res.end(await readFile(f));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;

const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const lang of ['en', 'th', 'zh-CN', 'ja', 'ko']) {
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(language => {
    try { localStorage.setItem('life-preferences-v1', JSON.stringify({ language, size: 'normal', motion: false, stage: 'painted', v: 2 })); } catch { }
  }, lang);
  await page.goto(BASE + '/start/');
  await page.waitForTimeout(2200);
  const measured = await page.evaluate(() => {
    const h1 = document.querySelector('h1.motto');
    if (!h1) return null;
    const cs = getComputedStyle(h1);
    const r = h1.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(h1);
    const lines = [...range.getClientRects()].filter(q => q.width > 0 && q.height > 0);
    const fs = parseFloat(cs.fontSize);
    // Does the line box cut the ink? Thai puts tone marks above the
    // consonant, so the glyph box reaching past the line box is a clipped
    // mark, not a flourish.
    const ink = lines.length
      ? { top: Math.min(...lines.map(q => q.top)), bottom: Math.max(...lines.map(q => q.bottom)) }
      : null;
    return {
      text: (h1.innerText || '').trim().slice(0, 60),
      title: document.title,
      fontSize: Math.round(fs),
      lineHeight: cs.lineHeight,
      ratio: +(parseFloat(cs.lineHeight) / fs).toFixed(2),
      lines: lines.length,
      boxHeight: Math.round(r.height),
      fontFamily: cs.fontFamily.split(',')[0].replace(/["']/g, ''),
      // The element's own box vs the glyph box it contains.
      inkOverhangTop: ink ? +(ink.top - r.top).toFixed(1) : null,
      inkOverhangBottom: ink ? +(r.bottom - ink.bottom).toFixed(1) : null
    };
  });
  console.log(lang.padEnd(6), JSON.stringify(measured));
  await page.close();
}
await b.close();
server.close();
