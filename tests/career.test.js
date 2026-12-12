import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCareerRecord, recordCareerMatch, sanitizeCareer } from '../src/career.js';

test('career storage sanitizes malformed values and rejects impossible records', () => {
  assert.deepEqual(sanitizeCareer(null), { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 });
  assert.deepEqual(sanitizeCareer({ played: 2, wins: 2, draws: 1, losses: 0, goalsFor: -3, goalsAgainst: 'bad' }), {
    played: 2, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0,
  });
  assert.equal(sanitizeCareer({ played: Number.MAX_SAFE_INTEGER + 1 }).played, 0);
});

test('career records count wins, draws, losses, and goals from the home player perspective', () => {
  let career = sanitizeCareer(null);
  career = recordCareerMatch(career, 3, 1);
  career = recordCareerMatch(career, 0, 0);
  career = recordCareerMatch(career, 1, 2);
  assert.deepEqual(career, { played: 3, wins: 1, draws: 1, losses: 1, goalsFor: 4, goalsAgainst: 3 });
  assert.equal(formatCareerRecord(career), '1W · 1D · 1L  |  4–3 GOALS  |  3 MATCHES');
});

test('career record rejects invalid scores without mutating the existing record', () => {
  const career = { played: 1, wins: 1, draws: 0, losses: 0, goalsFor: 2, goalsAgainst: 0 };
  assert.throws(() => recordCareerMatch(career, -1, 0), RangeError);
  assert.throws(() => recordCareerMatch(career, 0, 1.5), RangeError);
  assert.deepEqual(career, { played: 1, wins: 1, draws: 0, losses: 0, goalsFor: 2, goalsAgainst: 0 });
});
