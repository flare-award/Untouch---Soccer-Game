import test from 'node:test';
import assert from 'node:assert/strict';
import { isKeeperSaveWindow, predictKeeperIntercept } from '../src/keeperRules.js';

test('keeper predicts the ball crossing its line and clamps to goal width', () => {
  const result = predictKeeperIntercept({ x: 1, y: 0.5, z: -20 }, { x: 2, y: 0, z: -4 }, -32, 4, 3);
  assert.deepEqual(result, { time: 3, x: 3 });
});

test('keeper ignores shots travelling away, behind the keeper, or too far out', () => {
  assert.equal(predictKeeperIntercept({ x: 0, z: -20 }, { x: 0, z: 4 }, -32), null);
  assert.equal(predictKeeperIntercept({ x: 0, z: -35 }, { x: 0, z: -4 }, -32), null);
  assert.equal(predictKeeperIntercept({ x: 0, z: -20 }, { x: 0, z: -1.1 }, -32, 1), null);
});

test('save window respects height, approach direction, line, and keeper reach', () => {
  assert.equal(isKeeperSaveWindow({ x: 1, y: 2, z: -32 }, { z: -12 }, 0, -32, 1), true);
  assert.equal(isKeeperSaveWindow({ x: 3, y: 2, z: -32 }, { z: -12 }, 0, -32, 1), false);
  assert.equal(isKeeperSaveWindow({ x: 1, y: 3.2, z: -32 }, { z: -12 }, 0, -32, 1), false);
  assert.equal(isKeeperSaveWindow({ x: 1, y: 2, z: -32 }, { z: 12 }, 0, -32, 1), false);
});
