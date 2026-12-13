const EMPTY_CAREER = Object.freeze({ played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, xp: 0 });
export const XP_PER_CAREER_LEVEL = 250;

function boundedCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, 1_000_000) : 0;
}

export function sanitizeCareer(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...EMPTY_CAREER };
  const played = boundedCount(value.played);
  const wins = boundedCount(value.wins);
  const draws = boundedCount(value.draws);
  const losses = boundedCount(value.losses);
  const resultsFitPlayed = wins + draws + losses <= played;
  return {
    played,
    wins: resultsFitPlayed ? wins : 0,
    draws: resultsFitPlayed ? draws : 0,
    losses: resultsFitPlayed ? losses : 0,
    goalsFor: boundedCount(value.goalsFor),
    goalsAgainst: boundedCount(value.goalsAgainst),
    xp: boundedCount(value.xp),
  };
}

export function getMatchXpReward(homeGoals, awayGoals) {
  if (!Number.isSafeInteger(homeGoals) || homeGoals < 0 || !Number.isSafeInteger(awayGoals) || awayGoals < 0) {
    throw new RangeError('Match scores must be non-negative safe integers.');
  }
  const resultBonus = homeGoals > awayGoals ? 75 : homeGoals === awayGoals ? 35 : 10;
  return 50 + (homeGoals + awayGoals) * 25 + resultBonus;
}

export function getCareerProgress(career) {
  const xp = sanitizeCareer(career).xp;
  const level = Math.floor(xp / XP_PER_CAREER_LEVEL) + 1;
  const levelXp = xp % XP_PER_CAREER_LEVEL;
  return { level, xp, levelXp, xpToNextLevel: XP_PER_CAREER_LEVEL, progress: levelXp / XP_PER_CAREER_LEVEL };
}

export function recordCareerMatch(career, homeGoals, awayGoals) {
  const reward = getMatchXpReward(homeGoals, awayGoals);
  const current = sanitizeCareer(career);
  return {
    played: current.played + 1,
    wins: current.wins + Number(homeGoals > awayGoals),
    draws: current.draws + Number(homeGoals === awayGoals),
    losses: current.losses + Number(homeGoals < awayGoals),
    goalsFor: current.goalsFor + homeGoals,
    goalsAgainst: current.goalsAgainst + awayGoals,
    xp: Math.min(1_000_000, current.xp + reward),
  };
}

export function formatCareerRecord(career) {
  const { played, wins, draws, losses, goalsFor, goalsAgainst } = sanitizeCareer(career);
  return `${wins}W · ${draws}D · ${losses}L  |  ${goalsFor}–${goalsAgainst} GOALS  |  ${played} MATCH${played === 1 ? '' : 'ES'}`;
}
