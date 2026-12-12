import test from 'node:test';
import assert from 'node:assert/strict';
import { nextControlledPlayer } from '../src/teamControl.js';

const homeA = { id: 'a', team: 'home' };
const homeB = { id: 'b', team: 'home' };
const homeC = { id: 'c', team: 'home' };
const away = { id: 'away', team: 'away' };
const keeper = { id: 'keeper', team: 'home', isKeeper: true };

test("player switching cycles through the user's outfield roster and skips keepers/opponents", () => {
  const roster = [homeA, away, keeper, homeB, homeC];
  assert.equal(nextControlledPlayer(homeA, roster), homeB);
  assert.equal(nextControlledPlayer(homeB, roster), homeC);
  assert.equal(nextControlledPlayer(homeC, roster), homeA);
});

test('player switching safely does nothing without a second eligible teammate', () => {
  assert.equal(nextControlledPlayer(homeA, [homeA, away, keeper]), null);
  assert.equal(nextControlledPlayer(null, [homeA, away]), null);
});
