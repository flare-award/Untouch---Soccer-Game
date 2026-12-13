export const TRAINING_CHALLENGE_LIMIT = 10;
export const TRAINING_CHALLENGE_TIMEOUT = 6;
export const TRAINING_CHALLENGE_TYPES = Object.freeze(['shooting', 'passing']);

function safeType(type) {
  return TRAINING_CHALLENGE_TYPES.includes(type) ? type : 'shooting';
}

export function createTrainingChallenge(active = false, type = 'shooting') {
  return { active: Boolean(active), type: safeType(type), attempts: 0, successes: 0, pending: false, attemptAge: 0, complete: false };
}

export function startTrainingChallenge(type = 'shooting') {
  return createTrainingChallenge(true, type);
}

export function beginTrainingChallengeAttempt(challenge) {
  if (!challenge?.active || challenge.complete) return { challenge, started: false, previousMissed: false };
  const previousMissed = challenge.pending;
  if (challenge.attempts >= TRAINING_CHALLENGE_LIMIT) {
    return { challenge: { ...challenge, pending: false, attemptAge: 0, complete: true }, started: false, previousMissed };
  }
  return {
    challenge: { ...challenge, attempts: challenge.attempts + 1, pending: true, attemptAge: 0, complete: false },
    started: true,
    previousMissed,
  };
}

export function resolveTrainingChallengeAttempt(challenge, successful = false) {
  if (!challenge?.active || !challenge.pending) return challenge;
  const successes = challenge.successes + Number(Boolean(successful));
  return { ...challenge, successes, pending: false, attemptAge: 0, complete: challenge.attempts >= TRAINING_CHALLENGE_LIMIT };
}

export function tickTrainingChallenge(challenge, deltaSeconds) {
  if (!challenge?.active || !challenge.pending || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return challenge;
  const attemptAge = challenge.attemptAge + Math.min(deltaSeconds, TRAINING_CHALLENGE_TIMEOUT);
  if (attemptAge >= TRAINING_CHALLENGE_TIMEOUT) return resolveTrainingChallengeAttempt(challenge, false);
  return { ...challenge, attemptAge };
}

export function isTrainingPassComplete({ lastTouchIsUser, receiverTeam, userTeam, receiverIsUser }) {
  return lastTouchIsUser === true && receiverTeam === userTeam && receiverIsUser === false;
}

export function sanitizeTrainingChallengeBest(value) {
  return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, TRAINING_CHALLENGE_LIMIT) : 0;
}

export function getTrainingChallengeBest(currentBest, challenge) {
  const best = sanitizeTrainingChallengeBest(currentBest);
  if (!challenge?.complete) return best;
  return Math.max(best, Math.min(TRAINING_CHALLENGE_LIMIT, challenge.successes));
}
