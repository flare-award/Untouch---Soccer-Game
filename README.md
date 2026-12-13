# BLUE LOCK: EGOIST PROJECT

An unofficial Blue Lock-inspired football game for **Windows 10 and Windows 11 (64-bit PCs)**. The playable Three.js match runs inside a native desktop window packaged with Electron. This project targets desktop PCs; it is **not a phone game**.

The current game is a complete local-play vertical slice: 3v3 matches against CPU opponents, three starter player profiles plus eight original career-level unlock profiles with role-specific ability kits whose effect intensity now changes burst speed, curve spin, first-touch ball security, and vision-assisted pickup radius, charged shots and passing, stamina, abilities, free training with an optional difficulty-selectable practice keeper and ten-attempt shooting and passing challenges with separate local personal bests, match goalkeepers at both ends, three tactical bot difficulties that also tune match-goalkeeper reactions, low-shot goalkeeper claims with team distributions, a match kickoff and goal replay flow, team match-result stats including goalkeeper saves plus a persistent offline career record with match results, goals, and XP-based Egoist levels, remappable keyboard/mouse controls/settings, and support for standard Xbox-layout gamepads. The XP rank belongs to the local career save, not an individual footballer. Online play, accounts, cloud saves, character-specific leveling, and additional roster expansions are not implemented yet.

## Install and play on Windows

A Windows installer (`.exe`) is produced by the Windows packaging workflow. Download **BLUE-LOCK-EGOIST-0.1.0-x64.exe** from its GitHub Actions run artifact or from the project release when one is published. Run the installer and follow its prompts; it creates Start Menu and Desktop shortcuts. The matching `.zip` build is portable and can be extracted and run without installing.

> The development machine for this checkout runs Linux. Windows installers are built on a hosted Windows runner rather than being falsely labelled as locally tested Windows executables. The project also provides a portable Windows archive build for verification.

## Build from source

Requirements: Node.js 22 and npm.

```powershell
npm ci
npm test
npm run package:windows
```

The installer and portable archive are written to `release/`. To develop the game UI in a browser, use `npm run dev`; to launch the Electron desktop shell on a machine with a graphical desktop, run `npm run desktop`.

## Controls

- **W A S D** move; **E** cycle control between your three outfield players; **Shift** sprint (uses stamina)
- **Mouse** aim; click the game window to capture the pointer; **Esc** pauses/releases it
- **Standard Xbox-layout controller:** left stick move, right stick aim, **RT** charge/shoot, **LT** pass or quick-dribble, **A** jump, **B** dash, **X** pop ball, **Y** switch player, **LB** slide, **RB** Burst Step, D-pad **Up/Left/Right** abilities **R/G/F**, **Down** starts/restarts and switches between shooting and passing challenges in training, left-stick click sprint, **Start** pause, **View** hold for roster; D-pad/face buttons navigate menus.
- **Hold/release left mouse** charge and strike; **right mouse** quick-dribbles on tap or passes when held (the pass assist leads an open teammate moving into space)
- **Space** jump; **Q** forward dash; **Ctrl** slide/tackle; **C** or mouse wheel pops the ball up
- **R** Field Vision; **T** Burst Step; **F** Curve Drive; **G** First Touch
- **V** switch camera; **hold Tab** to open the match roster and player-stat board
- The HUD buttons control training, its optional goalkeeper, the ten-attempt shooting and passing challenges, bot difficulty, and ball reset. Shooting succeeds when a player's shot reaches the target goal frame; passing succeeds when the user pass is received by a teammate. Each challenge records its own personal best on this PC and neither awards career XP. Restarting a challenge starts a fresh ten-attempt series.

A short team-lineup countdown precedes kickoffs. Sideline balls restart as throw-ins; goal-line misses award mirrored corners or goal kicks with a short restart countdown. Matches default to six minutes; choose 3, 6, or 10 minutes in settings for the next match. Tied scores enter golden-goal overtime. Goals trigger a replay, and the result screen records your team match stats, including keeper saves. Pause with **Esc** to change mouse sensitivity, invert vertical look, camera FOV, enable reduced motion (skips goal celebrations and replay camera movement), or remap keyboard/mouse bindings. Preferences remain local to the Windows user account. The main menu can export a JSON career backup (results, XP, and selected player) or import one after confirmation; settings remain local and are not part of the career backup.

## Repository layout

- `electron/main.cjs`, `electron/preload.cjs` — locked-down native window shell
- `src/main.js` — Three.js scene, input, player/AI/ball simulation, HUD wiring
- `src/rules.js` — deterministic match and shot rules shared by simulation and tests
- `src/possession.js` — consistent ball-owner transfer/release bookkeeping across player, AI, and tackle actions
- `src/matchStats.js` — deterministic squad result aggregation, including goalkeeper saves
- `src/replayBuffer.js` — bounded 15-second snapshot history and interpolation helpers
- `src/keeperRules.js` — mirrored goal-line interception, dive-side reach, and save-window rules for both match keepers and the practice keeper
- `src/botBrain.js` — tactical shot/pass/carry choice, keeper-aware shot lanes, forward-pass targets, and single-chaser defensive assignment with bot slide tackles
- `src/settings.js` — validated control-binding map and local settings schema
- `src/gamepad.js` — standard gamepad layout, analog dead-zone filtering, and transition-safe button input
- `src/trainingChallenge.js` — ten-attempt shooting/passing challenge state, attempt resolution, timeout, and best-score validation
- `src/teamControl.js` — deterministic switching among the user's three active outfield players
- `assets/data/` — starter roster and bot difficulty tuning
- `tests/` — Node test suite
- `docs/` — architecture, status, networking and Windows build notes
- `.github/workflows/windows-desktop.yml` — Windows installer/portable build pipeline

## Project note

This is an unofficial fan project and is not affiliated with or endorsed by the creators or rights holders of Blue Lock. All prototype geometry, mechanics, interface, and code are original; character names are used for fan-project identification. Replace procedural models and add licensed/owned assets only when rights permit.
