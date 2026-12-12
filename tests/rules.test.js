import test from 'node:test';
import assert from 'node:assert/strict';
import { MATCH_DURATION_SECONDS, hasEarlyWinner, shotSpeed } from '../src/rules.js';

test('practice match starts at three minutes', () => {
  assert.equal(MATCH_DURATION_SECONDS, 180);
});

test('a four-goal lead ends a match regardless of which team leads', () => {
  assert.equal(hasEarlyWinner(4, 0), true);
  assert.equal(hasEarlyWinner(1, 5), true);
  assert.equal(hasEarlyWinner(4, 1), false);
  assert.equal(hasEarlyWinner(2, 2), false);
});

test('charged shot power is clamped and bounded', () => {
  assert.equal(shotSpeed(0), 9);
  assert.equal(shotSpeed(1), 28);
  assert.equal(shotSpeed(4), 28);
  assert.equal(shotSpeed(-3), 9);
});

test('passes are always slower than full-power shots', () => {
  assert.equal(shotSpeed(0, true), 4.8);
  assert.equal(shotSpeed(1, true), 12.8);
  assert.ok(shotSpeed(1, true) < shotSpeed(1));
});
