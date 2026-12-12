export function predictKeeperIntercept(position, velocity, keeperZ, maxTime = 1.8, halfWidth = 3.25) {
  if (velocity.z >= -1 || position.z >= -17) return null;
  const time = (keeperZ - position.z) / velocity.z;
  if (time <= 0 || time > maxTime) return null;
  return {
    time,
    x: Math.max(-halfWidth, Math.min(halfWidth, position.x + velocity.x * time)),
  };
}

export function isKeeperSaveWindow(position, velocity, keeperX, keeperZ, reach) {
  return velocity.z < -1
    && position.z <= keeperZ + 1.05
    && position.z >= keeperZ - 1.05
    && position.y <= 3.1
    && Math.abs(position.x - keeperX) <= reach + 0.38;
}
