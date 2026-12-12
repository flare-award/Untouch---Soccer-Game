# Architecture

## Runtime

The released target is a Windows 10/11 x64 desktop game. Electron creates the native window and loads the Vite-built Three.js game from local `file://` assets. A hardened preload exposes only a minimal desktop marker; renderer Node access is disabled, context isolation and sandboxing are enabled, and external navigation is denied. The simulation remains client-local: player input, bots, ball movement and goals execute inside one desktop process.

- **Native shell:** `electron/main.cjs` owns the app lifecycle, single-instance behavior and locked-down `BrowserWindow`; `electron/preload.cjs` is the isolated bridge.
- **Presentation:** `index.html`, `src/style.css`, Three.js scene/HUD in `src/main.js`.
- **Simulation:** user input, movement, bot steering, possession, collisions and ball integration in `src/main.js`.
- **Rules/possession:** `src/rules.js` isolates kickoff countdown, match duration, outcome, score margin and shot/pass bounds; `src/possession.js` keeps owner flags consistent on transfers and releases. Both are covered by deterministic tests.
- **Replay:** `src/replayBuffer.js` stores a bounded 10 Hz local snapshot window and interpolates replay frames.
- **Goalkeepers:** `src/keeperRules.js` provides mirrored shot-interception and save-window rules for the match keeper at each goal and the optional training keeper. Goalkeeper movement and save reactions are simulated locally in `src/main.js`.
- **Outfield AI:** `src/botBrain.js` selects among carry/pass/shoot with a pressure-aware preference for a forward pass over a marginal shot, chooses progressive pass targets, assigns a single closest AI presser with a difficulty-scaled slide tackle, and aims shots away from the opposing keeper; `assets/data/balance/bots.json` configures outfield tactics without raising movement-speed caps; the same Easy/Normal/Hard setting maps to match keeper reaction levels, while training keeper difficulty remains independently selectable.
- **Input/settings:** `src/settings.js` owns validated unique bindings and key labels; `src/teamControl.js` cycles the user's control between eligible outfield teammates. Settings and character selection persist in the Electron user's local Chromium profile.
- **Packaging:** `electron-builder` creates per-user NSIS setup and portable ZIP targets; `.github/workflows/windows-desktop.yml` runs them on a hosted Windows x64 machine.

The installer and app use only bundled files at runtime. No network, browser, server, account or phone-specific input path is required to play the local match.

## Multiplayer boundary

The local client is authoritative and therefore is not an anti-cheat or online architecture. If remote play is added, extract `PlayerMotor`, `BallSimulation`, `MatchRules`, `BotBrain` and `MatchRecorder` first. A later host-authoritative transport should submit bounded player intents and let the host simulate ball and score; VPN provides reachability only, not matchmaking or authority.

## Toolchain

Godot/.NET are not required. The current Windows target uses Electron plus the available Node.js/Vite/Three.js toolchain, and is not a Godot project.
