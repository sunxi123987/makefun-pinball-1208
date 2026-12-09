# makefun-pinball-1208

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/sunxi123987/makefun-pinball-1208/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/sunxi123987/makefun-pinball-1208/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**NEON ABYSS** — a complete, original deep-sea pinball game built for the [make.fun best pinball game bounty](https://make.fun/bounty/best-pinball-game-20261208-1600).

Three balls, two elevated ramps, three pop bumpers, slingshots, a spinner, an orbit, drop targets and standups on one neon table. Light **A-B-Y-S-S** to raise the multiplier, shoot both ramps to open the lock, clear the **DEEP** bank for 3-ball **multiball**, then shoot either ramp for the 500,000 **jackpot**. Extra ball at 2,000,000 — chase 10,000,000.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network requests, no build step — every file the game loads lives under `game/`. Sound is synthesized with WebAudio.

## Controls

- **Z / ←** left flipper · **/ / →** right flipper (mouse: click either side)
- **Hold Space**, release to launch (skill shot on the plunge)
- **X** nudge · **P** pause · **M** sound · **R** restart

## Layout

- `game/` — the playable static game (`src/config.js`, `physics.js`, `render.js`, `audio.js`, `main.js`)
- `screenshots/` — 4 real renders of the game
- `main.ts` — hands `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
