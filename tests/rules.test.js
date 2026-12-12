import test from 'node:test';
import assert from 'node:assert/strict';
import { KICKOFF_COUNTDOWN_SECONDS, MATCH_DURATION_SECONDS, getMatchOutcome, hasEarlyWinner, shotSpeed } from '../src/rules.js';

test('standard match starts at six minutes', () => {
  assert.equal(MATCH_DURATION_SECONDS, 360);
});

test('players get a short countdown before kickoffs begin', () => {
  assert.equal(KICKOFF_COUNTDOWN_SECONDS, 3);
});

test('a four-goal lead ends a match regardless of which team leads', () => {
  assert.equal(hasEarlyWinner(4, 0), true);
  assert.equal(hasEarlyWinner(1, 5), true);
  assert.equal(hasEarlyWinner(4, 1), false);
  assert.equal(hasEarlyWinner(2, 2), false);
});

test('final match outcome is resolved from either team perspective and supports draws', () => {
  assert.equal(getMatchOutcome(3, 1), 'home');
  assert.equal(getMatchOutcome(0, 2), 'away');
  assert.equal(getMatchOutcome(2, 2), 'draw');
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

test('profile skill changes shot power but remains inside global limits', () => {
  assert.ok(shotSpeed(0.5, false, 1.15) > shotSpeed(0.5));
  assert.ok(shotSpeed(0.5, false, 0.85) < shotSpeed(0.5));
  assert.equal(shotSpeed(1, false, 1.16), 28);
  assert.equal(shotSpeed(1, true, 1.16), 12.8);
});
