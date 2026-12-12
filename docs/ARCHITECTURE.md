# Architecture

## Current runtime

The prototype is an installable static PWA. Vite handles development/build and generates the production precache service worker; the web manifest and custom raster icons define the install shell. Three.js owns the scene graph/rendering; the simulation currently advances from one `requestAnimationFrame` loop. Touch devices use a virtual joystick and action overlay. The browser is the local authority: player input, bot behavior, ball movement and goals are calculated in the same client. This is suitable for a local vertical slice only; it is not an anti-cheat or multiplayer architecture.

- **Presentation:** `index.html`, `src/style.css`, Three.js scene/HUD in `src/main.js`.
- **Simulation:** user input, movement, bot steering, collision/possession and ball integration in `src/main.js`.
- **Rules:** `src/rules.js` isolates the kickoff countdown, six-minute duration, final home/away/draw outcome, score margin and shot/pass power bounds for unit tests.
- **Replay:** `src/replayBuffer.js` holds a bounded 10 Hz rolling snapshot window and returns interpolated frame pairs; the local replay applies transforms to the procedural actors and ball.
- **Training keeper:** `src/keeperRules.js` predicts goal-line interception and validates the save window; difficulty tuning controls bounded reaction intervals, movement speed, and reach.
- **Outfield AI:** `src/botBrain.js` selects among carry/pass/shoot from pressure, open support and goal distance; `assets/data/balance/bots.json` configures decision timing and thresholds without raising bot movement-speed caps.
- **Input/settings:** `src/settings.js` owns the unique action-binding schema, validation, and key labels. Mouse/key handlers resolve inputs through the saved map. Sensitivity, vertical inversion, FOV and bindings are browser-local preferences only.
- **Characters:** `assets/data/characters.json` is imported by the character picker. Three starter profiles drive jersey/hair palette, nine visible attributes, and movement/control/shot/stamina values. The selected ID is stored locally in browser storage; this is a client preference, not a cloud account or trusted progression record. Character ability data is incomplete for two profiles, and their current four action controls remain the shared prototype kit.

## Intended extraction as the project grows

Separate stable interfaces before adding remote play: `PlayerMotor`, `BallSimulation`, `AbilityRunner`, `MatchRules`, `BotBrain`, `MatchRecorder`, `InputBindings`, and presentation adapters. Keep match rules independent from network transport. A later host-authoritative transport should submit bounded player intents (move/aim/kick/ability), simulate the ball and score on host, then publish timestamped snapshots for client interpolation. Radmin VPN should only provide IP reachability; it does not create an authoritative service or matchmaking.

## Toolchain decision

Godot 4 .NET and the .NET SDK were not present in the inspected workspace. Instead of introducing an untestable native project, the first playable milestone uses the available Node.js runtime and a dependency-managed Three.js web client. This decision is reversible, but the current source is not a Godot project and does not yield a Windows EXE.
