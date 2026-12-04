[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/pergingopi/best-space-exploration-game-20261204-1200-bot/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/pergingopi/best-space-exploration-game-20261204-1200-bot/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# STELLAR DRIFT

A space exploration game for the make.fun bounty **Make the best space exploration game**. Pilot the survey ship *Kestrel* through an uncharted drift: scan seven worlds, chart six anomalies, harvest Helium-3, Titanium and Xenocrystal, mind your fuel, and bring the cargo home.

## How to play

- **WASD / arrow keys** — thrust and turn the ship
- **Mouse** — hold to steer toward the cursor; click to set a course the ship flies on its own
- **Space** — fire the survey beam at a world in range (or click the world itself)
- **P** — pause · **R** — restart · **M** — mute

Fly inside a planet's survey ring and press Space to scan it. A surveyed world keeps yielding its resource cache while you hold station nearby. Dock at a waystation to refuel. Asteroids hurt — lose your hull or run dry and the survey ends. Chart all six anomalies to complete the mission.

The map is procedural: `?seed=N` fixes one survey chart, so the same seed always deals the same worlds.

## Run it

Static files only, no build step, no network request:

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

## Layout

- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `output.ts` — clearing the output folder and fixing file modes
- `refusals.ts` — the plain-walk list of every reason the dossier would refuse
- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning, colours, world names
- `game/src/random.js` — the seeded generator behind every map
- `game/src/geometry.js` — shared distances, angles and clamping
- `game/src/format.js` — the one `mm:ss` clock for the log and the HUD
- `game/src/events.js` — the simulation's event flags
- `game/src/build.js` — one seeded build of the survey map
- `game/src/world.js` — the survey map and its rules
- `game/src/simulate.js` — one fixed step's phases: flight, hits, pods, docking, ending
- `game/src/survey.js` — the survey beam: scanning and harvesting
- `game/src/render.js` — one frame: world, then HUD or panel
- `game/src/painter.js` — the canvas, the fitted playfield, the camera, text and bars
- `game/src/world-view.js` — drawing the world: planets, stations, asteroids, ship
- `game/src/hud.js` — the top bar, discovery log, star chart and panels
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio cues (no audio files)
- `game/src/shots.js` — the deterministic `?shot=` scenes
- `game/src/main.js` — boot and the one loop
- `screenshots/` — four renders of the game's own code (title, flight, scan, log)
