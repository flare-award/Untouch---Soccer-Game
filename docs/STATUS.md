# Milestone status — 2026-12-12

## Delivered in this milestone

- Three-dimensional small-sided pitch, line markings, goals, stadium silhouette, lighting, ball, and procedural player stand-ins.
- Single-player 3v3 practice match with basic team-positioning AI.
- Ball possession/loose-ball movement, charged shot with power ceiling and curve spin, pass, quick dribble, jump, dash, slide tackle, pop-up, stamina drain/recovery, and four distinct ability effects.
- Third-/first-person camera toggle, mouse-look, running match clock, score, four-goal early win, training clock/goal suppression, reset ball, pause/restart, and HUD.
- Data catalog starter entries and deterministic rule tests.

## Verified in this checkout

- `npm test` — deterministic rules tests.
- `npm run build` — production browser bundle.
- Visual/manual play testing is limited by this headless coding environment; do not treat the build check as a claim of a full QA pass.

## Not delivered yet

- Match intro/countdown, goal celebration, true replay recording/playback, golden-goal overtime, match-end rewards.
- Formal keeper/player roles, keeper AI, expanded bot difficulty and robust tactical passing/defending.
- Character selection screen, fully data-driven ability definitions, per-character animation/model pipelines, alternate kits.
- Settings/rebinding, accessibility, save data, XP/ELO/currency/shop/achievements/friends/profiles.
- Radmin VPN/LAN networking, authoritative host simulation, reconnect handling, public matchmaking, backend/database.
- Standalone Windows build, .NET launcher, signed/verified patch manifest, safe updater/rollback.
- Local audio, original animation assets, replay and network performance testing.

The next engineering milestones should keep this playable slice stable while extracting gameplay systems into modules, adding simulation tests and a second-client LAN test, then choosing a supported native engine/toolchain if a Windows distributable is required. Current machine has Node.js but no detected Godot or .NET SDK.
