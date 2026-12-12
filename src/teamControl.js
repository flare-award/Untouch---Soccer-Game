export function nextControlledPlayer(current, roster) {
  const eligible = roster.filter((candidate) => candidate && candidate.team === current?.team && !candidate.isKeeper);
  if (eligible.length < 2) return null;
  const currentIndex = eligible.indexOf(current);
  return eligible[(currentIndex + 1) % eligible.length];
}
