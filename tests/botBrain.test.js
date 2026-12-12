import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseBotAction, chooseDefensiveChaser, choosePassTarget, chooseShotTargetX, getTeamProgress, shouldBotTackle } from '../src/botBrain.js';
import botBalance from '../assets/data/balance/bots.json' with { type: 'json' };

const [easy, normal, hard] = botBalance.difficulties;

test('bot decision selects a shot in range with a successful decision roll', () => {
  assert.equal(chooseBotAction({ goalDistance: 14, pressureDistance: 10, openForwardPass: true, difficulty: normal, shotRoll: 0.2, passRoll: 0.2 }), 'shoot');
});

test('bot prefers a pressured forward pass over a marginal shot but keeps clear close-range chances', () => {
  const pressured = { goalDistance: 19, pressureDistance: 3, openForwardPass: true, difficulty: normal, shotRoll: 0.1, passRoll: 0.2 };
  assert.equal(chooseBotAction(pressured), 'pass');
  assert.equal(chooseBotAction({ ...pressured, goalDistance: 10 }), 'shoot');
  assert.equal(chooseBotAction({ ...pressured, passRoll: 0.99 }), 'shoot');
});

test('difficulty changes pass and shot decisions without changing movement speeds', () => {
  const caseInput = { goalDistance: 18, pressureDistance: 7, openForwardPass: true, shotRoll: 0.9, passRoll: 0.6 };
  assert.equal(chooseBotAction({ ...caseInput, difficulty: easy }), 'carry');
  assert.equal(chooseBotAction({ ...caseInput, difficulty: normal }), 'pass');
  assert.equal(easy.moveSpeed, undefined);
  assert.equal(hard.moveSpeed, undefined);
  assert.ok(hard.tackleCooldown < easy.tackleCooldown);
});

test('only the close, recovered, sufficiently rested defensive chaser can tackle', () => {
  assert.equal(shouldBotTackle({ isChaser: true, distance: 2, stamina: 13, cooldown: 0 }), true);
  assert.equal(shouldBotTackle({ isChaser: false, distance: 0.5, stamina: 100, cooldown: 0 }), false);
  assert.equal(shouldBotTackle({ isChaser: true, distance: 2.16, stamina: 100, cooldown: 0 }), false);
  assert.equal(shouldBotTackle({ isChaser: true, distance: 1, stamina: 12, cooldown: 0 }), false);
  assert.equal(shouldBotTackle({ isChaser: true, distance: 1, stamina: 100, cooldown: 0.1 }), false);
});

test('defensive pressure assigns one nearest eligible outfielder to the carrier', () => {
  const carrier = { team: 'home', position: { x: 0, z: 0 } };
  const far = { team: 'away', number: 8, position: { x: 8, z: 0 } };
  const near = { team: 'away', number: 9, position: { x: 2, z: 1 } };
  const user = { team: 'away', isUser: true, position: { x: 1, z: 0 } };
  const keeper = { team: 'away', isKeeper: true, position: { x: 0, z: 0 } };
  assert.equal(chooseDefensiveChaser({ carrier, defenders: [far, user, keeper, near] }), near);
  assert.equal(chooseDefensiveChaser({ carrier, defenders: [user, keeper] }), null);
});

test('pass assist prefers an open progressive teammate over the nearest marked or backward option', () => {
  const passer = { x: 0, z: 10 };
  const marked = { id: 'marked', position: { x: 0, z: -2 } };
  const open = { id: 'open', position: { x: 8, z: 3 } };
  const backward = { id: 'backward', position: { x: 0, z: 14 } };
  const outOfRange = { id: 'far', position: { x: 2, z: -30 } };
  const target = choosePassTarget({
    passer,
    teammates: [marked, open, backward, outOfRange],
    opponents: [{ x: 0, z: -2.5 }, { x: -10, z: 5 }],
    attackDirection: -1,
  });
  assert.equal(target, open);
});

test('pass assist evaluates forward progress symmetrically for the opposite attacking direction', () => {
  const target = choosePassTarget({
    passer: { x: 0, z: -10 },
    teammates: [{ id: 'forward', x: 3, z: 2 }, { id: 'backward', x: 0, z: -14 }],
    opponents: [],
    attackDirection: 1,
  });
  assert.equal(target.id, 'forward');
  assert.equal(choosePassTarget({ passer: null, teammates: [], opponents: [], attackDirection: 0 }), null);
});

test('bot shot aim targets the side opposite the keeper while staying inside the posts', () => {
  const leftKeeper = chooseShotTargetX({ keeperX: -1.8 });
  const rightKeeper = chooseShotTargetX({ keeperX: 1.8 });
  assert.ok(leftKeeper > 0);
  assert.ok(rightKeeper < 0);
  assert.ok(Math.abs(leftKeeper) < 4.2);
  assert.equal(chooseShotTargetX({ keeperX: NaN }), 0);
  assert.equal(chooseShotTargetX({ keeperX: 0, goalHalfWidth: -1 }), 0);
});

test('team progress increases toward either team’s attacking goal', () => {
  assert.ok(getTeamProgress(-12, -1) > getTeamProgress(-4, -1));
  assert.ok(getTeamProgress(12, 1) > getTeamProgress(4, 1));
});
