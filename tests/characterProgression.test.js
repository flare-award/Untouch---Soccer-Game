import test from 'node:test';
import assert from 'node:assert/strict';
import { characterUnlockLevel, getCharacterAbilityTuning, getUnlockedCharacters } from '../src/characterProgression.js';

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

test('profile ability tuning overrides shared defaults and safely falls back when absent', () => {
  const profiles = [{ id: 'runner', abilities: [{ key: 'T', cooldownSeconds: 8, durationSeconds: 1.5, strengthMultiplier: 1.2 }] }];
  assert.deepEqual(getCharacterAbilityTuning('runner', 'T', profiles), { cooldownSeconds: 8, durationSeconds: 1.5, strengthMultiplier: 1.2 });
  assert.deepEqual(getCharacterAbilityTuning('runner', 'R', profiles), { cooldownSeconds: null, durationSeconds: null, strengthMultiplier: null });
  assert.deepEqual(getCharacterAbilityTuning('missing', 'T', profiles), { cooldownSeconds: null, durationSeconds: null, strengthMultiplier: null });
});

test('invalid or missing unlock requirements never grant an unlock', () => {
  assert.equal(characterUnlockLevel({ unlock: { type: 'career-level', level: 1 } }), null);
  assert.equal(characterUnlockLevel({ unlock: { type: 'career-level', level: 2.5 } }), null);
  assert.equal(characterUnlockLevel({ unlock: { type: 'starter', available: false } }), null);
});

test('effect intensity accepts only bounded profile multipliers', () => {
  const profiles = [{ id: 'kit', abilities: [{ key: 'R', strengthMultiplier: 1.25 }, { key: 'T', strengthMultiplier: 1.6 }] }];
  assert.equal(getCharacterAbilityTuning('kit', 'R', profiles).strengthMultiplier, 1.25);
  assert.equal(getCharacterAbilityTuning('kit', 'T', profiles).strengthMultiplier, null);
});
