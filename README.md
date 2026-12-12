# BLUE LOCK: EGOIST PROJECT

An unofficial, original-mechanics Blue Lock-inspired football game. This repository now contains a **playable browser-based 3D vertical slice**: a small-sided local match against simple AI, an interactive ball, sprint/stamina, charged shots, passing/dribbling, jump/dash/slide, four active abilities, a training toggle, and a match HUD.

> **Honest status:** this is the first playable foundation, not the complete online game in the design brief. There is no Windows EXE, standalone launcher/updater, online matchmaking, account backend, persistence/progression, character selection, goal replay, keeper role, or production animation/audio yet. The limitations and next milestones are documented in [`docs/STATUS.md`](docs/STATUS.md). No buttons are presented as working when they are not.

## Run it

Requirements: Node.js 20+ and npm. The original environment did not include Godot or .NET, so this first milestone uses Vite + Three.js rather than shipping an unbuildable engine project. Fonts are bundled from npm; runtime does not require a third-party CDN.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. For a production static build:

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
- **V** switch between first- and third-person camera; **Tab** show a quick match readout
- In the lower-right HUD, **Training** disables the match clock and goal scoring; **Reset Ball** returns the ball to midfield.

Click the field to capture mouse aim. Controls and balance are prototype defaults; rebinding is not implemented yet.

## Repository layout

- `src/main.js` — Three.js scene, input, player/AI/ball simulation, HUD wiring
- `src/rules.js` — small deterministic rules module shared by simulation and tests
- `assets/data/characters.json` — starter data-driven roster; prototype ratings/abilities are not canon assertions
- `tests/` — Node test suite for deterministic match/shot rules
- `docs/` — architecture, status, networking and build notes
- `.github/workflows/` — CI and web-client release archive workflow

## Build and publishing

GitHub Actions runs tests and a production web build on pushes and pull requests. A `v*` tag publishes the built **web client archive**. That release is not a Windows installer or launcher. Windows packaging/launcher publication is a later milestone and is intentionally not claimed here.

## Project note

This is an unofficial fan project and is not affiliated with or endorsed by the creators or rights holders of Blue Lock. All prototype geometry, mechanics, interface, and code are original; character names are used for fan-project identification. Replace the procedural character models and add licensed/owned assets only when rights permit.
