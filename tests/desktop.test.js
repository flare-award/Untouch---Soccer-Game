import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

const packageJson = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));

test('Windows 10/11 desktop packaging targets a 64-bit installer and portable archive', () => {
  assert.equal(packageJson.main, 'electron/main.cjs');
  assert.equal(packageJson.build.appId, 'com.bluelock.egoistproject');
  assert.deepEqual(packageJson.build.win.target.map((target) => target.target), ['nsis', 'zip']);
  assert.ok(packageJson.scripts['package:windows'].includes('--win nsis zip --x64'));
  assert.ok(packageJson.scripts['build:desktop'].includes('--outDir dist-desktop'));
});

test('desktop shell only loads the bundled game with renderer isolation enabled', async () => {
  const main = await readFile(new URL('electron/main.cjs', root), 'utf8');
  assert.match(main, /loadFile\(gameHtml\)/);
  assert.match(main, /contextIsolation: true/);
  assert.match(main, /nodeIntegration: false/);
  assert.match(main, /sandbox: true/);
  assert.match(main, /requestSingleInstanceLock/);
  assert.match(main, /minWidth: 1024/);
  assert.match(main, /minHeight: 640/);
});

test('desktop build uses relative static asset references and has a Windows icon', async () => {
  const config = await readFile(new URL('vite.config.js', root), 'utf8');
  assert.match(config, /base: '\.\/'/);
  assert.equal(packageJson.build.win.icon, 'build/app.ico');
  const icon = await readFile(new URL('build/app.ico', root));
  assert.equal(icon.readUInt16LE(0), 0);
  assert.equal(icon.readUInt16LE(2), 1);
  assert.equal(icon.readUInt16LE(4), 4);
  const sizes = [];
  for (let index = 0; index < 4; index++) {
    const entry = 6 + index * 16;
    const width = icon[entry] || 256;
    const offset = icon.readUInt32LE(entry + 12);
    sizes.push(width);
    assert.equal(icon.readUInt16LE(entry + 4), 1);
    assert.equal(icon.readUInt16LE(entry + 6), 32);
    assert.equal(icon.readUInt32LE(offset), 40);
    assert.equal(icon.readUInt32LE(offset + 4), width);
    assert.equal(icon.readUInt32LE(offset + 8), width * 2);
  }
  assert.deepEqual(sizes, [16, 32, 48, 256]);
});

test('unlocked player kits alter ability cooldowns, active durations, and in-match effects', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const html = await readFile(new URL('index.html', root), 'utf8');
  assert.match(main, /getCharacterAbilityTuning\(player\.characterId,key,characterCatalogEntries\)/);
  assert.match(main, /cooldown:tuning\.cooldownSeconds\?\?baseConfig\.cooldown/);
  assert.match(main, /duration:tuning\.durationSeconds\?\?baseConfig\.duration/);
  assert.match(main, /strength:tuning\.strengthMultiplier\?\?1/);
  assert.match(main, /10\*config\.strength/);
  assert.match(main, /3\+power\*6\)\*player\.effectStrength\.curve/);
  assert.match(main, /0\.45\*p\.effectStrength\.control/);
  assert.match(main, /0\.35\*p\.effectStrength\.vision/);
  assert.match(main, /character-kit/);
  assert.ok(html.includes('id="character-options"'));
});

test('desktop boots to a career hub with explicit match, training, roster, and settings entry points', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  for (const id of ['main-menu', 'main-start', 'main-training', 'main-roster', 'main-settings', 'main-career-rank']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(main, /training:false,trainingChallenge:createTrainingChallenge\(\),paused:true,finished:false/);
  assert.ok(main.includes("$('#main-start').onclick=()=>{$('#main-menu').classList.add('hidden')"));
  assert.ok(main.includes("$('#main-roster').onclick=()=>openCharacterPicker(true)"));
  assert.ok(main.includes("$('#main-settings').onclick=()=>openSettings(true)"));
  assert.ok(main.includes("$('#main-menu').classList.remove('hidden');state.paused=true;animate()"));
});


test('main menu exposes validated career backup export and import', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const backup = await readFile(new URL('src/careerBackup.js', root), 'utf8');
  for (const id of ['career-backup-export', 'career-backup-import', 'career-backup-file', 'career-backup-status']) assert.match(html, new RegExp(`id=\"${id}\"`));
  assert.match(html, /accept=\"application\/json,\.json\"/);
  assert.match(main, /serializeCareerBackup\(career,selectedCharacter\.id\)/);
  assert.match(main, /parseCareerBackup\(await file\.text\(\)\)/);
  assert.match(main, /window\.confirm\('Replace the career currently saved on this PC/);
  assert.match(main, /localStorage\.setItem\(careerStorageKey,JSON\.stringify\(restored\.career\)\)/);
  assert.match(backup, /CAREER_BACKUP_VERSION = 1/);
});


test('match flow provides a countdown HUD for throw-ins, corners, and goal kicks', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const rules = await readFile(new URL('src/setPieces.js', root), 'utf8');
  for (const id of ['setpiece-banner', 'setpiece-title', 'setpiece-countdown']) assert.match(html, new RegExp(`id=\"${id}\"`));
  assert.match(main, /getBoundaryRestart\(\{x:ball\.position\.x/);
  assert.match(main, /state\.phase='setPiece'/);
  assert.match(main, /state\.phase==='setPiece'/);
  assert.match(main, /ball\.lastTouch=nearest/);
  for (const type of ['throw-in', 'corner', 'goal-kick']) assert.ok(rules.includes(type));
});


test('desktop supports standard gamepad polling and shows connection status', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const gamepad = await readFile(new URL('src/gamepad.js', root), 'utf8');
  assert.match(html, /id=\"gamepad-status\"/);
  assert.match(main, /navigator\.getGamepads/);
  assert.match(main, /updateGamepad\(dt\)/);
  assert.match(main, /state\.gamepadMove\.x/);
  assert.match(gamepad, /GAMEPAD_DEADZONE = 0\.18/);
  assert.match(gamepad, /abilityR: 12/);
});

test('Windows CI builds and uploads the installer and portable archive', async () => {
  const workflow = await readFile(new URL('.github/workflows/windows-desktop.yml', root), 'utf8');
  assert.match(workflow, /runs-on: windows-latest/);
  assert.match(workflow, /npm run package:windows/);
  assert.match(workflow, /actions\/upload-artifact@v7/);
  assert.match(workflow, /actions\/download-artifact@v8/);
  assert.match(workflow, /release\/\*\.exe/);
  assert.match(workflow, /release\/\*\.zip/);
  assert.match(workflow, /if: startsWith\(github\.ref, 'refs\/tags\/'\)/);
  assert.match(workflow, /gh release create/);
  assert.match(workflow, /contents: write/);
  assert.doesNotMatch(workflow, /--prerelease/);
});

test('tagged releases have one publisher so workflows cannot race to create the same release', async () => {
  const workflowFiles = (await readdir(new URL('.github/workflows/', root))).filter((file) => file.endsWith('.yml') || file.endsWith('.yaml'));
  const publishers = [];
  for (const file of workflowFiles) {
    const contents = await readFile(new URL(`.github/workflows/${file}`, root), 'utf8');
    if (contents.includes('gh release create')) publishers.push(file);
  }
  assert.deepEqual(publishers, ['windows-desktop.yml']);
});

test('career roster displays locked profiles and refreshes unlocks after earning a level', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(html, /id="character-intro"/);
  assert.match(main, /characterCatalogEntries\.map\(entry=>\{const unlocked=availableCharacters\.some/);
  assert.match(main, /UNLOCK AT LEVEL \$\{requiredLevel\}/);
  assert.match(main, /availableCharacters=getUnlockedCharacters\(characterCatalogEntries,getCareerProgress\(career\)\.level\)/);
});

test('full-time results grant persistent career XP and display local rank progress', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(html, /id="career-rank"/);
  assert.match(main, /matchXpEarned=getMatchXpReward\(state\.score\[0\],state\.score\[1\]\)/);
  assert.match(main, /career=recordCareerMatch\(career,state\.score\[0\],state\.score\[1\]\)/);
  assert.match(main, /EGOIST LEVEL \$\{careerProgress\.level\}/);
  assert.match(main, /careerProgress\.progress\*100/);
});

test('match keepers claim controllable saves and distribute the ball to teammates', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(main, /shouldKeeperCatch\(\{speed:ball\.velocity\.length\(\),height:ball\.position\.y,contested\}\)/);
  assert.match(main, /function distributeKeeperBall\(keeper\)/);
  assert.match(main, /chooseKeeperDistributionTarget\(\{keeper,teammates,opponents,attackDirection\}\)/);
  assert.match(main, /keeperHoldTimer=1\.05/);
});

test('live match roster includes outfield tackles and both goalkeepers’ save totals', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.equal(html.split('<span>SV</span>').length - 1, 2);
  assert.equal(html.split('<span>TK</span>').length - 1, 2);
  assert.match(main, /p\.matchStats\.tackles/);
  assert.match(main, /keeperRow\(homeKeeper,'TEAM Z'\)/);
  assert.match(main, /keeperRow\(goalKeeper,'LOCAL AI'\)/);
  assert.match(main, /keeper\.matchStats\.saves/);
});

test('in-game control hints are generated from the current remappable bindings', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(html, /id="control-hints"/);
  assert.match(main, /function renderControlHints\(\)/);
  assert.match(main, /key\.textContent=formatBinding\(gameSettings\.bindings\[action\]\)/);
  assert.match(main, /renderBindings\(\);renderControlHints\(\)/);
  assert.match(main, /\[\['camera'\],'CAMERA'\]/);
  assert.ok(main.includes('textContent=formatBinding(gameSettings.bindings[`ability${key}`])'));
  assert.match(html, /id="pause-hint"/);
  assert.match(main, /\$\('#pause-hint'\)\.textContent=`\$\{formatBinding\(gameSettings\.bindings\.pause\)\} TO PAUSE`/);
  assert.doesNotMatch(html, /<kbd>W<\/kbd><kbd>A<\/kbd><kbd>S<\/kbd><kbd>D<\/kbd>|V CAMERA/);
});

test('all currently mapped keys suppress browser defaults during gameplay', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(main, /Object\.values\(gameSettings\.bindings\)\.includes\(e\.code\)/);
  assert.match(main, /if\(!state\.settingsOpen&&.*\)e\.preventDefault\(\);/);
});

test('resetting controls refreshes all HUD shortcuts to their defaults immediately', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(main, /#reset-bindings'\)\.onclick=\(\)=>\{gameSettings\.bindings=\{\.\.\.DEFAULT_BINDINGS\};remappingAction=null;saveGameSettings\(\);renderBindings\(\);renderControlHints\(\);/);
});

test('player switching is exposed in the desktop HUD and wired to the remappable control', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(main, /\[\['switchPlayer'\],'SWITCH'\]/);
  assert.match(main, /gameSettings\.bindings\.switchPlayer/);
  assert.match(main, /switchControlledPlayer\(\)/);
});

test('losing window focus or hiding the app pauses play and clears held/charged input', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(main, /function handleFocusLoss\(\)\{keys\.clear\(\);cancelChargedActions\(\);showMatchTable\(false\);if\(!state\.paused&&!state\.finished\)setOverlay\(true,'PAUSED','WINDOW LOST FOCUS · MATCH PAUSED'\);\}/);
  assert.match(main, /window\.addEventListener\('blur',handleFocusLoss\)/);
  assert.match(main, /document\.addEventListener\('visibilitychange',\(\)=>\{if\(document\.hidden\)handleFocusLoss\(\);\}\)/);
});

test('Escape respects the remapped pause control during play and still backs out of menus', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  assert.match(main, /if\(e\.code==='Escape'\).*?if\(state\.settingsOpen\)\{closeSettings\(\);return;\}.*?if\(state\.paused\)\{setOverlay\(false\);return;\}if\(e\.code!==gameSettings\.bindings\.pause\)return;/);
});

test('the game has no touch-control or phone-install interface', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const css = await readFile(new URL('src/style.css', root), 'utf8');
  assert.doesNotMatch(html, /touch-controls|touch-stick|install-button|rel="manifest"/);
  assert.doesNotMatch(main, /pointer: coarse|touchStick|beforeinstallprompt|serviceWorker/);
  assert.doesNotMatch(css, /pointer:coarse|touch-stick|touch-actions/);
});

test('free training offers ten-attempt shooting and passing challenges with separate local bests', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const challenge = await readFile(new URL('src/trainingChallenge.js', root), 'utf8');
  assert.match(html, /id="training-challenge-toggle"/);
  assert.match(html, /id="passing-challenge-toggle"/);
  assert.match(html, /id="training-challenge-hud"/);
  assert.match(main, /startShootingChallenge\(\)/);
  assert.match(main, /startPassingChallenge\(\)/);
  assert.match(main, /blue-lock\.\$\{type\}-challenge-best\.v1/);
  assert.match(main, /settleTrainingChallengeAttempt\(state\.trainingChallenge\.type==='shooting'&&ball\.lastTouch===player/);
  assert.match(main, /startChallenge\(state\.trainingChallenge\.active&&state\.trainingChallenge\.type==='shooting'\?'passing':'shooting'\)/);
  assert.match(challenge, /TRAINING_CHALLENGE_LIMIT = 10/);
  assert.match(challenge, /isTrainingPassComplete/);
});

test('reduced motion is available in settings and skips goal replay presentation', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const settings = await readFile(new URL('src/settings.js', root), 'utf8');
  assert.match(html, /id="reduced-motion-setting"/);
  assert.match(main, /gameSettings\.reducedMotion/);
  assert.match(main, /reduced-motion-setting'\)\.addEventListener\('change'/);
  assert.match(settings, /reducedMotion: source\.reducedMotion === true/);
  assert.match(main, /if\(gameSettings\.reducedMotion\)\{state\.phase='celebration';state\.phaseTimer=0;finishGoalSequence\(\)/);
  assert.match(main, /gameSettings\.reducedMotion&&\(state\.phase==='celebration'\|\|state\.phase==='replay'\)/);
});

test('match length setting configures the next match without changing the six-minute default', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const settings = await readFile(new URL('src/settings.js', root), 'utf8');
  assert.match(html, /id="match-duration-setting"/);
  assert.match(html, /value="3"/);
  assert.match(html, /value="6"/);
  assert.match(html, /value="10"/);
  assert.match(main, /configuredMatchDurationSeconds=\(\)=>gameSettings\.matchDurationMinutes\*60/);
  assert.match(main, /state\.time=configuredMatchDurationSeconds\(\)/);
  assert.match(main, /match-duration-setting'\)\.addEventListener\('change'/);
  assert.match(settings, /matchDurationMinutes: 6/);
});
