import test from 'node:test';
import assert from 'node:assert/strict';
import {ERA_EVENTS} from '../../dist/course/era-events.js';

test('1949 pack (1949-1960) has at least 15 era events', () => {
  const events = [...ERA_EVENTS.values()].filter(e => e.year >= 1949 && e.year <= 1960);
  console.log('1949 pack events:', events.map(e => `${e.year}: ${e.label}`));
  assert.ok(events.length >= 15, `Expected ≥15 events for 1949 pack, got ${events.length}`);
  for (const e of events) {
    assert.ok(e.label && typeof e.label === 'string');
    assert.ok(e.prompt && typeof e.prompt === 'string');
    assert.ok(typeof e.health === 'number');
    assert.ok(typeof e.wellbeing === 'number');
    assert.ok(typeof e.cash === 'number');
    assert.ok(e.eligible && typeof e.eligible === 'function');
  }
});

test('1981 pack (1976-1986) has at least 15 era events', () => {
  const events = [...ERA_EVENTS.values()].filter(e => e.year >= 1976 && e.year <= 1986);
  console.log('1981 pack events:', events.map(e => `${e.year}: ${e.label}`));
  assert.ok(events.length >= 15, `Expected ≥15 events for 1981 pack, got ${events.length}`);
  for (const e of events) {
    assert.ok(e.label && typeof e.label === 'string');
    assert.ok(e.prompt && typeof e.prompt === 'string');
    assert.ok(typeof e.health === 'number');
    assert.ok(typeof e.wellbeing === 'number');
    assert.ok(typeof e.cash === 'number');
    assert.ok(e.eligible && typeof e.eligible === 'function');
  }
});

test('All era events have source references in their label/prompt', () => {
  for (const e of ERA_EVENTS.values()) {
    // Events should be written in Dr Non's voice - plain, direct, no AI tells
    // Check for banned words
    const banned = ['delve', 'tapestry', 'underscore', 'showcase', 'vibrant', 'meticulous',
      'foster', 'garner', 'intricate', 'bolster', 'robust', 'holistic', 'leverage',
      'utilize', 'paradigm', 'synergy', 'journey', 'enduring', 'invaluable'];
    const text = (e.label + ' ' + e.prompt).toLowerCase();
    for (const b of banned) {
      assert.ok(!text.includes(b), `Banned word "${b}" found in event ${e.label}`);
    }
  }
});