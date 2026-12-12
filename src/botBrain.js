export function chooseBotAction({ goalDistance, pressureDistance, openForwardPass, difficulty, shotRoll = 0.5, passRoll = 0.5 }) {
  const passIsAvailable = openForwardPass && pressureDistance <= difficulty.passPressure && passRoll < difficulty.passChance;
  const shotIsClear = goalDistance <= difficulty.shotRange * 0.75;
  if (passIsAvailable && !shotIsClear) return 'pass';
  if (goalDistance <= difficulty.shotRange && shotRoll < difficulty.shotChance) return 'shoot';
  if (passIsAvailable) return 'pass';
  return 'carry';
}

export function getTeamProgress(z, attackDirection) {
  return z * attackDirection;
}

export function chooseShotTargetX({ keeperX = 0, goalHalfWidth = 4.2, keeperReach = 1.3 } = {}) {
  if (![keeperX, goalHalfWidth, keeperReach].every(Number.isFinite) || goalHalfWidth <= 0 || keeperReach < 0) return 0;
  const margin = Math.min(0.35, goalHalfWidth * 0.12);
  const edge = Math.max(0, goalHalfWidth - margin);
  const lanes = [-edge, -edge * 0.67, 0, edge * 0.67, edge];
  return lanes.reduce((best, lane) => {
    const score = Math.abs(lane - keeperX) - Math.abs(lane) * 0.35;
    const bestScore = Math.abs(best - keeperX) - Math.abs(best) * 0.35;
    return score > bestScore ? lane : best;
  }, lanes[0]);
}

function entityPosition(entity) {
  return entity?.root?.position ?? entity?.position ?? entity;
}

export function shouldBotTackle({ isChaser, distance, stamina, cooldown }) {
  return isChaser === true
    && Number.isFinite(distance) && distance <= 2.15
    && Number.isFinite(stamina) && stamina >= 13
    && Number.isFinite(cooldown) && cooldown <= 0;
}

export function chooseDefensiveChaser({ carrier, defenders }) {
  const origin = entityPosition(carrier);
  if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z) || !Array.isArray(defenders)) return null;
  let chaser = null;
  let nearestDistance = Infinity;
  for (const defender of defenders) {
    if (!defender || defender.isKeeper || defender.isUser || defender.team === carrier.team) continue;
    const position = entityPosition(defender);
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) continue;
    const distance = Math.hypot(position.x - origin.x, position.z - origin.z);
    if (distance < nearestDistance) {
      chaser = defender;
      nearestDistance = distance;
    }
  }
  return chaser;
}

export function choosePassTarget({ passer, teammates, opponents, attackDirection, maxDistance = 28 }) {
  const origin = entityPosition(passer);
  if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z) || !Number.isFinite(attackDirection) || attackDirection === 0) return null;
  let best = null;
  let bestScore = -Infinity;
  for (const teammate of teammates) {
    const target = entityPosition(teammate);
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.z)) continue;
    const dx = target.x - origin.x;
    const dz = target.z - origin.z;
    const distance = Math.hypot(dx, dz);
    const forwardProgress = dz * attackDirection;
    if (distance < 1.2 || distance > maxDistance || forwardProgress < -3) continue;
    let nearestMarking = Infinity;
    for (const opponent of opponents) {
      const defender = entityPosition(opponent);
      if (!defender || !Number.isFinite(defender.x) || !Number.isFinite(defender.z)) continue;
      nearestMarking = Math.min(nearestMarking, Math.hypot(target.x - defender.x, target.z - defender.z));
    }
    const openSpace = Math.min(nearestMarking, 12);
    const score = forwardProgress * 1.5 + openSpace * .9 - distance * .35 + (forwardProgress > 1 ? 2 : 0);
    if (score > bestScore) {
      best = teammate;
      bestScore = score;
    }
  }
  return best;
}
