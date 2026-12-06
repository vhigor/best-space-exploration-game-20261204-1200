# Starlane Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200) [![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/vhigor/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200) [![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/vhigor/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A small offline space-exploration game for the make.fun bounty "Make the best space exploration game". Pilot a survey ship across a seeded sector: burn fuel to thrust and drift between planets, stations and asteroid fields, scan to reveal what is out there, survey eight sites, then bring the data home before the tanks run dry.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is static files under `game/` and makes no network requests.

Controls: WASD or arrow keys thrust, Shift brakes, Space scans, E surveys a nearby site, mouse click sets a course marker (X clears it), P pauses.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
