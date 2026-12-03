// A probe, not an instrument: which rule is really governing this element?
//   node scripts/probe-tap-target.mjs "Household buffer history" [route] [width]
// It prints; it never fails. The gate on tap targets is measure-tap inside
// scripts/audit-product.mjs.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, realpath } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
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
const needle = process.argv[2] || '';
const route = process.argv[3] || '/course/';
const width = Number(process.argv[4] || 390);

const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width, height: 844 } });
await page.goto(BASE + route);
await page.waitForTimeout(2500);
const found = await page.evaluate(needle => {
  const out = [];
  for (const el of document.querySelectorAll('summary,button,a,select,input')) {
    const label = (el.innerText || el.getAttribute('aria-label') || '').trim();
    if (needle && !label.includes(needle)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(el);
    out.push({
      tag: el.tagName, label: label.slice(0, 40),
      cls: (el.className || '').toString().slice(0, 40),
      parent: (el.parentElement?.className || el.parentElement?.id || el.parentElement?.tagName || '').toString().slice(0, 40),
      box: [Math.round(r.width), Math.round(r.height)],
      minHeight: cs.minHeight, minWidth: cs.minWidth, display: cs.display,
      padding: cs.padding, lineHeight: cs.lineHeight, fontSize: cs.fontSize
    });
  }
  return out;
}, needle);
console.log(JSON.stringify(found, null, 1));
await b.close();
server.close();
