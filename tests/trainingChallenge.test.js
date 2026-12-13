import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beginTrainingChallengeAttempt,
  createTrainingChallenge,
  getTrainingChallengeBest,
  isTrainingPassComplete,
  resolveTrainingChallengeAttempt,
  sanitizeTrainingChallengeBest,
  startTrainingChallenge,
  tickTrainingChallenge,
  TRAINING_CHALLENGE_LIMIT,
} from '../src/trainingChallenge.js';

test('challenge counts successful target attempts and keeps one pending result at a time', () => {
  const shot = beginTrainingChallengeAttempt(startTrainingChallenge('shooting'));
  assert.equal(shot.started, true);
  assert.equal(shot.challenge.attempts, 1);
  assert.equal(shot.challenge.pending, true);
  assert.equal(shot.challenge.type, 'shooting');
  const scored = resolveTrainingChallengeAttempt(shot.challenge, true);
  assert.equal(scored.successes, 1);
  assert.equal(scored.pending, false);
  assert.equal(scored.complete, false);
});

test('passing challenge succeeds only on a completed user pass to a teammate', () => {
  assert.equal(isTrainingPassComplete({ lastTouchIsUser: true, receiverTeam: 'blue', userTeam: 'blue', receiverIsUser: false }), true);
  assert.equal(isTrainingPassComplete({ lastTouchIsUser: true, receiverTeam: 'red', userTeam: 'blue', receiverIsUser: false }), false);
  assert.equal(isTrainingPassComplete({ lastTouchIsUser: false, receiverTeam: 'blue', userTeam: 'blue', receiverIsUser: false }), false);
  assert.equal(isTrainingPassComplete({ lastTouchIsUser: true, receiverTeam: 'blue', userTeam: 'blue', receiverIsUser: true }), false);
  assert.equal(isTrainingPassComplete({ lastTouchIsUser: true, receiverTeam: 'blue', userTeam: 'blue' }), false);
});

test('the tenth resolved attempt completes the series and best score only improves', () => {
  let challenge = startTrainingChallenge('passing');
  for (let index = 0; index < TRAINING_CHALLENGE_LIMIT; index++) {
    challenge = beginTrainingChallengeAttempt(challenge).challenge;
    challenge = resolveTrainingChallengeAttempt(challenge, index % 2 === 0);
  }
  assert.equal(challenge.attempts, 10);
  assert.equal(challenge.successes, 5);
  assert.equal(challenge.type, 'passing');
  assert.equal(challenge.complete, true);
  assert.equal(beginTrainingChallengeAttempt(challenge).started, false);
  assert.equal(getTrainingChallengeBest(3, challenge), 5);
  assert.equal(getTrainingChallengeBest(7, challenge), 7);
});

test('a new attempt settles an unresolved prior attempt as a miss without double-counting', () => {
  let challenge = beginTrainingChallengeAttempt(startTrainingChallenge()).challenge;
  const next = beginTrainingChallengeAttempt(challenge);
  assert.equal(next.previousMissed, true);
  assert.equal(next.challenge.attempts, 2);
  assert.equal(next.challenge.successes, 0);
  assert.equal(next.challenge.pending, true);
});

test('unresolved attempts time out as misses and malformed best scores sanitize safely', () => {
  let challenge = beginTrainingChallengeAttempt(startTrainingChallenge()).challenge;
  challenge = tickTrainingChallenge(challenge, 5.9);
  assert.equal(challenge.pending, true);
  challenge = tickTrainingChallenge(challenge, 0.2);
  assert.equal(challenge.pending, false);
  assert.equal(challenge.attempts, 1);
  assert.equal(challenge.successes, 0);
  assert.equal(sanitizeTrainingChallengeBest(99), 10);
  assert.equal(sanitizeTrainingChallengeBest(-1), 0);
  assert.equal(sanitizeTrainingChallengeBest('8'), 0);
  assert.deepEqual(createTrainingChallenge(), { active: false, type: 'shooting', attempts: 0, successes: 0, pending: false, attemptAge: 0, complete: false });
  assert.equal(startTrainingChallenge('unexpected').type, 'shooting');
});
