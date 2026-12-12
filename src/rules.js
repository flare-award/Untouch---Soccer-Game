export const MATCH_DURATION_SECONDS = 360;
export const EARLY_WIN_GOAL_DIFFERENCE = 4;
export const SHOT_SPEED = Object.freeze({ minimum: 9, maximum: 28, chargingPerSecond: 19 });
export const PASS_SPEED = Object.freeze({ minimum: 4.8, maximum: 12.8 });

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function shotSpeed(charge, isPass = false) {
  const normalized = clamp(charge, 0, 1);
  return isPass
    ? PASS_SPEED.minimum + normalized * (PASS_SPEED.maximum - PASS_SPEED.minimum)
    : SHOT_SPEED.minimum + normalized * SHOT_SPEED.chargingPerSecond;
}

export function hasEarlyWinner(homeGoals, awayGoals) {
  return Math.abs(homeGoals - awayGoals) >= EARLY_WIN_GOAL_DIFFERENCE;
}
