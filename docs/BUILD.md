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

`dist/` is a static browser build. It is **not** a Windows EXE. The tag workflow archives this browser build only. A future native launcher should download versioned manifests, verify SHA-256 before installation, stage updates separately from user data, and retain rollback; none of those operations exist in this milestone.
