import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateTeamStats } from '../src/matchStats.js';

test('result stats aggregate the squad and report its goalkeeper saves', () => {
  const squad = [
    { matchStats: { goals: 2, shots: 4, passes: 6, tackles: 1, touches: 10, saves: 99 } },
    { matchStats: { goals: 1, shots: 3, passes: 2, tackles: 4, touches: 8 } },
  ];
  const keeper = { matchStats: { saves: 3 } };
  assert.deepEqual(aggregateTeamStats(squad, keeper), {
    goals: 3, shots: 7, passes: 8, tackles: 5, touches: 18, saves: 3,
  });
});

test('result aggregation tolerates absent players or malformed individual stat values', () => {
  assert.deepEqual(aggregateTeamStats([null, { matchStats: { goals: -1, shots: 2.5 } }], null), {
    goals: 0, shots: 0, passes: 0, tackles: 0, touches: 0, saves: 0,
  });
});
