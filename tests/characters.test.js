import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const catalog = JSON.parse(await readFile(new URL('../assets/data/characters.json', import.meta.url), 'utf8'));
const STAT_KEYS = ['speed', 'acceleration', 'stamina', 'shooting', 'passing', 'dribbling', 'ballControl', 'defense', 'jump'];

test('starter character versions have unique IDs and bounded stat profiles', () => {
  const ids = catalog.characters.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const entry of catalog.characters) {
    assert.ok(entry.name && entry.version && entry.role);
    assert.match(entry.appearance.jersey, /^#[0-9a-f]{6}$/i);
    assert.match(entry.appearance.hair, /^#[0-9a-f]{6}$/i);
    for (const key of STAT_KEYS) assert.ok(entry.stats[key] >= 1 && entry.stats[key] <= 100, `${entry.id} ${key}`);
  }
});

test('career roster includes three starter profiles and unlocks original archetypes across early levels', () => {
  const starters = catalog.characters.filter((entry) => entry.unlock.type === 'starter' && entry.unlock.available);
  const unlockable = catalog.characters.filter((entry) => entry.unlock.type === 'career-level');
  assert.equal(starters.length, 3);
  assert.deepEqual(unlockable.map((entry) => entry.unlock.level), [2, 3, 4]);
  assert.ok(unlockable.every((entry) => entry.model === 'procedural-humanoid' && entry.abilities.length === 4));
  for (const entry of unlockable) {
    assert.deepEqual(entry.abilities.map((ability) => ability.key), ['R', 'T', 'F', 'G']);
    assert.ok(entry.abilities.every((ability) => ability.cooldownSeconds > 0 && ability.durationSeconds > 0));
  }
});

test('starter profiles have distinct specialties rather than one universal best', () => {
  const isagi = catalog.characters.find((entry) => entry.characterId === 'yoichi-isagi');
  const bachira = catalog.characters.find((entry) => entry.characterId === 'meguru-bachira');
  const kunigami = catalog.characters.find((entry) => entry.characterId === 'rensuke-kunigami');
  assert.equal(isagi.abilities.length, 4);
  assert.ok(bachira.stats.dribbling > isagi.stats.dribbling);
  assert.ok(bachira.stats.shooting < kunigami.stats.shooting);
  assert.ok(kunigami.stats.speed < bachira.stats.speed);
  assert.ok(kunigami.abilities.length === 0 && kunigami.abilityDataStatus);
});

test('career unlock ability kits have bounded, deliberately different effect strengths', () => {
  const kits = catalog.characters.filter((entry) => entry.unlock.type === 'career-level');
  for (const entry of kits) {
    assert.ok(entry.abilities.every((ability) => ability.strengthMultiplier >= 0.5 && ability.strengthMultiplier <= 1.5));
  }
  assert.equal(new Set(kits.map((entry) => entry.abilities.map((ability) => ability.strengthMultiplier).join(','))).size, kits.length);
});
