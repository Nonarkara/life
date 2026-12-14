import test from 'node:test';
import assert from 'node:assert/strict';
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
