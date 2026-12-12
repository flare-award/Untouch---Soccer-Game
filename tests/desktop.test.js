import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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
  assert.equal(icon.readUInt16LE(4), 1);
  assert.deepEqual([...icon.subarray(22, 30)], [137, 80, 78, 71, 13, 10, 26, 10]);
});

test('Windows CI builds and uploads the installer and portable archive', async () => {
  const workflow = await readFile(new URL('.github/workflows/windows-desktop.yml', root), 'utf8');
  assert.match(workflow, /runs-on: windows-latest/);
  assert.match(workflow, /npm run package:windows/);
  assert.match(workflow, /release\/\*\.exe/);
  assert.match(workflow, /release\/\*\.zip/);
});

test('the game has no touch-control or phone-install interface', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const css = await readFile(new URL('src/style.css', root), 'utf8');
  assert.doesNotMatch(html, /touch-controls|touch-stick|install-button|rel="manifest"/);
  assert.doesNotMatch(main, /pointer: coarse|touchStick|beforeinstallprompt|serviceWorker/);
  assert.doesNotMatch(css, /pointer:coarse|touch-stick|touch-actions/);
});
