# Build and run

## Prerequisites

- Node.js 20 or newer
- npm 10 (or a compatible npm release)

Godot 4 .NET and `dotnet` were not detected when this milestone was started.

## Development

```sh
npm install
npm run dev
```

Vite binds to `0.0.0.0` so its development preview can be reached by the Arena browser.

## Tests and production bundle

```sh
npm test
npm run build
npm run preview
```

`dist/` is a static, installable PWA browser build, not a Windows EXE. It includes the web manifest, original PNG app icons, and a generated service worker that precaches the complete production shell for offline launches. Serve the output from HTTPS (or localhost during development); use the in-game pause menu's Install Game command or the browser's install/add-to-home-screen action. Touch controls are included for mobile. The tag workflow archives this browser build only. A future native launcher should download versioned manifests, verify SHA-256 before installation, stage updates separately from user data, and retain rollback; none of those operations exist in this milestone.
