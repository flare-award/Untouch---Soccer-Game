export function transferPossession(previousOwner, nextOwner) {
  if (previousOwner === nextOwner) return nextOwner;
  if (previousOwner) previousOwner.hasBall = false;
  if (nextOwner) nextOwner.hasBall = true;
  return nextOwner;
}
