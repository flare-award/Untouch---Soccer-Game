export const TRAINING_CHALLENGE_SHOT_LIMIT = 10;
export const TRAINING_CHALLENGE_SHOT_TIMEOUT = 6;

export function createTrainingChallenge(active = false) {
  return { active: Boolean(active), attempts: 0, goals: 0, pending: false, shotAge: 0, complete: false };
}

export function startTrainingChallenge() {
  return createTrainingChallenge(true);
}

export function beginTrainingChallengeShot(challenge) {
  if (!challenge?.active || challenge.complete) return { challenge, started: false, previousMissed: false };
  const previousMissed = challenge.pending;
  if (challenge.attempts >= TRAINING_CHALLENGE_SHOT_LIMIT) {
    const finished = { ...challenge, pending: false, shotAge: 0, complete: true };
    return { challenge: finished, started: false, previousMissed };
  }
  return {
    challenge: { ...challenge, attempts: challenge.attempts + 1, pending: true, shotAge: 0, complete: false },
    started: true,
    previousMissed,
  };
}

export function resolveTrainingChallengeShot(challenge, scored = false) {
  if (!challenge?.active || !challenge.pending) return challenge;
  const goals = challenge.goals + Number(Boolean(scored));
  const complete = challenge.attempts >= TRAINING_CHALLENGE_SHOT_LIMIT;
  return { ...challenge, goals, pending: false, shotAge: 0, complete };
}

export function tickTrainingChallenge(challenge, deltaSeconds) {
  if (!challenge?.active || !challenge.pending || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return challenge;
  const shotAge = challenge.shotAge + Math.min(deltaSeconds, TRAINING_CHALLENGE_SHOT_TIMEOUT);
  if (shotAge >= TRAINING_CHALLENGE_SHOT_TIMEOUT) return resolveTrainingChallengeShot(challenge, false);
  return { ...challenge, shotAge };
}

export function sanitizeTrainingChallengeBest(value) {
  return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, TRAINING_CHALLENGE_SHOT_LIMIT) : 0;
}

export function getTrainingChallengeBest(currentBest, challenge) {
  const best = sanitizeTrainingChallengeBest(currentBest);
  if (!challenge?.complete) return best;
  return Math.max(best, Math.min(TRAINING_CHALLENGE_SHOT_LIMIT, challenge.goals));
}
