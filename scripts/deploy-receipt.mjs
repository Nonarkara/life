// The deploy receipt: is the product on the host the product that passed the gates?
//
// This is a REPORTER, not a gate. It reads, it writes, and it exits 0 on
// purpose — a network failure is not a product failure, and a document that
// claims the live site is current when nobody checked is a claim wearing a
// measurement's clothes.
//
//   node scripts/deploy-receipt.mjs [base]      # default https://life.nonarkara.org
//
// It writes review/deploy-receipt.json: the build on disk, the build the host
// serves, and whether they are the same bytes. The build id is baked into the
// artefact (scripts/build.mjs), so this is a comparison of identity, not of a
// guess about what might have changed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const BASE = (process.argv[2] || process.env.LIFE_BASE || 'https://life.nonarkara.org').replace(/\/$/, '');
const OUT = 'review/deploy-receipt.json';

const local = (() => {
  try { return JSON.parse(readFileSync('out/build.json', 'utf8')); } catch { return null; }
})();

const remote = await fetch(BASE + '/build.json', { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  .then(r => r.ok ? r.json() : null)
  .catch(() => null);

const receipt = {
  base: BASE,
  when: new Date().toISOString(),
  local: local?.build ?? null,
  remote: remote?.build ?? null,
  // 'current' — the host serves the bytes that passed the gates.
  // 'behind'  — the host serves an older build than the tree on disk.
  // 'unknown' — the host could not be reached, so nothing is claimed.
  state: !remote ? 'unknown' : !local ? 'unknown' : remote.build === local.build ? 'current' : 'behind',
  note: 'Derived by `node scripts/deploy-receipt.mjs`. The build id is baked into the artefact by scripts/build.mjs, so this compares identity, not a guess.'
};
if (!remote) receipt.reason = 'the host did not answer /build.json';
else if (!local) receipt.reason = 'out/build.json is missing — run npm run build first';

mkdirSync('review', { recursive: true });
writeFileSync(OUT, JSON.stringify(receipt, null, 1) + '\n');
console.log('deploy receipt: local ' + (receipt.local ?? 'unknown') + ' · remote ' + (receipt.remote ?? 'unknown') + ' · ' + receipt.state);
console.log(OUT + ' written');
