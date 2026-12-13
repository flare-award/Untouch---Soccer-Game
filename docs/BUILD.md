# Windows 10/11 build and run

## Target

The supported release target is a **Windows 10/11 x64 desktop application**. Electron provides the native window; Vite bundles the Three.js game as local files. At runtime the game needs no browser, internet connection, web account, server, or installed Node.js.

## Development

Requirements: Node.js 22 and npm.

```powershell
npm ci
npm test
npm run dev
```

`npm run dev` starts Vite for rapid UI iteration and the Arena live preview. It is a developer preview, not the intended phone/browser release. Run `npm run desktop` to build the relative-asset bundle and launch the native shell on a development machine with a graphical desktop.

## Create the Windows installer

Run on Windows 10/11 x64:

```powershell
npm ci
npm test
npm run package:windows
```

This writes a per-user NSIS installer (`.exe`) plus a portable `.zip` into `release/`. The installer lets users choose its folder and creates Start Menu/Desktop shortcuts. User preferences are kept outside the install folder so reinstalling or updating does not remove them. Build it on Windows or use the hosted Windows workflow; the current Linux sandbox cannot produce or run the native Windows installer.

The `windows-desktop.yml` GitHub Actions workflow builds and uploads both artifacts on branch builds. Pushing a version tag (`v*.*.*`) also attaches the installer and portable archive to a standard GitHub Release (not marked as a prerelease); the release notes clearly label the game itself as Early Access and list its limitations. This is the sole release publisher so multiple tag workflows cannot race to create the same GitHub release. The project does not yet sign binaries or provide an auto-updater; Windows SmartScreen may show the normal warning for an unsigned indie build.
