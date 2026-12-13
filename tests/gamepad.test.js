import test from 'node:test';
import assert from 'node:assert/strict';
import { applyStickDeadzone, GAMEPAD_DEADZONE, readGamepadState, STANDARD_GAMEPAD_BUTTONS } from '../src/gamepad.js';

function makePad({ axes = [0, 0, 0, 0], pressed = [] } = {}) {
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  for (const index of pressed) buttons[index] = { pressed: true, value: 1 };
  return { connected: true, mapping: 'standard', axes, buttons };
}

test('gamepad stick deadzone filters drift and rescales valid direction and magnitude', () => {
  assert.deepEqual(applyStickDeadzone(0.1, -0.1), { x: 0, y: 0 });
  assert.deepEqual(applyStickDeadzone(0, 0), { x: 0, y: 0 });
  const scaled = applyStickDeadzone(0, -1);
  assert.equal(scaled.x, 0);
  assert.equal(scaled.y, -1);
  assert.ok(applyStickDeadzone(0.5, 0).x > 0);
  assert.deepEqual(applyStickDeadzone(Number.NaN, 0), { x: 0, y: 0 });
  assert.equal(GAMEPAD_DEADZONE, 0.18);
});

test('standard XInput layout maps sticks, triggers, face buttons, and shoulder actions', () => {
  const state = readGamepadState(makePad({ axes: [0.8, -0.2, -0.5, 0], pressed: [0, 4, 5, 7, 12, 15] }));
  assert.ok(state.move.x > 0);
  assert.ok(state.move.y < 0);
  assert.ok(state.look.x < 0);
  for (const action of ['jump', 'slide', 'abilityT', 'shoot', 'abilityR', 'abilityF']) assert.ok(state.buttons.has(action));
  assert.ok(state.justPressed.has('shoot'));
  assert.ok(state.dpadJustPressed.has('dpadUp'));
  assert.equal(STANDARD_GAMEPAD_BUTTONS.pass, 6);
});

test('gamepad button transitions report press and release edges without repeats', () => {
  const previous = new Set(['jump', 'pass']);
  const sample = readGamepadState(makePad({ pressed: [0, 3] }), previous);
  assert.deepEqual(sample.justPressed, new Set(['switchPlayer']));
  assert.deepEqual(sample.justReleased, new Set(['pass']));
  assert.ok(sample.buttons.has('jump'));
  assert.equal(readGamepadState({ connected: false, axes: [], buttons: [] }), null);
});

test('analog triggers engage at a stable threshold and reject noisy low values', () => {
  const pad = makePad();
  pad.buttons[6] = { pressed: false, value: 0.4 };
  pad.buttons[7] = { pressed: false, value: 0.7 };
  const state = readGamepadState(pad);
  assert.ok(!state.buttons.has('pass'));
  assert.ok(state.buttons.has('shoot'));
});
