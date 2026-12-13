import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareerBackup, parseCareerBackup, serializeCareerBackup } from '../src/careerBackup.js';

const career = { played: 4, wins: 2, draws: 1, losses: 1, goalsFor: 8, goalsAgainst: 5, xp: 615 };

test('career backups round-trip sanitized progress, selected profile, and a timestamp', () => {
  const serialized = serializeCareerBackup(career, 'kaito-arashi-breakaway', '2026-12-13T09:30:00.000Z');
  assert.deepEqual(parseCareerBackup(serialized), { career, selectedCharacterId: 'kaito-arashi-breakaway' });
  const envelope = createCareerBackup(career, 'kaito-arashi-breakaway', '2026-12-13T09:30:00.000Z');
  assert.equal(envelope.format, 'blue-lock-egoist-career');
  assert.equal(envelope.version, 1);
  assert.equal(envelope.exportedAt, '2026-12-13T09:30:00.000Z');
});

test('career backup import migrates valid legacy records without XP to zero XP', () => {
  const legacy = { format: 'blue-lock-egoist-career', version: 1, career: { played: 1, wins: 1, draws: 0, losses: 0, goalsFor: 2, goalsAgainst: 0 } };
  assert.deepEqual(parseCareerBackup(JSON.stringify(legacy)), {
    career: { ...legacy.career, xp: 0 },
    selectedCharacterId: null,
  });
});

test('career backup import rejects invalid JSON, unsupported versions, malformed counters, and impossible results', () => {
  assert.throws(() => parseCareerBackup('{'), /valid JSON/);
  assert.throws(() => parseCareerBackup(JSON.stringify({ ...createCareerBackup(career), version: 2 })), /supported/);
  for (const invalidCareer of [
    { ...career, played: -1 },
    { ...career, xp: 1_000_001 },
    { ...career, wins: 4, losses: 2 },
  ]) {
    assert.throws(() => parseCareerBackup(JSON.stringify({ ...createCareerBackup(career), career: invalidCareer })), /career record.*invalid/);
  }
});

test('career backup import rejects unexpected player IDs instead of trusting file data', () => {
  const backup = createCareerBackup(career);
  backup.selectedCharacterId = '../settings';
  assert.throws(() => parseCareerBackup(JSON.stringify(backup)), /player ID.*invalid/);
  assert.equal(createCareerBackup(career, '../settings').selectedCharacterId, null);
});
