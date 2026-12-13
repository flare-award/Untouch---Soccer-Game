import test from 'node:test';
import assert from 'node:assert/strict';
import { getBoundaryRestart } from '../src/setPieces.js';

const field = { halfWidth: 22, halfLength: 34 };

test('sideline restarts are awarded to the team that did not touch last and stay inside the pitch', () => {
  const restart = getBoundaryRestart({ x: 23, y: 0.4, z: 5, ...field, lastTouchTeam: 'home' });
  assert.deepEqual(restart, { type: 'throw-in', restartTeam: 'away', position: { x: 20.2, z: 5 } });
  assert.ok(Math.abs(restart.position.x) < field.halfWidth);
  assert.equal(getBoundaryRestart({ x: -23, y: 0.4, z: 5, ...field, lastTouchTeam: 'away' }).restartTeam, 'home');
});

test('goal-line restarts mirror corners and goal kicks for both defending ends', () => {
  const awayCorner = getBoundaryRestart({ x: 7, y: 0.4, z: -35.8, ...field, lastTouchTeam: 'away' });
  assert.equal(awayCorner.type, 'corner');
  assert.equal(awayCorner.restartTeam, 'home');
  const homeCorner = getBoundaryRestart({ x: -7, y: 0.4, z: 35.8, ...field, lastTouchTeam: 'home' });
  assert.equal(homeCorner.type, 'corner');
  assert.equal(homeCorner.restartTeam, 'away');
  const goalKick = getBoundaryRestart({ x: 8, y: 0.4, z: -35.8, ...field, lastTouchTeam: 'home' });
  assert.equal(goalKick.type, 'goal-kick');
  assert.equal(goalKick.restartTeam, 'away');
});

test('valid goals remain goals while in-bounds play and invalid inputs produce no restart', () => {
  assert.equal(getBoundaryRestart({ x: 0, y: 0.4, z: -35.8, ...field }), null);
  assert.equal(getBoundaryRestart({ x: 2, y: 0.4, z: 10, ...field, lastTouchTeam: 'home' }), null);
  assert.equal(getBoundaryRestart({ x: Number.NaN, y: 0.4, z: 0, ...field }), null);
  assert.equal(getBoundaryRestart({ x: 23, y: 0.4, z: 0, ...field, lastTouchTeam: 'spectator' }), null);
});
