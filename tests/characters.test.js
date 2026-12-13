import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getUnlockedCharacters } from '../src/characterProgression.js';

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

test('career roster includes three starter profiles and unlocks original archetypes across career levels', () => {
  const starters = catalog.characters.filter((entry) => entry.unlock.type === 'starter' && entry.unlock.available);
  const unlockable = catalog.characters.filter((entry) => entry.unlock.type === 'career-level');
  assert.equal(starters.length, 3);
  assert.deepEqual(unlockable.map((entry) => entry.unlock.level), [2, 3, 4, 5, 6, 7, 8, 9]);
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

test('late-career original profiles add distinct finisher, runner, and two-way roster options', () => {
  const byId = Object.fromEntries(catalog.characters.map((entry) => [entry.id, entry]));
  const finisher = byId['haru-kisaragi-finisher'];
  const runner = byId['shun-mizunaga-shadow-forward'];
  const midfielder = byId['kenta-ozora-field-general'];
  assert.equal(finisher.unlock.level, 5);
  assert.equal(runner.unlock.level, 6);
  assert.equal(midfielder.unlock.level, 7);
  assert.ok(finisher.stats.shooting >= 90 && finisher.stats.jump >= 85);
  assert.ok(runner.stats.speed >= 90 && runner.stats.dribbling >= 85);
  assert.ok(midfielder.stats.stamina >= 90 && midfielder.stats.defense >= 85 && midfielder.stats.passing >= 80);
  assert.equal(new Set([finisher.characterId, runner.characterId, midfielder.characterId]).size, 3);
  for (const profile of [finisher, runner, midfielder]) {
    assert.ok(!getUnlockedCharacters(catalog.characters, profile.unlock.level - 1).some((entry) => entry.id === profile.id));
    assert.ok(getUnlockedCharacters(catalog.characters, profile.unlock.level).some((entry) => entry.id === profile.id));
  }
});

test('levels eight and nine unlock original stopper and wing creator specialisms', () => {
  const byId = Object.fromEntries(catalog.characters.map((entry) => [entry.id, entry]));
  const stopper = byId['daichi-moriyama-stopper'];
  const creator = byId['renji-kurosawa-wing-creator'];
  assert.equal(stopper.unlock.level, 8);
  assert.equal(creator.unlock.level, 9);
  assert.ok(stopper.stats.defense >= 90 && stopper.stats.jump >= 85 && stopper.stats.stamina >= 90);
  assert.ok(creator.stats.dribbling >= 90 && creator.stats.passing >= 85 && creator.stats.acceleration >= 90);
  assert.notEqual(stopper.role, creator.role);
  for (const profile of [stopper, creator]) {
    assert.equal(profile.abilities.length, 4);
    assert.ok(profile.abilities.every((ability) => ability.strengthMultiplier >= 0.5 && ability.strengthMultiplier <= 1.5));
    assert.ok(!getUnlockedCharacters(catalog.characters, profile.unlock.level - 1).some((entry) => entry.id === profile.id));
    assert.ok(getUnlockedCharacters(catalog.characters, profile.unlock.level).some((entry) => entry.id === profile.id));
  }
});
