import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translate } from '../../dist/course/i18n.js';
import '../../dist/course/translations-th.js';
import '../../dist/course/translations-zh-CN.js';
import '../../dist/course/translations-ja.js';
import '../../dist/course/translations-ko.js';

const LANGUAGES = ['th', 'zh-CN', 'ja', 'ko'];
const SHORT_TABS = ['Overview', 'Steps', 'How', 'Care', 'Record'];

test('mobile landing navigation tabs translate completely in every language', () => {
  for (const lang of LANGUAGES) {
    for (const label of SHORT_TABS) {
      const out = translate(label, lang);
      assert.notEqual(out, label, `${label} must translate in ${lang}`);
      assert.equal(/[A-Za-z]/.test(out), false, `${label} in ${lang} must not leak ASCII letters: ${out}`);
    }
  }
});

test('fallback phrase replacement respects ASCII word boundaries', () => {
  assert.equal(translate('Care', 'th'), 'เงื่อนไข');
  assert.equal(translate('Care', 'th').includes('รถยนต์'), false);
  // An unmapped word sharing a prefix with a short dictionary key ("Car") must not be partially rewritten.
  assert.equal(translate('Caretaker', 'th'), 'Caretaker');
});

test('a hyphenated compound is one word: its first half is never rewritten alone', () => {
  // "Car-like" rewritten at the hyphen used to ship "รถยนต์-like": half Thai, half
  // English, and englishLeft could not see it because it compares whole source
  // words. The honest outcome is the English line standing whole.
  const out = translate('Car-like', 'th');
  assert.equal(out, 'Car-like');
  assert.equal(/[฀-๿]/.test(out), false, out);
});

test('a digit-led key is not rewritten inside a longer number', () => {
  // "10 / 10 points" is a dictionary key; inside "210 / 10 points" it used to
  // replace, silently relabelling another number.
  assert.equal(translate('210 / 10 points', 'th'), '210 / 10 points');
  assert.equal(translate('x10 / 10 points', 'th'), 'x10 / 10 points');
});

test('punctuation still bounds a phrase that may be rewritten', () => {
  assert.equal(translate('Car!', 'th'), 'รถยนต์!');
  assert.equal(translate('Care.', 'th'), 'เงื่อนไข.');
});

test('the fallback builds its boundary without a lookbehind', () => {
  // Safari before 16.4 throws on lookbehind when the RegExp is constructed, and
  // translate() has no catch: one old phone would lose every fallback line.
  // kin.js and friends still use lookbehind literals; this guards the hot path
  // Gemini's fix touched, and must fail if a lookbehind returns to it.
  const source = readFileSync(new URL('../../dist/course/i18n.js', import.meta.url), 'utf8');
  const fallback = source.split('\n').find(line => line.includes('result.includes(key)'));
  assert.ok(fallback, 'fallback loop not found');
  assert.equal(fallback.includes('(?<'), false, 'fallback must not use a lookbehind: ' + fallback);
});

const LONG_LABELS = ['Overview', 'Four steps', 'How it works', 'Conditions & care', 'Record & research'];

test('desktop landing tabs and the how-sheet heading translate in every language', () => {
  // The short tabs were fixed for phones; at ≥391px CSS shows the long spans,
  // which stayed English in all four languages because no pack held them and
  // i18n-guard never scanned dist/start. Both halves are pinned here now.
  for (const lang of LANGUAGES) {
    for (const label of [...LONG_LABELS, 'A life, stage by stage']) {
      const out = translate(label, lang);
      assert.notEqual(out, label, `${label} must translate in ${lang}`);
      assert.equal(/[A-Za-z]/.test(out), false, `${label} in ${lang} must not leak ASCII letters: ${out}`);
    }
  }
});

test('no boundary class escapes the guard: hyphen, apostrophe, digit, underscore, punctuation-led keys', () => {
  // Each of these used to be rewritten inside a longer token and ship mixed:
  // "Care-giver" → "เงื่อนไข-giver", "2Care" → "2เงื่อนไข", "a/ month" → "a/ เดือน".
  for (const text of ['Care-giver', "Care's", '2Care', 'Care2', 'a/ month', "mother's"]) {
    assert.equal(translate(text, 'th'), text, `${text} must stand whole in th`);
  }
  assert.equal(translate('x_Car', 'th'), 'x_Car');
  assert.equal(translate('Care-giver', 'zh-CN'), 'Care-giver');
});

test('the Care short tab names care in Chinese, matching the sheet it opens', () => {
  // 说明 (“explanation”) matched neither half of “Conditions & care”.
  assert.equal(translate('Care', 'zh-CN'), '关怀');
});
