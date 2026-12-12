const FIELD_STATS = ['goals', 'shots', 'passes', 'tackles', 'touches'];

function count(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function aggregateTeamStats(outfieldPlayers, goalkeeper) {
  const total = Object.fromEntries(FIELD_STATS.map((stat) => [stat, 0]));
  for (const player of outfieldPlayers ?? []) {
    for (const stat of FIELD_STATS) total[stat] += count(player?.matchStats?.[stat]);
  }
  total.saves = count(goalkeeper?.matchStats?.saves);
  return total;
}
