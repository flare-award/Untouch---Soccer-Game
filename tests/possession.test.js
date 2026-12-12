import test from 'node:test';
import assert from 'node:assert/strict';
import { transferPossession } from '../src/possession.js';

test('possession transfer clears the former carrier and marks the new carrier', () => {
  const former = { hasBall: true };
  const next = { hasBall: false };
  assert.equal(transferPossession(former, next), next);
  assert.equal(former.hasBall, false);
  assert.equal(next.hasBall, true);
});

test('releasing possession clears the owner and same-owner updates stay stable', () => {
  const owner = { hasBall: true };
  assert.equal(transferPossession(owner, owner), owner);
  assert.equal(owner.hasBall, true);
  assert.equal(transferPossession(owner, null), null);
  assert.equal(owner.hasBall, false);
});
