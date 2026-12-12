export function chooseBotAction({ goalDistance, pressureDistance, openForwardPass, difficulty, shotRoll = 0.5, passRoll = 0.5 }) {
  if (goalDistance <= difficulty.shotRange && shotRoll < difficulty.shotChance) return 'shoot';
  if (openForwardPass && pressureDistance <= difficulty.passPressure && passRoll < difficulty.passChance) return 'pass';
  return 'carry';
}

export function getTeamProgress(z, attackDirection) {
  return z * attackDirection;
}
