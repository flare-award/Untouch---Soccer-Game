# Milestone status — 2026-12-12

## Delivered

- Three-dimensional small-sided pitch, line markings, goals, stadium silhouette, lighting, ball, and procedural player stand-ins.
- Installable PWA shell with custom icons/manifest, production offline precache, browser installation flow, and mobile joystick/aim/action touch controls.
- Single-player 3v3 practice match with support positioning, nearest-player ball chase, defensive pressure, forward support reads, and AI carry/pass/shoot decisions.
- Ball possession/loose-ball movement, charged shot with power ceiling and curve spin, pass, quick dribble, jump, dash, slide tackle, pop-up, stamina drain/recovery, and four distinct ability effects.
- Third-/first-person camera toggle, mouse-look, six-minute match clock, score, four-goal early win, and golden-goal overtime on a tie.
- Match startup and every non-final goal now show a short team-lineup presentation with a three-second kickoff countdown; the clock and player control wait until kickoff.
- Goal state flow: eight-second goal interlude, a bounded rolling history of player/ball transforms with interpolated playback (up to 15 seconds), frozen match clock, then a kickoff reset/countdown. Match endings now show a win/loss/draw result card, final score, end condition, and the user's goal/shot/pass/tackle/touch summary; rematch resets score, clock, stamina, abilities, replay and match statistics.
- Training mode suppresses goals and the match clock; optional Easy/Normal/Hard keeper tracks the ball, predicts shots at goal and deflects saveable attempts. Outfield AI can cycle Easy/Normal/Hard profiles affecting decision intervals, pass/shot choices, and pressure thresholds, while retaining the same movement-speed caps.
- Pause/restart, minimap, ability cooldown HUD, and a live TAB roster/stat board (goals, shots, passes, touches; ping is correctly marked not applicable for local play).
- Pause-menu settings for validated/remappable keyboard and shoot/pass mouse bindings, reset-to-default controls, mouse sensitivity, vertical inversion, and live camera FOV; values are stored locally.
- Three selectable data-driven starter versions with local selection persistence, distinct procedural palette, visible nine-stat cards, and stat-driven movement/acceleration/stamina/shooting/passing/dribbling/control/slide/jump balance.
- Deterministic tests for match/shot rules, replay buffers, keeper prediction and starter roster validity.

## Verified in this checkout

- `npm test` — 26 deterministic tests pass (match/shot rules, replay buffer limits/interpolation, keeper bounds, roster validity, bot decisions, settings validation, and PWA assets/configuration).
- `node --check src/main.js` — syntax check passes.
- `npm run build` — production PWA bundle succeeds and emits a service worker that precaches the index, hashed JS/CSS/font assets, manifest, and icons.
- Preview smoke test — `/`, manifest, app icon, and service worker each return HTTP 200.
- The Arena preview host returned HTTP 200 in the previous milestone. Visual/manual play testing remains limited in this headless coding environment, so do not treat build and unit tests as full gameplay QA.

## Not delivered yet

- Pre-match team presentation/countdown; authored celebration animations; final MVP, rewards, and XP/ELO calculations.
- Formal keeper/player roles and match keeper AI (the current keeper is training-only); more robust tactical passing, marking, interceptions, difficulty-specific bot testing and multiplayer AI synchronization.
- Roster expansion beyond the three starters (including distinct version progressions), per-character authored ability kits, unlock/progression conditions, 3D preview stage, and alternate kits.
- Advanced video/graphics/audio settings, accessibility, account saves, XP/ELO/currency/shop/achievements/friends/profiles.
- Radmin VPN/LAN networking, authoritative host simulation, reconnect handling, public matchmaking, backend/database.
- Standalone Windows build, .NET launcher, signed/verified patch manifest, safe updater/rollback.
- Local audio, original animation assets and multiplayer/replay QA on real clients.

The next milestone should keep this playable slice stable while extracting simulation systems and adding integration tests; a LAN/host-authority implementation requires a supported server/network test environment. Current machine has Node.js but no detected Godot or .NET SDK.
