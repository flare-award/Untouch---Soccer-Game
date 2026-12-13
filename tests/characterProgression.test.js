import test from 'node:test';
import assert from 'node:assert/strict';
import { characterUnlockLevel, getUnlockedCharacters } from '../src/characterProgression.js';

const roster = [
  { id: 'starter', unlock: { type: 'starter', available: true } },
  { id: 'level-two', unlock: { type: 'career-level', level: 2 } },
  { id: 'level-four', unlock: { type: 'career-level', level: 4 } },
  { id: 'unknown', unlock: { type: 'future' } },
];

test('career roster unlocks only starter and earned profiles at the required level', () => {
  assert.deepEqual(getUnlockedCharacters(roster, 1).map((entry) => entry.id), ['starter']);
  assert.deepEqual(getUnlockedCharacters(roster, 2).map((entry) => entry.id), ['starter', 'level-two']);
  assert.deepEqual(getUnlockedCharacters(roster, 4).map((entry) => entry.id), ['starter', 'level-two', 'level-four']);
  assert.deepEqual(getUnlockedCharacters(roster, 0).map((entry) => entry.id), ['starter']);
  assert.deepEqual(getUnlockedCharacters(null, 4), []);
});

test('invalid or missing unlock requirements never grant an unlock', () => {
  assert.equal(characterUnlockLevel({ unlock: { type: 'career-level', level: 1 } }), null);
  assert.equal(characterUnlockLevel({ unlock: { type: 'career-level', level: 2.5 } }), null);
  assert.equal(characterUnlockLevel({ unlock: { type: 'starter', available: false } }), null);
});
