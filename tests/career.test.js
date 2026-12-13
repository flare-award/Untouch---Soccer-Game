import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCareerRecord, getCareerProgress, getMatchXpReward, recordCareerMatch, sanitizeCareer } from '../src/career.js';

test('career storage sanitizes malformed values and rejects impossible records', () => {
  assert.deepEqual(sanitizeCareer(null), { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, xp: 0 });
  assert.deepEqual(sanitizeCareer({ played: 2, wins: 2, draws: 1, losses: 0, goalsFor: -3, goalsAgainst: 'bad' }), {
    played: 2, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, xp: 0,
  });
  assert.equal(sanitizeCareer({ played: Number.MAX_SAFE_INTEGER + 1 }).played, 0);
});

test('career records count wins, draws, losses, and goals from the home player perspective', () => {
  let career = sanitizeCareer(null);
  career = recordCareerMatch(career, 3, 1);
  career = recordCareerMatch(career, 0, 0);
  career = recordCareerMatch(career, 1, 2);
  assert.deepEqual(career, { played: 3, wins: 1, draws: 1, losses: 1, goalsFor: 4, goalsAgainst: 3, xp: 445 });
  assert.equal(formatCareerRecord(career), '1W · 1D · 1L  |  4–3 GOALS  |  3 MATCHES');
});

test('career XP rewards include a match bonus, goal bonuses, and a result bonus', () => {
  assert.equal(getMatchXpReward(0, 0), 85);
  assert.equal(getMatchXpReward(2, 1), 200);
  assert.equal(getMatchXpReward(1, 1), 135);
  assert.throws(() => getMatchXpReward(-1, 0), RangeError);
});

test('career level progress migrates legacy saves and advances every 250 XP', () => {
  const legacy = sanitizeCareer({ played: 5, wins: 3, draws: 1, losses: 1, goalsFor: 9, goalsAgainst: 4 });
  assert.equal(legacy.played, 5);
  assert.equal(legacy.wins, 3);
  assert.equal(legacy.xp, 0);
  assert.deepEqual(getCareerProgress({ xp: 275 }), { level: 2, xp: 275, levelXp: 25, xpToNextLevel: 250, progress: 0.1 });
});

test('career record rejects invalid scores without mutating the existing record', () => {
  const career = { played: 1, wins: 1, draws: 0, losses: 0, goalsFor: 2, goalsAgainst: 0 };
  assert.throws(() => recordCareerMatch(career, -1, 0), RangeError);
  assert.throws(() => recordCareerMatch(career, 0, 1.5), RangeError);
  assert.deepEqual(career, { played: 1, wins: 1, draws: 0, losses: 0, goalsFor: 2, goalsAgainst: 0 });
});
