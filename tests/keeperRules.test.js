import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseKeeperDistributionTarget, getKeeperSaveReach, isKeeperSaveWindow, keeperLevelForDifficulty, predictKeeperIntercept, shouldKeeperCatch } from '../src/keeperRules.js';

test('match keeper level follows the selected Easy, Normal, or Hard bot difficulty', () => {
  assert.equal(keeperLevelForDifficulty(0), 1);
  assert.equal(keeperLevelForDifficulty(1), 2);
  assert.equal(keeperLevelForDifficulty(2), 3);
  assert.equal(keeperLevelForDifficulty(-1), 2);
  assert.equal(keeperLevelForDifficulty(1.5), 2);
});

test('keeper dives extend save reach only toward the committed ball side', () => {
  assert.equal(getKeeperSaveReach({ baseReach: 1.35, diveActive: false, diveSide: 1, keeperX: 0, ballX: 2 }), 1.35);
  assert.equal(getKeeperSaveReach({ baseReach: 1.35, diveActive: true, diveSide: 1, keeperX: 0, ballX: 2 }), 2.2);
  assert.equal(getKeeperSaveReach({ baseReach: 1.35, diveActive: true, diveSide: -1, keeperX: 0, ballX: 2 }), 1.35);
  assert.equal(getKeeperSaveReach({ baseReach: 1.35, diveActive: true, diveSide: 1, keeperX: 0, ballX: 0 }), 1.35);
});

test('keeper predicts the ball crossing its line and clamps to goal width', () => {
  const result = predictKeeperIntercept({ x: 1, y: 0.5, z: -20 }, { x: 2, y: 0, z: -4 }, -32, 4, 3);
  assert.deepEqual(result, { time: 3, x: 3 });
});

test('keeper ignores shots travelling away, behind the keeper, or too far out', () => {
  assert.equal(predictKeeperIntercept({ x: 0, z: -20 }, { x: 0, z: 4 }, -32), null);
  assert.equal(predictKeeperIntercept({ x: 0, z: -35 }, { x: 0, z: -4 }, -32), null);
  assert.equal(predictKeeperIntercept({ x: 0, z: -20 }, { x: 0, z: -1.1 }, -32, 1), null);
});

test('keeper intercept and save rules mirror correctly for the far-side goal', () => {
  const intercept = predictKeeperIntercept({ x: -1, y: 0.5, z: 20 }, { x: -2, y: 0, z: 4 }, 32, 4, 3);
  assert.deepEqual(intercept, { time: 3, x: -3 });
  assert.equal(predictKeeperIntercept({ x: 0, z: 35 }, { x: 0, z: 4 }, 32), null);
  assert.equal(predictKeeperIntercept({ x: 0, z: 20 }, { x: 0, z: -4 }, 32), null);
  assert.equal(isKeeperSaveWindow({ x: -1, y: 2, z: 32 }, { z: 12 }, 0, 32, 1), true);
  assert.equal(isKeeperSaveWindow({ x: -1, y: 3.2, z: 32 }, { z: 12 }, 0, 32, 1), false);
  assert.equal(isKeeperSaveWindow({ x: -1, y: 2, z: 32 }, { z: -12 }, 0, 32, 1), false);
});

test('near-side keeper save window respects height, approach direction, line, and reach', () => {
  assert.equal(isKeeperSaveWindow({ x: 1, y: 2, z: -32 }, { z: -12 }, 0, -32, 1), true);
  assert.equal(isKeeperSaveWindow({ x: 3, y: 2, z: -32 }, { z: -12 }, 0, -32, 1), false);
  assert.equal(isKeeperSaveWindow({ x: 1, y: 3.2, z: -32 }, { z: -12 }, 0, -32, 1), false);
  assert.equal(isKeeperSaveWindow({ x: 1, y: 2, z: -32 }, { z: 12 }, 0, -32, 1), false);
});

test('keepers claim only slow, low, uncontested shots', () => {
  assert.equal(shouldKeeperCatch({ speed: 7.8, height: 1.1 }), true);
  assert.equal(shouldKeeperCatch({ speed: 12, height: 1.1 }), false);
  assert.equal(shouldKeeperCatch({ speed: 7.8, height: 2.1 }), false);
  assert.equal(shouldKeeperCatch({ speed: 7.8, height: 1.1, contested: true }), false);
  assert.equal(shouldKeeperCatch({ speed: Infinity, height: 1.1 }), false);
});

test('keeper distribution favors a forward teammate and mirrors for both ends', () => {
  const forward = { name: 'forward', position: { x: 0, z: -8 } };
  const nearer = { name: 'nearer', position: { x: 0, z: -20 } };
  assert.equal(chooseKeeperDistributionTarget({ keeper: { position: { x: 0, z: -32 } }, teammates: [nearer, forward], attackDirection: 1 }), forward);

  const homeForward = { name: 'home-forward', position: { x: 0, z: 8 } };
  const homeNearer = { name: 'home-nearer', position: { x: 0, z: 20 } };
  assert.equal(chooseKeeperDistributionTarget({ keeper: { position: { x: 0, z: 32 } }, teammates: [homeNearer, homeForward], attackDirection: -1 }), homeForward);
  assert.equal(chooseKeeperDistributionTarget({ keeper: { position: { x: 0, z: 32 } }, teammates: [homeForward], attackDirection: 0 }), null);
});
