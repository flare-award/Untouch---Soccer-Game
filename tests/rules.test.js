import test from 'node:test';
import assert from 'node:assert/strict';
import { canSlide, canTacklePossession, KICKOFF_COUNTDOWN_SECONDS, MATCH_DURATION_SECONDS, getMatchOutcome, hasEarlyWinner, shotSpeed, SLIDE_COOLDOWN_SECONDS, SLIDE_STAMINA_COST } from '../src/rules.js';

test('slide tackle requires grounded contact, enough stamina, and a recovered cooldown', () => {
  assert.equal(canSlide({ verticalPosition: 0, stamina: SLIDE_STAMINA_COST, cooldown: 0 }), true);
  assert.equal(canSlide({ verticalPosition: 0.11, stamina: 100, cooldown: 0 }), false);
  assert.equal(canSlide({ verticalPosition: 0, stamina: SLIDE_STAMINA_COST - 0.1, cooldown: 0 }), false);
  assert.equal(canSlide({ verticalPosition: 0, stamina: 100, cooldown: SLIDE_COOLDOWN_SECONDS }), false);
  assert.equal(canSlide({ verticalPosition: NaN, stamina: 100, cooldown: 0 }), false);
});

test('slide tackle cannot dispossess a teammate but can challenge opponents and loose balls', () => {
  assert.equal(canTacklePossession('home', 'home'), false);
  assert.equal(canTacklePossession('home', 'away'), true);
  assert.equal(canTacklePossession('home', null), true);
});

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
