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

export function getCharacterAbilityTuning(characterId, abilityKey, characters) {
  if (typeof characterId !== 'string' || typeof abilityKey !== 'string' || !Array.isArray(characters)) {
    return { cooldownSeconds: null, durationSeconds: null };
  }
  const ability = characters.find((character) => character.id === characterId)?.abilities?.find((entry) => entry.key === abilityKey);
  return {
    cooldownSeconds: Number.isFinite(ability?.cooldownSeconds) && ability.cooldownSeconds > 0 ? ability.cooldownSeconds : null,
    durationSeconds: Number.isFinite(ability?.durationSeconds) && ability.durationSeconds > 0 ? ability.durationSeconds : null,
    strengthMultiplier: Number.isFinite(ability?.strengthMultiplier) && ability.strengthMultiplier >= 0.5 && ability.strengthMultiplier <= 1.5 ? ability.strengthMultiplier : null,
  };
}
