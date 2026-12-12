# BLUE LOCK: EGOIST PROJECT

An unofficial, original-mechanics Blue Lock-inspired football game. This repository contains a **playable, installable browser game (PWA)** with a Three.js 3D local football match and mobile touch controls: a small-sided local match against simple AI, an interactive ball, sprint/stamina, charged shots, passing/dribbling, jump/dash/slide, four active abilities, a data-driven starter-character picker whose attributes affect play, local character-choice persistence, training toggle, optional training keeper, three outfield-bot decision profiles, a pause-menu settings panel with working key rebinding and camera preferences, and a goal sequence with celebration, recorded local replay, and kickoff reset.

> **Honest status:** this is the first playable foundation, not the complete online game in the design brief. There is no Windows EXE, standalone launcher/updater, online matchmaking, account backend, account progression, full roster/version selection, formal match keeper role, or production animation/audio yet. The limitations and next milestones are documented in [`docs/STATUS.md`](docs/STATUS.md). No buttons are presented as working when they are not.

## Run it

Requirements: Node.js 20+ and npm. The original environment did not include Godot or .NET, so this first milestone uses Vite + Three.js rather than shipping an unbuildable engine project. Fonts are bundled from npm; runtime does not require a third-party CDN.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. To install the game, open its HTTPS address in a supported browser and choose **Install Game** in the pause menu (or use the browser's install/add-to-home-screen command); on iOS Safari, use **Share → Add to Home Screen**. The installable app caches its production build for offline play after its first successful load. Mobile builds include a virtual joystick, touch aiming, and on-screen action buttons. A native Windows `.exe` is not included; this is an installable PWA, not an OS-specific installer. For a production static build:

```sh
npm run test
npm run build
npm run preview
```

## Controls

- **W A S D** move; **Shift** sprint (consumes stamina)
- **Mouse** aim; click the game to capture the pointer; **Esc** releases it/pauses
- **Hold/release left mouse** charge and strike (stronger when aimed toward goal)
- **Right mouse** quick tap dribbles; hold and release passes
- **Space** jump; **Q** forward dash; **Ctrl** slide/tackle
- **C** or mouse wheel pop the ball up
- **R** Field Vision; **T** Burst Step; **F** Curve Drive; **G** First Touch
- **V** switch between first- and third-person camera; **hold Tab** opens the live roster and G/S/P/T stat board
- In the lower-right HUD, **Training** disables the match clock and goal scoring; **Keeper** cycles OFF/EASY/NORMAL/HARD and enables a training keeper; **Bot AI** cycles EASY/NORMAL/HARD tactical decisions at shared movement speeds; **Reset Ball** returns the ball to midfield.

Click the player card on the left to open character selection; your choice is saved locally and affects in-match attributes. Click the field to capture mouse aim. A short team-lineup card precedes the opening kickoff and each post-goal restart. A standard match lasts six minutes; a tie at zero enters golden-goal overtime, and the final screen reports your match stats before a clean rematch. Goals trigger an eight-second interlude, replay the recorded player/ball transforms (up to the latest 15 seconds), then use a three-second kickoff countdown. Pause with **Esc**, then choose **Settings** to remap keyboard/mouse actions, reset controls, adjust mouse sensitivity, invert vertical look, or change camera FOV. These preferences are stored locally in this browser.

## Repository layout

- `src/main.js` — Three.js scene, input, player/AI/ball simulation, HUD wiring
- `src/rules.js` — deterministic match and shot rules shared by simulation and tests
- `src/replayBuffer.js` — bounded 15-second snapshot history and interpolation helpers
- `src/keeperRules.js` — training keeper shot-intercept prediction and save-window rules
- `src/botBrain.js` — tactical shot/pass/carry choice and team-progress helpers
- `src/settings.js` — validated keybinding map and local settings schema
- `assets/data/balance/bots.json` — local AI decision difficulty tuning
- `assets/data/characters.json` — starter data-driven roster; prototype ratings/abilities are not canon assertions
- `tests/` — Node test suite for deterministic match/shot rules
- `docs/` — architecture, status, networking and build notes
- `.github/workflows/` — CI and web-client release archive workflow

## Build and publishing

GitHub Actions runs tests and a production web build on pushes and pull requests. A `v*` tag publishes the built **web client archive**. That release is not a Windows installer or launcher. Windows packaging/launcher publication is a later milestone and is intentionally not claimed here.

## Project note

This is an unofficial fan project and is not affiliated with or endorsed by the creators or rights holders of Blue Lock. All prototype geometry, mechanics, interface, and code are original; character names are used for fan-project identification. Replace the procedural character models and add licensed/owned assets only when rights permit.
