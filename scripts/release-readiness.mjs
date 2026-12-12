// RELEASE-READINESS.md is DERIVED, not written.
//
// It reads the manifest of instruments, the two gate verdicts and the build
// stamp, and it writes what they say. A readiness document written by hand is
// a claim wearing a document's clothes: it goes stale the moment the code
// moves, and nothing notices. This one cannot disagree with the gates,
// because it is made of them.
//
//   node scripts/release-readiness.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { LANGUAGES } from './lib/gate-budgets.mjs';
import { readShippedPaths, classifyBacklog, describeBacklog } from './lib/backlog-scope.mjs';

const read = (path, fallback = null) => {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return fallback; }
};

const manifest = read('scripts/instruments.json', { instruments: [], roles: {} });
const build = read('out/build.json', null);
const product = read('review/product-audit/report.json', null);
// The geometry sweep reads every language this product ships. The roll-up says
// which languages were read; each language's own verdict file holds its
// findings. A language that was never read is not a clean screen — it is a
// screen nobody looked at.
const mshRoll = read('review/msh-geometry/verdicts.json', null);
const mshLangs = (mshRoll?.languages ?? []).map(l => ({ ...l, detail: read('review/msh-geometry/' + l.lang + '/verdict.json', null) }));
const mshMissing = LANGUAGES.filter(lang => !mshLangs.some(l => l.lang === lang));
const mshCounts = mshLangs.reduce((sum, l) => ({
  high: sum.high + (l.counts?.high ?? 0),
  medium: sum.medium + (l.counts?.medium ?? 0),
  low: sum.low + (l.counts?.low ?? 0)
}), { high: 0, medium: 0, low: 0 });
const mshFindings = mshLangs.flatMap(l => (l.detail?.findings ?? []).map(f => ({ ...f, what: l.lang + ': ' + f.what })));
const live = read('review/product-audit-live/report.json', null);
const receipt = read('review/deploy-receipt.json', null);
// The design-slop checker's own evidence, one file per route. Its counts are
// read from the file the checker wrote, not re-derived here.
const SLOP_ROUTES = ['start', 'intake', 'course'];
const slop = SLOP_ROUTES.map(route => ({ route, ...read('review/slop/' + route + '/geometry.json', {}) }));
const slopCounts = slop.reduce((sum, s) => ({
  S0: sum.S0 + (s.counts?.S0 ?? 0),
  S1: sum.S1 + (s.counts?.S1 ?? 0),
  S2: sum.S2 + (s.counts?.S2 ?? 0),
  advisory: sum.advisory + (s.counts?.advisory ?? 0)
}), { S0: 0, S1: 0, S2: 0, advisory: 0 });
const slopMeasured = slop.every(s => s.counts);

// The design law's own queue. `npm run check:slop` prints its size as one
// number, and the law scans the whole project — so that number counts the
// evidence this project writes about itself and the source art the build
// turns into something else. This says where each entry actually is, by asking
// the built tree. It is a reading, not a gate: the checker still fails on
// anything new, anywhere.
const backlog = classifyBacklog(read('non-slop-baseline.json', { entries: [] })?.entries, readShippedPaths('out'));

const gates = manifest.instruments.filter(i => i.role === 'gate');
const inPath = gates.filter(i => i.inVerify);
const records = manifest.instruments.filter(i => i.role === 'release-record');
const reporters = manifest.instruments.filter(i => i.role === 'reporter');

// A verdict is only a verdict if the evidence is the current build.
const current = id => !!build && !!id && id === build.build;
const productCurrent = current(product?.summary?.build);
const mshCurrent = current(mshRoll?.build);

const verdict = !product || !mshRoll
  ? 'NOT MEASURED'
  : mshMissing.length
    ? 'NOT MEASURED'
    : (productCurrent && mshCurrent)
      ? (product.summary.counts.high || mshCounts.high ? 'BLOCK'
        : (product.summary.counts.medium || mshCounts.medium ? 'REVISE' : 'PASS'))
      : 'STALE';

const blockers = [
  ...(product && !productCurrent ? ['the product audit was taken against build ' + (product.summary?.build ?? 'unknown') + ', not the build on disk (' + (build?.build ?? 'unknown') + ')'] : []),
  ...(mshRoll && !mshCurrent ? ['the MSH audit was taken against build ' + (mshRoll.build ?? 'unknown') + ', not the build on disk (' + (build?.build ?? 'unknown') + ')'] : []),
  ...mshMissing.map(lang => 'the MSH sweep did not read ' + lang + ' — a language nobody looked at is not a clean screen'),
  ...(product?.findings || []).filter(f => f.severity === 'high').map(f => 'high · product audit · ' + f.what),
  ...mshFindings.filter(f => f.severity === 'high').map(f => 'high · MSH audit · ' + f.what),
  ...(product?.findings || []).filter(f => f.severity === 'medium').map(f => 'medium · product audit · ' + f.what),
  ...mshFindings.filter(f => f.severity === 'medium').map(f => 'medium · MSH audit · ' + f.what),
  ...(slopMeasured ? [] : ['the design-slop checker has not been run over every route — the evidence is missing'])
];

// A release record is CURRENT only if it can prove it. A record whose capture
// carries no build id cannot prove anything about the build in front of you;
// it is a record of what was checked on the day, and it says so.
//
// A record that DOES assert its capture's build id is run, so this document
// reports what the record says rather than what it is described as saying.
// A description of a check is not a check.
const runRecord = r => {
  if (r.supersededBy || r.historical) return null;
  const run = r.file.endsWith('.py')
    ? spawnSync('python3', ['scripts/' + r.file], { encoding: 'utf8', timeout: 120_000 })
    : spawnSync('node', ['scripts/' + r.file], { encoding: 'utf8', timeout: 120_000 });
  if (run.error) return { state: 'could not run', detail: run.error.message };
  const output = ((run.stdout || '') + (run.stderr || '')).trim();
  if (run.status === 0) return { state: 'passes', detail: output.split('\n').filter(Boolean).slice(-1)[0] || '' };
  const why = (output.split('\n').filter(Boolean).slice(-1)[0] || '').replace(/^AssertionError:\s*/, '');
  return { state: 'RED', detail: why };
};
const recordRuns = new Map(records.map(r => [r.file, runRecord(r)]));
const recordCurrency = r => {
  if (r.supersededBy) return 'superseded — ' + r.supersededBy;
  if (r.historical) return 'historical — no build id in its capture; evidence of that audit, not of this build';
  const run = recordRuns.get(r.file);
  const state = run ? run.state : 'not run';
  const detail = run?.detail ? ' — ' + run.detail : '';
  return `${state}${detail}`;
};

// The language the MSH sweep actually read. Thai, Chinese, Japanese and
// Korean lay out differently; a verdict that does not name its language is a
// verdict about nothing in particular.
const mshLang = mshLangs.length
  ? mshLangs.map(l => l.lang).join(', ')
  : 'not recorded';

// The deployed site. The gates measure the tree on disk; until the bytes
// reach the host, the two are different products. The receipt is derived by
// `node scripts/deploy-receipt.mjs`, which compares the build id baked into
// the artefact against the one the host serves.
const liveBuild = live?.summary?.build ?? null;
const liveNote = !live
  ? 'not measured — the live audit has not been run'
  : liveBuild
    ? `measured against build ${liveBuild}${liveBuild === build?.build ? ' (the same build as this tree)' : ' (an older build than the tree on disk)'}`
    : `last measured ${live.summary?.when ?? 'at an unknown time'} — that capture carries no build id`;

const deployState = receipt?.state ?? 'not checked';
// A receipt describes the tree as it was when the receipt was taken. If the
// tree has been rebuilt since, `state: current` is a statement about an older
// build and reads exactly like a fresh one — this document said "the same
// bytes that passed the gates" for a build nobody was serving, twice. The
// build id in out/build.json is the only thing that can say whether the
// receipt still speaks for this tree, and comparing the two files is local:
// it adds no network to the release path.
const receiptStale = !!receipt && !!build && receipt.local !== build.build;
const deployLine = !receipt
  ? 'The deploy receipt has not been taken. Run `node scripts/deploy-receipt.mjs`.'
  : receiptStale
    ? `The deploy receipt is **STALE**: it was taken against build \`${receipt.local}\` (${receipt.when}) and the tree on disk is now \`${build.build}\`. Nothing here says what is deployed. Run \`node scripts/deploy-receipt.mjs\`.`
    : deployState === 'current'
      ? `The host serves build \`${receipt.remote}\` — the same bytes that passed the gates (checked ${receipt.when}).`
      : deployState === 'behind'
        ? `The host serves build \`${receipt.remote}\`; the tree on disk is \`${receipt.local}\`. They are not the same bytes (checked ${receipt.when}).`
        : `The host could not be read (${receipt.reason ?? 'no reason recorded'}). Nothing is claimed about what is deployed.`;

const lines = [
  '# Release readiness',
  '',
  '**Derived** by `node scripts/release-readiness.mjs` from the gates themselves.',
  'Do not edit this file by hand: it is made of `scripts/instruments.json`,',
  '`review/product-audit/report.json` and `review/msh-geometry/verdicts.json`.',
  'The release HISTORY is a different file, and is hand-kept:',
  '[RELEASE-HISTORY.md](RELEASE-HISTORY.md).',
  '',
  `Build on disk: \`${build?.build ?? 'unknown'}\` · Verdict: **${verdict}**`,
  '',
  '## The release path',
  '',
  'One effective path: `npm run verify`, and the workflow `.github/workflows/verify.yml`.',
  'It runs: build → tests → the slop checker\'s own tests → the i18n guard → the browser probes →',
  'the product audit → the MSH audit, in every language this product ships → the design-slop gate →',
  'the readiness derivation.',
  'A pull request runs exactly what a push runs.',
  '',
  '| gate | in the path | reads |',
  '| --- | --- | --- |',
  ...gates.map(g => `| \`${g.file}\` | ${g.inVerify ? 'yes' : 'on demand'} | ${g.reads} |`),
  '',
  '## What the gates say',
  '',
  '| instrument | build | verdict | high | medium |',
  '| --- | --- | --- | --- | --- |',
  `| product audit | ${product?.summary?.build ?? 'not run'} | ${product ? (product.summary.counts.high ? 'BLOCK' : product.summary.counts.medium ? 'REVISE' : 'PASS') : '—'} | ${product?.summary?.counts?.high ?? 0} | ${product?.summary?.counts?.medium ?? 0} |`,
  `| MSH audit (${mshLangs.length} languages) | ${mshRoll?.build ?? 'not run'} | ${mshLangs.length ? (mshCounts.high ? 'BLOCK' : mshCounts.medium ? 'REVISE' : 'PASS') : '—'} | ${mshCounts.high} | ${mshCounts.medium} |`,
  '',
  '### The geometry sweep, by language',
  '',
  'Thai, Chinese, Japanese and Korean lay out differently, and an English sweep',
  'does not speak for them. The Chinese sweep is the one that found a 312px void',
  'under the landing page and a 31px tap target on the recap — both invisible to',
  'the English sweep. Nine stages at three widths, in each language:',
  '',
  '| language | verdict | high | medium | advisory |',
  '| --- | --- | --- | --- | --- |',
  ...LANGUAGES.map(lang => {
    const l = mshLangs.find(x => x.lang === lang);
    return l
      ? `| ${lang} | ${l.verdict} | ${l.counts?.high ?? 0} | ${l.counts?.medium ?? 0} | ${l.advisory ?? 0} |`
      : `| ${lang} | **not measured** | — | — | — |`;
  }),
  '',
  '### The design-slop checker',
  '',
  slopMeasured
    ? `Run over every shipped route at 390, 1024 and 1440: **S0 ${slopCounts.S0} · S1 ${slopCounts.S1}** — ${slopCounts.S1 === 0 ? 'nothing major' : 'fix or waive in docs/design/slop-allowlist.json'}. S2 ${slopCounts.S2} and ${slopCounts.advisory} advisories are printed, not gated: the guide calls them tells, and gating every tell is how a gate cries wolf.`
    : 'Not run over every route. The evidence is missing, so nothing is claimed.',
  '',
  ...slop.map(s => `- \`${s.route}\` — S0 ${s.counts?.S0 ?? '?'} · S1 ${s.counts?.S1 ?? '?'} · S2 ${s.counts?.S2 ?? '?'} · advisory ${s.counts?.advisory ?? '?'}`),
  '',
  '### Where the design-law backlog lives',
  '',
  'The law scans the whole project, so `npm run check:slop` prints one backlog',
  'number that counts the evidence this project writes about itself and the source',
  'art the build turns into something else, alongside the product. This is where',
  'each entry actually is — decided by asking the built tree, not by trusting a',
  'directory name.',
  '',
  ...describeBacklog(backlog),
  '',
  ...(backlog.known && backlog.shipped.length
    ? [`**${backlog.shipped.length} of them ${backlog.shipped.length === 1 ? 'is' : 'are'} on shipped bytes.** That is a defect in the product, not a queue entry:`, ...backlog.shipped.map(e => `- \`${e.file}\` — ${e.rule} (${e.severity})`), '']
    : backlog.known
      ? ['None of them is on a shipped byte. The queue is work on evidence and source material, not on the product — and the checker still fails on anything new, anywhere.', '']
      : []),
  `The MSH sweep read **${mshLang}**${mshMissing.length ? ' — and it did not read ' + mshMissing.join(', ') : ''}.`,
  '',
  ...(blockers.length
    ? ['### What blocks the release', '', ...blockers.map(b => `- ${b}`), '']
    : ['### What blocks the release', '', '- Nothing. No high or medium finding.', '']),
  '## The deployed site',
  '',
  deployLine,
  '',
  liveNote === 'not measured — the live audit has not been run' ? '' : `Live audit: ${liveNote}.`,
  receiptStale || !receipt || deployState==='unknown' ? 'The gates above measure the tree on disk. Compare it to a current deploy receipt before promoting.'
    : deployState==='current' ? 'The gates above and the host agree.'
      : 'The gates above and the latest host receipt describe different builds.',
  '',
  '## Release records',
  '',
  'These check a stored capture. They are evidence of the build that produced them,',
  'not of the build in front of you, so they are not gates on a pull request.',
  'Each one that can prove its currency was RUN for this document; the column says',
  'what it answered, not what it is described as answering.',
  '',
  '| record | reads | currency |',
  '| --- | --- | --- |',
  ...records.map(r => `| \`${r.file}\` | ${r.reads} | ${recordCurrency(r)} |`),
  '',
  '## Reporters',
  '',
  `${reporters.length} drivers print a measurement and exit 0 on purpose. Nothing may be`,
  'released on the strength of a reporter:',
  '',
  ...reporters.map(r => `- \`${r.file}\` — ${r.rule}`),
  '',
  '## Unverified',
  '',
  '- The feel of motion on real hardware; only a live browser can judge it.',
  '- Native-reader certification for Thai, Chinese, Japanese and Korean.',
  '- Whether the history content is right: a wrong date is the real risk, and that is a human review.',
  '- An independent human walk of B1–B18 on the built page.',
  '- The product audit — the ship gate on the course route — still reads English only;',
  '  the geometry sweep is the instrument that reads all five languages.',
  ''
];

const OUT = 'RELEASE-READINESS.md';
const HISTORY = 'RELEASE-HISTORY.md';

// The derived document OWNS its own file and nothing else. A generator that
// writes a file it does not own will eventually overwrite someone's notes —
// and the release history of this product is hand-kept, release by release.
// The rule is structural: this script may only write OUT, and it refuses to
// run if OUT is not the file it expects.
if (HISTORY === OUT) throw new Error('the derived document and the release history must be different files');

writeFileSync(OUT, lines.join('\n'));
console.log(OUT + ' written — verdict ' + verdict + ' · ' + blockers.length + ' blocking entries');
// Readiness is a DERIVATION, not a gate: the verdict lives in the document and
// the gates that produced it already fail the build. So it exits 0 whenever it
// managed to write the document — including when the verdict is BLOCK or when
// nothing was measured, because "NOT MEASURED" is a finding, not a crash.
// It exits non-zero only when it could not do its job at all.
if (!existsSync('out/build.json')) {
  console.log('note: out/build.json is missing — the verdict above is NOT MEASURED');
}
