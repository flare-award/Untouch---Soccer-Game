import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseBotAction, getTeamProgress } from '../src/botBrain.js';
import botBalance from '../assets/data/balance/bots.json' with { type: 'json' };

const [easy, normal, hard] = botBalance.difficulties;

test('bot decision selects a shot in range with a successful decision roll', () => {
  assert.equal(chooseBotAction({ goalDistance: 14, pressureDistance: 10, openForwardPass: true, difficulty: normal, shotRoll: 0.2, passRoll: 0.2 }), 'shoot');
});

test('difficulty changes pass and shot decisions without changing movement speeds', () => {
  const caseInput = { goalDistance: 18, pressureDistance: 7, openForwardPass: true, shotRoll: 0.9, passRoll: 0.6 };
  assert.equal(chooseBotAction({ ...caseInput, difficulty: easy }), 'carry');
  assert.equal(chooseBotAction({ ...caseInput, difficulty: normal }), 'pass');
  assert.equal(easy.moveSpeed, undefined);
  assert.equal(hard.moveSpeed, undefined);
});

test('team progress increases toward either team’s attacking goal', () => {
  assert.ok(getTeamProgress(-12, -1) > getTeamProgress(-4, -1));
  assert.ok(getTeamProgress(12, 1) > getTeamProgress(4, 1));
});
