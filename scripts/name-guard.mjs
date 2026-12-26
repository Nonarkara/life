// The name guard. One product, one name.
//
// The owner's ruling of 26 December 2026 names the game 2524: the Thai year, 1981, in which every
// life begins. It retires Life2.0. The ruling of 4 December 2026 gave it one name, and the
// motto is that name: "2524 — What if you could live your life all over
// again?". Three older names were retired by that ruling. A retired name is
// not deleted from the repository when it is retired; it survives in whatever
// tag nobody re-read — a social description, a card, a dead translation row.
//
// Two rules that can fail:
//
//   1. No retired name appears in anything the build ships (dist/).
//   2. Every route's <title>, og:title and twitter:title are the one name.
//
//   node scripts/name-guard.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

// The one name, and the names the ruling retired.
export const ONE_NAME = '2524 — What if you could live your life all over again?';
export const RETIRED = [
  'Life2.0',
  'A playable life',
  'A life is waiting for you',
  '2524 — Session order',
];

// The routes that must carry the one name.
const ROUTES = ['start/index.html', 'intake/index.html', 'course/index.html'];

const SCAN = new Set(['.html', '.js', '.css', '.json', '.webmanifest']);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (SCAN.has(extname(entry))) out.push(full);
  }
  return out;
}

const failures = [];
const fail = (rule, where, what) => failures.push({ rule, where, what });

// ---- rule 1: no retired name ships
const files = walk(DIST);
let scanned = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  scanned++;
  for (const name of RETIRED) {
    const at = text.indexOf(name);
    if (at < 0) continue;
    const line = text.slice(0, at).split('\n').length;
    fail(1, `${relative(ROOT, file)}:${line}`, `a retired name ships: ${JSON.stringify(name)}`);
  }
}

// ---- rule 2: the one name is the title of every route
for (const route of ROUTES) {
  const file = join(DIST, route);
  let html;
  try { html = readFileSync(file, 'utf8'); }
  catch { fail(2, route, 'the route is missing from dist/'); continue; }
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? null;
  if (title !== ONE_NAME) fail(2, route, `<title> is ${JSON.stringify(title)}, not the one name`);
  for (const prop of ['og:title', 'twitter:title']) {
    const found = html.match(new RegExp(`<meta[^>]+(?:property|name)="${prop}"[^>]+content="([^"]*)"`))?.[1]
      ?? html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="${prop}"`))?.[1]
      ?? null;
    if (found !== ONE_NAME) fail(2, route, `${prop} is ${JSON.stringify(found)}, not the one name`);
  }
}

for (const f of failures) console.log(`  rule ${f.rule} ${f.where}  ${f.what}`);
console.log(`\n${scanned} shipped files scanned · ${ROUTES.length} routes checked · ${failures.length} failure(s)`);
process.exit(failures.length ? 1 : 0);
