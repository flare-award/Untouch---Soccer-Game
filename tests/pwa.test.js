import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

test('the install manifest declares a standalone landscape game with required raster icons', async () => {
  const manifest = JSON.parse(await readFile(new URL('public/manifest.webmanifest', root), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'landscape');
  assert.equal(manifest.start_url, '/');
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((entry) => entry.sizes === `${size}x${size}` && entry.type === 'image/png');
    assert.ok(icon, `missing ${size}px PNG icon`);
    const bytes = await readFile(new URL(`public${icon.src}`, root));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
});

test('the game registers a service worker and the build precaches its local app shell', async () => {
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const config = await readFile(new URL('vite.config.js', root), 'utf8');
  assert.match(main, /navigator\.serviceWorker\.register\('\/service-worker\.js'\)/);
  assert.match(main, /beforeinstallprompt/);
  assert.match(config, /cache\.addAll\(PRECACHE\)/);
  assert.match(config, /Object\.keys\(bundle\)/);
  assert.match(config, /'\/manifest\.webmanifest'/);
});

test('mobile build exposes a virtual joystick and touch actions', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const main = await readFile(new URL('src/main.js', root), 'utf8');
  const css = await readFile(new URL('src/style.css', root), 'utf8');
  assert.match(html, /id="touch-stick"/);
  assert.match(html, /data-touch-action="shoot"/);
  assert.match(html, /data-touch-action="pass"/);
  assert.match(main, /updateTouchStick/);
  assert.match(css, /pointer:coarse/);
});
