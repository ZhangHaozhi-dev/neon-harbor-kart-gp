# Neon Harbor Kart GP

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ZhangHaozhi-dev/neon-harbor-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ZhangHaozhi-dev/neon-harbor-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Entered in the make.fun bounty: https://make.fun/bounty/best-kart-racer-game-20261222-1600

An original kart racer built for the make.fun bounty "Make the best kart racer game".
Eight karts race three laps around a neon harbor circuit at dusk: a spline track
with kerbs, a checkered finish under a gantry, a starting grid, item crates and
a lap counter — everything the brief asks to see in the screenshots.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no assets — every pixel is canvas paths.

- **WASD / arrow keys** drive, **SPACE** uses the held item
- **Mouse**: hold to accelerate and steer, release to use the item
- **P** pause, **R** restart

## Items (from the glowing ? crates)

- 🍓 **Turbo Berry** — speed burst with flame trail
- 🫧 **Bubble Shield** — blocks one spin-out
- 🛢️ **Harbor Slick** — drops a patch that spins rivals
- ⭐ **Lantern Star** — fast and untouchable; bumping rivals spins them

Off-road water slows you down, AI racers rubber-band to keep the pack close,
and the HUD shows position, lap, speed, item slot, standings and a minimap.

## Layout

- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
- `game/index.html` + `game/src/{track,karts,render,main}.js` — the game
  (track spline, pure simulation, canvas painter, input/loop/screenshot scenes)
- `screenshots/` — 4 real renders (`?shot=start|play|items|end`, see `shots.json`)
- `test/sim.test.mjs` — node tests for the simulation (`node --test test/`)

MIT licensed.
