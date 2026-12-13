export function characterUnlockLevel(character) {
  if (character?.unlock?.available === true && character.unlock.type === 'starter') return 1;
  const level = character?.unlock?.level;
  return character?.unlock?.type === 'career-level' && Number.isInteger(level) && level > 1 ? level : null;
}

export function getUnlockedCharacters(characters, careerLevel = 1) {
  if (!Array.isArray(characters)) return [];
  const level = Number.isInteger(careerLevel) && careerLevel >= 1 ? careerLevel : 1;
  return characters.filter((character) => {
    const requiredLevel = characterUnlockLevel(character);
    return requiredLevel !== null && requiredLevel <= level;
  });
}
