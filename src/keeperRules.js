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

export function shouldKeeperCatch({ speed, height, contested = false, maxSpeed = 9.5, maxHeight = 1.8 }) {
  return [speed, height, maxSpeed, maxHeight].every(Number.isFinite)
    && speed >= 0 && speed <= maxSpeed
    && height >= 0 && height <= maxHeight
    && contested === false;
}

function entityPosition(entity) {
  return entity?.root?.position ?? entity?.position ?? entity;
}

export function chooseKeeperDistributionTarget({ keeper, teammates, opponents = [], attackDirection, maxDistance = 40 }) {
  const origin = entityPosition(keeper);
  if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z)
    || !Array.isArray(teammates) || !Array.isArray(opponents)
    || !Number.isFinite(attackDirection) || Math.abs(attackDirection) !== 1
    || !Number.isFinite(maxDistance) || maxDistance <= 0) return null;

  let best = null;
  let bestScore = -Infinity;
  for (const teammate of teammates) {
    const target = entityPosition(teammate);
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.z)) continue;
    const dx = target.x - origin.x;
    const dz = target.z - origin.z;
    const distance = Math.hypot(dx, dz);
    const forwardProgress = dz * attackDirection;
    if (distance < 2 || distance > maxDistance || forwardProgress < -2) continue;
    let nearestOpponent = 12;
    for (const opponent of opponents) {
      const defender = entityPosition(opponent);
      if (!defender || !Number.isFinite(defender.x) || !Number.isFinite(defender.z)) continue;
      nearestOpponent = Math.min(nearestOpponent, Math.hypot(target.x - defender.x, target.z - defender.z));
    }
    const score = forwardProgress * 1.1 + Math.min(nearestOpponent, 12) * .55 - distance * .3;
    if (score > bestScore) {
      best = teammate;
      bestScore = score;
    }
  }
  return best;
}
