# Milestone status — 2026-12-12

## Delivered

- Desktop career hub shown at launch with explicit 3v3 match and free-training entry points, current career rank/XP, roster access and settings access; match simulation waits until the player chooses a mode.
- Three-dimensional small-sided pitch, line markings, goals, stadium silhouette, lighting, ball, and procedural player stand-ins.
- Windows desktop application shell using Electron with isolated/sandboxed renderer, a single-instance guard, local/offline game assets, and a 64-bit NSIS/portable package configuration.
- Single-player 3v3 practice match with support positioning, nearest-player ball chase, defensive pressure, forward support reads, and AI carry/pass/shoot decisions.
- Ball possession/loose-ball movement, charged shot with power ceiling and curve spin, pass, quick dribble, jump, dash, slide tackle with a 1.15-second recovery window that cannot strip possession from a teammate, pop-up, stamina drain/recovery, and four distinct ability effects.
- Third-/first-person camera toggle, mouse-look, six-minute match clock, score, four-goal early win, and golden-goal overtime on a tie.
- Match startup and every non-final goal now show a short team-lineup presentation with a three-second kickoff countdown; the clock and player control wait until kickoff.
- Goal state flow: eight-second goal interlude, a bounded rolling history of player/ball transforms with interpolated playback (up to 15 seconds), frozen match clock, then a kickoff reset/countdown. Match endings now show a win/loss/draw result card, final score, end condition, and the user's team goal/shot/pass/tackle/touch totals plus goalkeeper saves; rematch resets score, clock, stamina, abilities, replay and match statistics.
- Both teams now have an active match goalkeeper. Each tracks lateral ball movement, predicts incoming shots at its own goal, and can dive/deflect attempts inside its height and reach window; a committed dive adds extra reach only on the chosen side of the keeper; save and interception rules work symmetrically at either end. Training still suppresses goals and the match clock, with a selectable Easy/Normal/Hard practice keeper. The Easy/Normal/Hard bot setting tunes both outfield decision intervals/pass-shot choices/pressure and both match keepers' reaction interval, lateral speed, and save reach; outfield movement-speed caps remain unchanged. Training still offers its own selectable practice-keeper level. Both match and practice keepers can claim slow, low, uncontested saves, hold the ball briefly, and distribute it to an open progressive teammate; the targeting mirrors for each end.
- User passes now use a deterministic assist to favor available teammates moving into forward space, account for nearby marking, lead a moving receiver slightly, and release the ball toward the selected target. The chooser is tested for both team directions.
- Ball-owner transitions are centralized so passes, shots, dribbles, pop-ups, tackles, AI kicks, and pickups clear the previous carrier consistently; this prevents stale possession flags after dispossession.
- Outfield bot shots now target an open lane opposite the active opposing keeper, with aim constrained inside the goal frame; deterministic tests cover left/right mirroring and invalid inputs.
- Defensive AI now assigns only the nearest eligible bot to press the ball carrier while other defenders retain their cover positions, avoiding multiple CPU players dogpiling one opponent. The selected presser can commit a stamina-costing slide tackle at close range; recovery time depends on difficulty, and user-controlled outfielders and keepers are not commandeered.
- In possession, bots now favor an available forward pass over a pressured marginal-range shot, but still take a clear close-range chance. Deterministic tests cover both decisions and failed-pass fallback.
- Press E to cycle control between the three unique outfielders on the user's team. The controlled player, character name/role, active stamina and ability set, and roster highlight follow the selection; pass targeting and kickoff formations correctly exclude the active player.
- Pause/restart, minimap, ability cooldown HUD, and a live TAB roster/stat board for the three outfielders and each keeper (goals, shots, passes, touches, tackles, saves; ping is correctly marked not applicable for local play).
- Pause-menu settings for validated/remappable keyboard and shoot/pass mouse bindings (including player switching), reset-to-default controls with immediate HUD hint refresh, mouse sensitivity, vertical inversion, and live camera FOV; mapped gameplay keys suppress browser defaults, and values are stored locally. Imported and persisted key maps reject unknown keyboard codes, invalid mouse buttons, mouse bindings on unsupported actions, and Escape on non-pause actions. During a match, Escape now follows the configured pause binding while still closing or backing out of menus. In-match keyboard/mouse hints now reflect the active bindings immediately after remapping. Losing desktop-window focus or hiding the app automatically pauses active play, clears held keys and cancels charged shots/passes to prevent stale input or unattended play when returning to the match.
- Three selectable data-driven starter versions plus three original procedural career unlock profiles at Egoist Levels 2, 3 and 4. The roster shows locked profiles and unlock levels; selection persists locally, profiles use distinct palettes and nine-stat cards, and unlock profiles have data-driven ability cooldown/duration and bounded effect-intensity kits. The multipliers now affect burst speed/impulse, shot curve spin, first-touch pickup radius and possession movement tradeoff, and vision-assisted pickup radius; roster detail cards expose the kit cooldown, active time, and effect intensity. These remain original prototype balance values.
- Career data is exportable/importable as a versioned JSON backup from the main menu; import validates the record, confirms before replacing the current save, restores the selected player only if unlocked by the imported XP, and leaves settings untouched.
- Local career record and Egoist levels persist on the Windows user profile: completed-match W/D/L, goals-for/against, and XP-based level progress appear on the player card and full-time results; match XP combines participation, goals, and result bonuses. Training sessions do not award XP. Existing v1 career saves retain their records and start at level 1. The save schema is sanitized and deterministic tests cover migration, rewards, progression and invalid data.
- Deterministic tests for match/shot rules, replay buffers, keeper prediction, career records and starter roster validity.

## Verified in this checkout

- `npm test` — 76 deterministic tests pass (match/shot rules, keeper catches/distribution, replay buffer, local career XP/levels and unlocks, career backup validation/round trips, roster, bot decisions, validated settings, pause-key behavior, HUD refresh, desktop focus-loss handling and Windows packaging configuration).
- `node --check src/main.js`, `electron/main.cjs`, `electron/preload.cjs` — syntax checks pass.
- `npm run build:desktop` — relative-asset desktop bundle succeeds.
- Windows Actions run `48993973927` passed tests, packaged the x64 NSIS installer and portable ZIP, and uploaded the artifacts. Tag-triggered publication as a standard (non-prerelease) GitHub Early Access Release is now configured but has not yet been exercised.
- A signed Windows binary and device-level Windows gameplay/install QA remain outstanding.

## Not delivered yet

- Authored celebration animations; character-specific progression/unlocks, a full reward economy, and competitive ELO calculations.
- Authored keeper save/dive animation sets and set-piece restarts, richer outfield roles, and more robust tactical passing, marking/interceptions, difficulty-specific bot testing and multiplayer AI synchronization.
- Further roster expansion beyond the three starters and three original unlock profiles, distinct version progressions, authored ability animations and visual effects beyond the shared prototype mechanics, 3D preview stage, and alternate kits.
- Advanced video/graphics/audio settings, accessibility, account saves, XP/ELO/currency/shop/achievements/friends/profiles.
- Radmin VPN/LAN networking, authoritative host simulation, reconnect handling, public matchmaking, backend/database.
- Signed Windows release, automatic updater/rollback, code-signing certificate, and SmartScreen reputation.
- Local audio, original animation assets and multiplayer/replay QA on real clients.

The next milestone should test the packaged installer on real Windows 10 and Windows 11 devices, address any Windows-specific graphics/input issues, and grow the match-role and progression systems. LAN/host-authority play requires a supported server/network test environment.
