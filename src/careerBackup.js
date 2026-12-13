import { sanitizeCareer } from './career.js';

export const CAREER_BACKUP_FORMAT = 'blue-lock-egoist-career';
export const CAREER_BACKUP_VERSION = 1;
const CAREER_FIELDS = ['played', 'wins', 'draws', 'losses', 'goalsFor', 'goalsAgainst'];

function isValidCount(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000;
}

export function createCareerBackup(career, selectedCharacterId = null, exportedAt = new Date().toISOString()) {
  const cleanCareer = sanitizeCareer(career);
  return {
    format: CAREER_BACKUP_FORMAT,
    version: CAREER_BACKUP_VERSION,
    exportedAt: typeof exportedAt === 'string' && Number.isFinite(Date.parse(exportedAt)) ? exportedAt : new Date().toISOString(),
    career: cleanCareer,
    selectedCharacterId: typeof selectedCharacterId === 'string' && /^[a-z0-9-]{1,80}$/i.test(selectedCharacterId) ? selectedCharacterId : null,
  };
}

export function serializeCareerBackup(career, selectedCharacterId = null, exportedAt) {
  return `${JSON.stringify(createCareerBackup(career, selectedCharacterId, exportedAt), null, 2)}\n`;
}

export function parseCareerBackup(serialized) {
  let backup;
  try {
    backup = JSON.parse(serialized);
  } catch {
    throw new TypeError('The selected file is not valid JSON.');
  }
  if (!backup || typeof backup !== 'object' || Array.isArray(backup)
      || backup.format !== CAREER_BACKUP_FORMAT || backup.version !== CAREER_BACKUP_VERSION
      || !backup.career || typeof backup.career !== 'object' || Array.isArray(backup.career)) {
    throw new TypeError('This file is not a supported career backup.');
  }
  const record = backup.career;
  if (!CAREER_FIELDS.every((field) => isValidCount(record[field]))
      || (record.xp !== undefined && !isValidCount(record.xp))
      || record.wins + record.draws + record.losses > record.played) {
    throw new TypeError('The career record in this backup is invalid.');
  }
  const selectedCharacterId = backup.selectedCharacterId ?? null;
  if (selectedCharacterId !== null && (typeof selectedCharacterId !== 'string' || !/^[a-z0-9-]{1,80}$/i.test(selectedCharacterId))) {
    throw new TypeError('The selected player ID in this backup is invalid.');
  }
  return {
    career: sanitizeCareer(record),
    selectedCharacterId,
  };
}
