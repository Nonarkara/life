// Every rule in the shared classifier must be able to fail.
//
// The phone-nav rule once read `TAP.phone.isolated`, which does not exist.
// `90 > undefined` is false, so the rule could never fire — and a guard that
// can never fire is worse than no guard, because it reads like a rule on the
// page. This file is the falsifier: each fixture is a measurement that must
// produce exactly the finding it is named for.
//
// The law is in scripts/lib/gate-rules.mjs; the numbers are in
// scripts/lib/gate-budgets.mjs. Nothing here asserts a product screen — it
// asserts that the LAW answers, so a page cannot pass by accident.
import test from 'node:test';
import assert from 'node:assert/strict';

import { classify, chipLike } from '../../scripts/lib/gate-rules.mjs';
import { CHROME, TAP, BOX_FIT } from '../../scripts/lib/gate-budgets.mjs';

// A screen that passes every rule. Every fixture below is this screen with
// exactly one thing broken, so a failure names the rule that broke.
const clean = (over = {}) => ({
  vw: 1440, vh: 900,
  chrome: { px: 80, share: 0.089, bands: [{ sel: 'header', h: 80 }], bandFit: [] },
  boxes: { count: 3, fat: [] },
  caps: { fonts: 4, sizes: [14, 16, 24], shadows: 0, radii: 0, pills: 0, gradients: 0, headings: [{ tag: 'H1', size: 24, text: 'Life' }], titleSize: 24, bodySize: 15 },
  taps: [{ t: 'Play', w: 48, h: 48, dense: false, inline: false, primary: true, actionable: true, primaryCandidate: true, tag: 'button', sel: 'play' }],
  scrollers: [], pageScroller: 'document',
  voidBand: null, overlap: [], hero: 0.1,
  ...over
});

const rules = m => classify(m, m.vw, null, []).findings.map(f => f.rule);

test('a clean screen produces no finding', () => {
  assert.deepEqual(rules(clean()), []);
});

test('B2 chrome cost fires when the bands take more than the ceiling', () => {
  const m = clean({ vw: 390, vh: 844, chrome: { px: 400, share: 0.474, bands: [], bandFit: [] } });
  assert.ok(rules(m).includes('B2 chrome cost'), 'the ceiling must be able to fail');
});

test('B2 chrome cost fires when a band does not fit its own content', () => {
  const m = clean({ chrome: { px: 80, share: 0.089, bands: [], bandFit: [{ sel: 'header', height: 200, contentHeight: 60, ratio: 3.33 }] } });
  assert.ok(rules(m).includes('B2 chrome cost'), 'a band that wastes half its height must fail');
});

test('rule 32 fires when the phone console nav is fatter than the limit', () => {
  // The rule that read TAP.phone.isolated (undefined) and so could never fire.
  const m = clean({
    vw: 390, vh: 844,
    chrome: { px: 120, share: 0.142, bands: [{ sel: '.console-nav', h: 90 }], bandFit: [] }
  });
  const found = classify(m, 390, null, []).findings;
  assert.ok(found.some(f => f.rule === 'rule 32 phone nav'),
    'the phone nav guard must be able to fire; found: ' + JSON.stringify(found.map(f => f.rule)));
});

test('rule 32 does not fire on a phone nav that fits', () => {
  const m = clean({
    vw: 390, vh: 844,
    chrome: { px: 120, share: 0.142, bands: [{ sel: '.console-nav', h: CHROME.phoneNavMax }], bandFit: [] }
  });
  assert.ok(!rules(m).includes('rule 32 phone nav'), 'the limit is a limit, not a smell test');
});

test('rule 32 does not fire on a desktop nav', () => {
  const m = clean({ chrome: { px: 120, share: 0.133, bands: [{ sel: '.console-nav', h: 90 }], bandFit: [] } });
  assert.ok(!rules(m).includes('rule 32 phone nav'), 'the phone rule must not reach the desktop');
});

test('B3 box fit fires on a stretched box', () => {
  const m = clean({ boxes: { count: 3, fat: [{ kind: 'stretch', label: 'Panel', sel: 'p', box: [700, 120], content: [200, 60], widthRatio: 3.5, heightRatio: 2, waste: [500, 60] }] } });
  assert.ok(rules(m).includes('B3 box fit'), 'the box-fit rule must be able to fire');
});

// The chip law: one short label in a box much wider than it is.
//
// These three are the falsifier for the fix that came out of the Chinese and
// Korean sweeps: the same seven-tab strip is 47 characters in English and 25
// in Chinese, and the old guard read the character count alone — so only the
// Chinese one was measured as a chip, and the English one was never seen.
const chip = over => ({ labels: 1, text: 6, width: 700, height: 32, contentWidth: 36, parentWidth: 1000, ...over });

test('the chip law fires on one short label stretched across a band', () => {
  assert.equal(chipLike(chip()), true, 'a chip must be able to be slop');
});

test('the chip law does not fire on a row of seven short labels', () => {
  // The console nav: a full-width strip of seven tabs. It is a row, and its
  // items are measured on their own — not a chip stretched to 1440px.
  assert.equal(chipLike(chip({ labels: 7, text: 25, width: 1440, contentWidth: 428 })), false,
    'a row of tabs is not a chip, in any language');
});

test('the chip law still fires on a row of three short labels', () => {
  // Non-Slop's own sparse-row detector calls ≤3 items in a wide row the
  // suspicious case. Excluding rows must not lose that.
  assert.equal(chipLike(chip({ labels: 3, text: 18, width: 1000, contentWidth: 120 })), true,
    'a few items stranded in a wide band must still be caught');
});

test('the chip law is the same in every language', () => {
  // The same strip, measured in two languages: the labels are the same, so
  // the verdict must be the same. Only the character count used to differ.
  const english = chip({ labels: 7, text: 47, width: 1440, contentWidth: 428 });
  const chinese = chip({ labels: 7, text: 25, width: 1440, contentWidth: 428 });
  assert.equal(chipLike(english), chipLike(chinese), 'one language must not see what another cannot');
});

test('the tap floor fires on a control under 24px', () => {
  const m = clean({ vw: 390, vh: 844, taps: [{ t: 'Tiny', w: 18, h: 18, dense: false, inline: false, primary: false, tag: 'button', sel: 'tiny' }] });
  assert.ok(rules(m).includes('AX-02 tap target'), 'the 24px floor must be able to fire');
});

test('the dense tier fires on a 28px control in a row of siblings', () => {
  const m = clean({ vw: 390, vh: 844, taps: [{ t: 'Row', w: 28, h: 28, dense: true, inline: false, primary: false, tag: 'button', sel: 'row' }] });
  const found = classify(m, 390, null, []).findings;
  assert.ok(found.some(f => f.rule === 'AX-02 tap target' && /dense row/.test(f.what)),
    'a dense row keeps 32, not 24, and 28 must fail it; found: ' + JSON.stringify(found.map(f => f.what)));
});

test('the primary tier fires on the screen\'s primary action under 44px', () => {
  const m = clean({ vw: 390, vh: 844, taps: [{ t: 'Play', w: 40, h: 40, dense: false, inline: false, primary: true, tag: 'button', sel: 'play' }] });
  const found = classify(m, 390, null, []).findings;
  assert.ok(found.some(f => f.rule === 'AX-02 tap target' && /primary action/.test(f.what)),
    'the primary action needs 44; found: ' + JSON.stringify(found.map(f => f.what)));
});

test('the primary tier does not fire on an ordinary 40px control', () => {
  // Only the primary action gets 44. A blanket 44 on every link is noise.
  const m = clean({ vw: 390, vh: 844, taps: [{ t: 'Elsewhere', w: 40, h: 40, dense: false, inline: false, primary: false, tag: 'button', sel: 'elsewhere' }] });
  assert.deepEqual(rules(m), [], 'an ordinary control only has to clear the floor');
});

test('the floor tier does not fire on an inline sentence link', () => {
  const m = clean({ vw: 390, vh: 844, taps: [{ t: 'read more', w: 60, h: 18, dense: false, inline: true, primary: false, tag: 'a', sel: 'link' }] });
  assert.deepEqual(rules(m), [], 'a sentence link is not a target');
});

test('B7 hierarchy fires when the type step is under 1.5× and the world is not the hero', () => {
  const m = clean({ caps: { ...clean().caps, titleSize: 16, bodySize: 14 }, hero: 0.1 });
  assert.ok(rules(m).includes('B7 hierarchy'), 'the title:body step must be able to fail');
});

test('B7 hierarchy is advisory when the world is the hero', () => {
  const m = clean({ caps: { ...clean().caps, titleSize: 16, bodySize: 14 }, hero: 0.9 });
  const found = classify(m, 1440, null, []).findings;
  assert.ok(found.some(f => f.rule === 'B7 hierarchy' && f.severity === 'low'),
    'when the world is the hero the type step is advisory; found: ' + JSON.stringify(found));
});

test('SP-14 fires on an inner scroller that owns half the screen', () => {
  const m = clean({ scrollers: [{ e: 'console-plan', client: 500, scroll: 900, share: 0.56, inner: true }] });
  assert.ok(rules(m).includes('SP-14 scroll trap'), 'a scroll trap must be able to fire');
});

test('SP-14 does not fire on the page\'s own scroller', () => {
  const m = clean({ scrollers: [], pageScroller: 'document' });
  assert.deepEqual(rules(m), [], 'the page scrolling is not a trap');
});

test('B4 void fires on a flat empty band larger than a third of the screen', () => {
  const m = clean({ voidBand: { from: 100, to: 450 } });
  assert.ok(rules(m).includes('B4 void'), 'a dead half of the first screen must fail');
});

test('B4 void holds on both sides of the third-of-a-screen boundary', () => {
  // A counting rule has its hole at the boundary: one pixel under passes and
  // one pixel over fails. Both sides are asserted here so the threshold cannot
  // drift by one.
  const exactly = clean({ voidBand: { from: 0, to: 300 } }); // 300 of 900 is exactly a third
  const justOver = clean({ voidBand: { from: 0, to: 301 } });
  assert.ok(!rules(exactly).includes('B4 void'), 'exactly a third passes');
  assert.ok(rules(justOver).includes('B4 void'), 'one pixel over a third fails');
});

test('SP-04 fires when two positioned blocks overlap', () => {
  const m = clean({ overlap: [['Title', 'Body']] });
  assert.ok(rules(m).includes('SP-04 occlusion'), 'an occlusion must be able to fire');
});

test('a run that measured nothing is a failed run, not a clean screen', () => {
  const found = classify(null, 390, null, []).findings;
  assert.equal(found.length, 1);
  assert.match(found[0].what, /refusing to report a clean screen/);
});

test('the caps fire when the screen carries too many of one thing', () => {
  const m = clean({ caps: { ...clean().caps, fonts: 12, shadows: 6, pills: 9, radii: 3, gradients: 2 } });
  const found = rules(m);
  for (const rule of ['§6.2 type scale', '§6.2 shadows', '§6.2 pills', '§6.2 gradients']) {
    assert.ok(found.includes(rule), rule + ' must be able to fire');
  }
});

test('the chrome ratchet fires when a surface grows past its baseline', () => {
  const baseline = { chrome: { 'landing-390': 0.1 } };
  const m = clean({ vw: 390, vh: 844, chrome: { px: 100, share: 0.2, bands: [], bandFit: [] } });
  const found = classify(m, 390, baseline, [], 'landing-390').findings;
  assert.ok(found.some(f => f.rule === 'B2 chrome ratchet'), 'the ratchet must be able to fire');
});

test('the ratchet is keyed by surface, so another screen\'s baseline cannot fail it', () => {
  const baseline = { chrome: { 'landing-390': 0.1 } };
  const m = clean({ vw: 390, vh: 844, chrome: { px: 100, share: 0.2, bands: [], bandFit: [] } });
  const found = classify(m, 390, baseline, [], 'review40-390').findings;
  assert.ok(!found.some(f => f.rule === 'B2 chrome ratchet'),
    'the landing page\'s chrome says nothing about the review stage');
});

test('the budgets the rules read are the ones the binding names', () => {
  // The numbers in the law must be the numbers in the code, or the binding is
  // a claim and the code is the truth, which is the opposite of the plan.
  assert.equal(TAP.floor, 24);
  assert.equal(TAP.phone.dense, 32);
  assert.equal(TAP.phone.primary, 44);
  assert.equal(CHROME.phoneNavMax, 56);
  assert.equal(CHROME.ceiling, 0.35);
  assert.equal(BOX_FIT.maxWidth, 2);
  assert.equal(BOX_FIT.maxHeight, 1.6);
});
