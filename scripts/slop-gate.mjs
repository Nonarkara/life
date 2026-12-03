// The design-slop checker, run over every route the product ships, as ONE
// step of the release path.
//
// Before this, the repo shipped `tools/slop-check.mjs` and nobody ran it: it
// reported 3 S1 findings on the manual route and 4 on the intake form, and
// those findings sat in a directory nobody read. A checker that reports
// findings nobody sees is a reporter wearing a gate's name.
//
//   node scripts/slop-gate.mjs [--out review/slop]
//
// It runs the shipped checker over each route against the built tree and
// fails on S0 or S1. S2 (a minor tell) and advisories are printed, not
// gated: the guide calls them tells, and gating every tell is how a gate
// cries wolf.
//
// The checker serves `out/` itself, so it measures the bytes the build
// produced and not whatever a preview server happens to be holding.
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Every route the product ships to a reader.
const ROUTES = [
  { path: '/start/index.html', name: 'start' },
  { path: '/intake/index.html', name: 'intake' },
  { path: '/course/index.html', name: 'course' }
];

const outArg = process.argv.indexOf('--out');
const OUT = outArg > -1 ? process.argv[outArg + 1] : 'review/slop';
if (!existsSync('out/build.json')) {
  console.error('out/build.json is missing — run npm run build first');
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

let blocking = 0;
let total = { S0: 0, S1: 0, S2: 0, advisory: 0 };
for (const route of ROUTES) {
  const result = spawnSync('node', ['tools/slop-check.mjs', '--serve', 'out', '--path', route.path, '--out', join(OUT, route.name)], {
    encoding: 'utf8',
    timeout: 600_000
  });
  if (result.error) {
    console.error(route.name + ': the checker did not run — ' + result.error.message);
    blocking++;
    continue;
  }
  const output = (result.stdout || '') + (result.stderr || '');
  const summary = output.match(/SUMMARY S0=(\d+) S1=(\d+) S2=(\d+) advisory=(\d+)/);
  if (!summary) {
    console.error(route.name + ': the checker printed no summary — refusing to call this route clean');
    console.error(output.trim().split('\n').slice(-6).join('\n'));
    blocking++;
    continue;
  }
  const counts = { S0: +summary[1], S1: +summary[2], S2: +summary[3], advisory: +summary[4] };
  for (const key of Object.keys(total)) total[key] += counts[key];
  // The S0 and S1 lines, so a failure says what it is.
  const majors = output.split('\n').filter(l => /^S[01]\s/.test(l));
  for (const line of majors) console.log(route.name + ': ' + line);
  console.log(`${route.name}: S0 ${counts.S0} · S1 ${counts.S1} · S2 ${counts.S2} · advisory ${counts.advisory}`);
  blocking += counts.S0 + counts.S1;
}
console.log(`S0 ${total.S0} · S1 ${total.S1} · S2 ${total.S2} · advisory ${total.advisory} · evidence in ${OUT}`);
if (blocking) {
  console.log(`${blocking} blocking. S0 is a blocker; S1 must be fixed or waived in docs/design/slop-allowlist.json.`);
  process.exit(1);
}
console.log('No S0 and no S1 on any route.');
