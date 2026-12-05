# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Bozet404/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Bozet404/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Pale Signal** — a 2D top-down space exploration game. Fly the survey skiff *Lumen* across the Vela Reach: scan star systems to reveal what their planets hold, survey the rich ones, and bank 10,000 credits before the 45 sols run out. Fuel, time and hull are all finite, so every route is a decision — and three hidden anomalies point to an uncharted system with a xenocrystal vault.

## Run it

```sh
npx serve game
```

Open http://localhost:3000 in a desktop browser. No build step, no network requests, no assets to download.

## How it plays

- **WASD / arrows** — thrust. The skiff drifts; counter-thrust to stop.
- **Click a system** — target it. **S** — scan it (reveals planets and cargo, costs 4 fuel).
- **E** — survey a revealed planet in range. Credits are paid at once.
- **F** — refuel at Port Vela (1 credit per fuel unit, docked only).
- **Asteroid belts** — a hit costs 10% hull. **P** pause, **M** sound, **H** help.
- **Win** — bank 10,000 credits or chart all 14 systems. **Lose** — sols run out, hull hits 0%, or tanks run dry away from home.

## Structure

- `game/index.html` — page, HUD and overlays
- `game/src/main.js` — boot, loop, HUD wiring
- `game/src/config.js` — every tuning number
- `game/src/world.js` — seeded map: systems, planets, asteroids, anomalies
- `game/src/physics.js` — thrust, drift, collisions, camera
- `game/src/resources.js` — survey economy, discovery log, win/lose
- `game/src/render.js` — canvas drawing
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — deterministic screenshot states (`?shot=1..4`)
- `game/src/random.js` — seeded RNG

---

<sub>Entered on [make.fun](https://make.fun/?ref=bozet&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
