export function keeperLevelForDifficulty(difficultyIndex) {
  return Number.isInteger(difficultyIndex) && difficultyIndex >= 0 && difficultyIndex <= 2
    ? difficultyIndex + 1
    : 2;
}

export function getKeeperSaveReach({ baseReach, diveActive, diveSide, keeperX, ballX, diveBonus = 0.85 }) {
  if (![baseReach, diveSide, keeperX, ballX, diveBonus].every(Number.isFinite) || baseReach < 0 || diveBonus < 0) return 0;
  const ballSide = Math.sign(ballX - keeperX);
  return baseReach + (diveActive && ballSide !== 0 && ballSide === Math.sign(diveSide) ? diveBonus : 0);
}

export function predictKeeperIntercept(position, velocity, keeperZ, maxTime = 1.8, halfWidth = 3.25) {
  const goalDirection = Math.sign(keeperZ);
  if (!goalDirection || velocity.z * goalDirection <= 1 || position.z * goalDirection <= 17) return null;
  const time = (keeperZ - position.z) / velocity.z;
  if (time <= 0 || time > maxTime) return null;
  return {
    time,
    x: Math.max(-halfWidth, Math.min(halfWidth, position.x + velocity.x * time)),
  };
}

export function isKeeperSaveWindow(position, velocity, keeperX, keeperZ, reach) {
  const goalDirection = Math.sign(keeperZ);
  return Boolean(goalDirection)
    && velocity.z * goalDirection > 1
    && Math.abs(position.z - keeperZ) <= 1.05
    && position.y <= 3.1
    && Math.abs(position.x - keeperX) <= reach + 0.38;
}
