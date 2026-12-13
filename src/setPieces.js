function oppositeTeam(team) {
  return team === 'home' ? 'away' : 'home';
}

export function getBoundaryRestart({ x, y = 0.4, z, halfWidth, halfLength, goalHalfWidth = 4.1, goalHeight = 3.5, endLineMargin = 1.7, lastTouchTeam = null }) {
  if (![x, y, z, halfWidth, halfLength, goalHalfWidth, goalHeight, endLineMargin].every(Number.isFinite)
      || halfWidth <= 0 || halfLength <= 0 || goalHalfWidth <= 0 || goalHeight <= 0 || endLineMargin < 0
      || ![null, 'home', 'away'].includes(lastTouchTeam)) return null;

  const outsideSideline = Math.abs(x) > halfWidth;
  const outsideGoalLine = Math.abs(z) > halfLength + endLineMargin;
  if (!outsideSideline && !outsideGoalLine) return null;

  if (outsideGoalLine && Math.abs(x) < goalHalfWidth && y < goalHeight) return null;

  if (outsideSideline && !outsideGoalLine) {
    const xSign = Math.sign(x) || 1;
    const restartTeam = lastTouchTeam ? oppositeTeam(lastTouchTeam) : 'home';
    return {
      type: 'throw-in',
      restartTeam,
      position: {
        x: xSign * (halfWidth - 1.8),
        z: Math.max(-halfLength + 2, Math.min(halfLength - 2, z)),
      },
    };
  }

  const defendingTeam = z < 0 ? 'away' : 'home';
  const isCorner = lastTouchTeam === defendingTeam;
  const endSign = Math.sign(z);
  const xSign = Math.sign(x) || 1;
  return {
    type: isCorner ? 'corner' : 'goal-kick',
    restartTeam: isCorner ? oppositeTeam(defendingTeam) : defendingTeam,
    position: isCorner
      ? { x: xSign * (halfWidth - 0.65), z: endSign * (halfLength - 0.65) }
      : { x: 0, z: endSign * (halfLength - 4.5) },
  };
}
