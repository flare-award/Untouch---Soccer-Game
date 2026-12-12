import { defineConfig } from 'vite';

export default defineConfig({
  // Relative build URLs allow the Windows desktop shell to load assets from file://.
  base: './',
  server: {
    host: '0.0.0.0',
    // The Arena preview proxy uses a generated host for this sandbox.
    allowedHosts: true,
  },
  preview: { host: '0.0.0.0', allowedHosts: true },
  build: { chunkSizeWarningLimit: 600 },
});
