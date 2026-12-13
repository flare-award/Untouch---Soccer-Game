import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beginTrainingChallengeShot,
  createTrainingChallenge,
  getTrainingChallengeBest,
  resolveTrainingChallengeShot,
  sanitizeTrainingChallengeBest,
  startTrainingChallenge,
  tickTrainingChallenge,
  TRAINING_CHALLENGE_SHOT_LIMIT,
} from '../src/trainingChallenge.js';

test('challenge counts one completed goal per resolved shot and retains no pending attempt', () => {
  const shot = beginTrainingChallengeShot(startTrainingChallenge());
  assert.equal(shot.started, true);
  assert.equal(shot.challenge.attempts, 1);
  assert.equal(shot.challenge.pending, true);
  const scored = resolveTrainingChallengeShot(shot.challenge, true);
  assert.equal(scored.goals, 1);
  assert.equal(scored.pending, false);
  assert.equal(scored.complete, false);
});

test('the tenth resolved attempt completes the series and best score only improves', () => {
  let challenge = startTrainingChallenge();
  for (let index = 0; index < TRAINING_CHALLENGE_SHOT_LIMIT; index++) {
    challenge = beginTrainingChallengeShot(challenge).challenge;
    challenge = resolveTrainingChallengeShot(challenge, index % 2 === 0);
  }
  assert.equal(challenge.attempts, 10);
  assert.equal(challenge.goals, 5);
  assert.equal(challenge.complete, true);
  assert.equal(beginTrainingChallengeShot(challenge).started, false);
  assert.equal(getTrainingChallengeBest(3, challenge), 5);
  assert.equal(getTrainingChallengeBest(7, challenge), 7);
});

test('a new shot settles an unresolved prior shot as a miss without double-counting', () => {
  let challenge = beginTrainingChallengeShot(startTrainingChallenge()).challenge;
  const next = beginTrainingChallengeShot(challenge);
  assert.equal(next.previousMissed, true);
  assert.equal(next.challenge.attempts, 2);
  assert.equal(next.challenge.goals, 0);
  assert.equal(next.challenge.pending, true);
});

test('unresolved shots time out as misses and malformed best scores sanitize safely', () => {
  let challenge = beginTrainingChallengeShot(startTrainingChallenge()).challenge;
  challenge = tickTrainingChallenge(challenge, 5.9);
  assert.equal(challenge.pending, true);
  challenge = tickTrainingChallenge(challenge, 0.2);
  assert.equal(challenge.pending, false);
  assert.equal(challenge.attempts, 1);
  assert.equal(challenge.goals, 0);
  assert.equal(sanitizeTrainingChallengeBest(99), 10);
  assert.equal(sanitizeTrainingChallengeBest(-1), 0);
  assert.equal(sanitizeTrainingChallengeBest('8'), 0);
  assert.deepEqual(createTrainingChallenge(), { active: false, attempts: 0, goals: 0, pending: false, shotAge: 0, complete: false });
});
