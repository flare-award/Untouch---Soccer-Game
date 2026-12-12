export function chooseBotAction({ goalDistance, pressureDistance, openForwardPass, difficulty, shotRoll = 0.5, passRoll = 0.5 }) {
  if (goalDistance <= difficulty.shotRange && shotRoll < difficulty.shotChance) return 'shoot';
  if (openForwardPass && pressureDistance <= difficulty.passPressure && passRoll < difficulty.passChance) return 'pass';
  return 'carry';
}

export function getTeamProgress(z, attackDirection) {
  return z * attackDirection;
}

function entityPosition(entity) {
  return entity?.root?.position ?? entity?.position ?? entity;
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
