# racing-game-20261202

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/kizu-gatekeeper/racing-game-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/kizu-gatekeeper/racing-game-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**Canyon Rush Grand Prix** — an original top-down circuit racer built for make.fun's "Make the best racing game" bounty. Three laps of a winding canyon circuit against three rival drivers — Vela, Orin and Mira — with a checkered start/finish line that decides the race, a live standings strip, position and lap counters, a big speed readout, last/best lap timing, dirt that slows and slides the car when you cut across it, contact physics, a countdown start, engine and cue sounds made from oscillators, and a full results table at the flag.

## How to play

- **Arrows / WASD** — steer, accelerate, brake and reverse
- **Space / Shift** — drift (loosens the rear end for tight corners)
- **P / Esc** — pause · **Enter / click** — start and restart
- Stay on the asphalt: the dirt shoulder is slow and slidey. Cross the checkered line to complete each lap; after lap 3 the finish standings are final.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `game/` with any static HTTP server. The game is plain static files with no build step and no network requests; `node main.ts` (with `MAKEFUN_OUTPUT_DIR` set) packages the game, its screenshots and `dossier.json` for grading.

## Layout

- `game/` — the playable game: `index.html` plus ES modules under `game/src/` (`world.js` simulation, `track.js` the sampled circuit, `render.js` canvas drawing and HUD, `input.js`, `audio.js`, `shots.js` screenshot staging via `?shot=start|play|end&seed=N`)
- `screenshots/` — real renders of the game: title grid, mid-race, and the finish results
- `main.ts` / `serve.ts` — the make.fun program entry and a local static server
- `vendor/makefun-game.ts` — the vendored make.fun dossier library, copied from the kit unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=xhekm2zm&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
