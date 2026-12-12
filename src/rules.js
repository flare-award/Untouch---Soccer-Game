export const MATCH_DURATION_SECONDS = 360;
export const KICKOFF_COUNTDOWN_SECONDS = 3;
export const EARLY_WIN_GOAL_DIFFERENCE = 4;
export const SHOT_SPEED = Object.freeze({ minimum: 9, maximum: 28, chargingPerSecond: 19 });
export const PASS_SPEED = Object.freeze({ minimum: 4.8, maximum: 12.8 });
export const SLIDE_STAMINA_COST = 13;
export const SLIDE_COOLDOWN_SECONDS = 1.15;
export const SLIDE_DURATION_SECONDS = 0.58;

export function canTacklePossession(tacklerTeam, ownerTeam) {
  return ownerTeam == null || tacklerTeam !== ownerTeam;
}

export function canSlide({ verticalPosition, stamina, cooldown }) {
  return Number.isFinite(verticalPosition)
    && Number.isFinite(stamina)
    && Number.isFinite(cooldown)
    && verticalPosition <= 0.1
    && stamina >= SLIDE_STAMINA_COST
    && cooldown <= 0;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function shotSpeed(charge, isPass = false, skillMultiplier = 1) {
  const normalized = clamp(charge, 0, 1);
  const profileMultiplier = clamp(skillMultiplier, 0.8, 1.16);
  const base = isPass
    ? PASS_SPEED.minimum + normalized * (PASS_SPEED.maximum - PASS_SPEED.minimum)
    : SHOT_SPEED.minimum + normalized * SHOT_SPEED.chargingPerSecond;
  const bounds = isPass ? PASS_SPEED : SHOT_SPEED;
  return clamp(base * profileMultiplier, bounds.minimum, bounds.maximum);
}

export function hasEarlyWinner(homeGoals, awayGoals) {
  return Math.abs(homeGoals - awayGoals) >= EARLY_WIN_GOAL_DIFFERENCE;
}

export function getMatchOutcome(homeGoals, awayGoals) {
  if (homeGoals > awayGoals) return 'home';
  if (awayGoals > homeGoals) return 'away';
  return 'draw';
}
