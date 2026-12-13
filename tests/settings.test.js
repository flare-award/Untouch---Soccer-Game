import test from 'node:test';
import assert from 'node:assert/strict';
import { assignBinding, DEFAULT_BINDINGS, formatBinding, sanitizeSettings } from '../src/settings.js';

test('starter controls are unique and include the requested action groups', () => {
  assert.equal(new Set(Object.values(DEFAULT_BINDINGS)).size, Object.keys(DEFAULT_BINDINGS).length);
  assert.equal(DEFAULT_BINDINGS.moveForward, 'KeyW');
  assert.equal(DEFAULT_BINDINGS.abilityG, 'KeyG');
  assert.equal(DEFAULT_BINDINGS.switchPlayer, 'KeyE');
});

test('rebind rejects duplicate and unsupported mouse assignments', () => {
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'jump', 'KeyW').reason, 'conflict');
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'jump', 'Mouse1').reason, 'mouse-not-allowed');
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'notAnAction', 'KeyX').reason, 'unknown-action');
});

test('rebind accepts a unique key and mouse buttons for ball actions', () => {
  const movement = assignBinding(DEFAULT_BINDINGS, 'moveForward', 'ArrowUp');
  assert.equal(movement.ok, true);
  const shot = assignBinding(movement.bindings, 'shoot', 'Mouse1');
  assert.equal(shot.ok, true);
  assert.equal(shot.bindings.shoot, 'Mouse1');
});

test('rebind rejects values that are not standard keyboard or mouse event codes', () => {
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'jump', 'Key_').reason, 'invalid-code');
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'shoot', 'Mouse9').reason, 'invalid-code');
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'jump', 'Mouse1').reason, 'mouse-not-allowed');
  assert.equal(assignBinding(DEFAULT_BINDINGS, 'moveForward', 'Escape').reason, 'reserved-key');
});

test('settings storage is clamped and invalid duplicate maps safely reset', () => {
  const safe = sanitizeSettings({ sensitivity: 8, fieldOfView: 22, invertY: 'false' });
  assert.equal(safe.sensitivity, 2);
  assert.equal(safe.fieldOfView, 55);
  assert.equal(safe.invertY, false);
  const corrupted = sanitizeSettings({ bindings: { moveForward: 'KeyA', moveLeft: 'KeyA' } });
  assert.deepEqual(corrupted.bindings, DEFAULT_BINDINGS);
  const invalidEventCode = sanitizeSettings({ bindings: { ...DEFAULT_BINDINGS, moveForward: 'Mouse1' } });
  assert.deepEqual(invalidEventCode.bindings, DEFAULT_BINDINGS);
  const unsupportedCode = sanitizeSettings({ bindings: { ...DEFAULT_BINDINGS, abilityR: 'Key_' } });
  assert.deepEqual(unsupportedCode.bindings, DEFAULT_BINDINGS);
  const reservedCode = sanitizeSettings({ bindings: { ...DEFAULT_BINDINGS, moveForward: 'Escape' } });
  assert.deepEqual(reservedCode.bindings, DEFAULT_BINDINGS);
});

test('reduced motion is a persistent opt-in boolean and defaults off', () => {
  assert.equal(sanitizeSettings(null).reducedMotion, false);
  assert.equal(sanitizeSettings({ reducedMotion: true }).reducedMotion, true);
  assert.equal(sanitizeSettings({ reducedMotion: 'true' }).reducedMotion, false);
});

test('match duration accepts only supported session lengths and defaults to six minutes', () => {
  assert.equal(sanitizeSettings(null).matchDurationMinutes, 6);
  assert.equal(sanitizeSettings({ matchDurationMinutes: 3 }).matchDurationMinutes, 3);
  assert.equal(sanitizeSettings({ matchDurationMinutes: 10 }).matchDurationMinutes, 10);
  assert.equal(sanitizeSettings({ matchDurationMinutes: 4 }).matchDurationMinutes, 6);
  assert.equal(sanitizeSettings({ matchDurationMinutes: '3' }).matchDurationMinutes, 6);
});

test('binding labels are readable', () => {
  assert.equal(formatBinding('KeyW'), 'W');
  assert.equal(formatBinding('Mouse0'), 'LMB');
  assert.equal(formatBinding('ControlLeft'), 'LEFT CTRL');
});
