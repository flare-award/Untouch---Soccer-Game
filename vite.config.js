import { defineConfig } from 'vite';

function offlineAppWorker() {
  const makeWorker = (precache) => `const CACHE = 'egoist-project-shell-v1';
const PRECACHE = ${JSON.stringify(precache)};
self.addEventListener('install', (event) => { event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (event) => { event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('egoist-project-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (event) => { const request = event.request; const url = new URL(request.url); if (request.method !== 'GET' || url.origin !== self.location.origin) return; if (request.mode === 'navigate') { event.respondWith(fetch(request).then((response) => { if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put('/', copy)); } return response; }).catch(() => caches.match(request).then((response) => response || caches.match('/')))); return; } event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => { if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(request, copy)); } return response; }))); });`;
  const baseAssets = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png'];
  return {
    name: 'blue-lock-offline-app-worker',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (new URL(request.url || '/', 'http://localhost').pathname !== '/service-worker.js') return next();
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        response.setHeader('Service-Worker-Allowed', '/');
        response.end(makeWorker(baseAssets));
      });
    },
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter((file) => !file.endsWith('.map')).map((file) => `/${file}`);
      this.emitFile({ type: 'asset', fileName: 'service-worker.js', source: makeWorker([...new Set([...baseAssets, ...assets])]) });
    },
  };
}

export default defineConfig({
  plugins: [offlineAppWorker()],
  server: {
    host: '0.0.0.0',
    // The Arena live-preview proxy uses a generated host for this sandbox.
    allowedHosts: true,
  },
  preview: { host: '0.0.0.0', allowedHosts: true },
  build: { chunkSizeWarningLimit: 600 },
});
