# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/danilsamchenckodmitrievich-netizen/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/danilsamchenckodmitrievich-netizen/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An original, playable web app for desktop Chrome — no install, no network.
One slow rotating puzzle: three rings turn around a waxing moon. Turn each
ring, gently, until its crescent meets the star above it. As the rings
settle, the scene gradually dims, the sound gradually quiets, and the
session closes on a short breathing cue — three slow breaths, in and out —
then a quiet good night.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static HTTP server and open `index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly from the folder — every script, image
and sound is a file under `game/` (the sound is synthesized in the browser),
so nothing needs the network.

## How to play

- **Click a ring** to select it, then **drag it round** — or press
  **1 / 2 / 3** to pick a ring and hold **← / →** to turn it. The turn is
  capped at a gentle pace, however fast you drag.
- **Tab** moves to the next ring that still needs turning.
- When a crescent meets its star it settles with a soft glow and a quiet
  chime, and stays put. When all three are home the moon is whole and the
  breathing cue begins: follow the circle — breathe in, hold, breathe out.
- **M** toggles the sound. **R** begins a new slow puzzle.

## Structure

- `game/index.html` — the page, one canvas, no external requests
- `game/src/config.js` — tuning: turn speed, dimming, breathing, palette
- `game/src/random.js` — seeded random: the same seed deals the same night
- `game/src/world.js` — session state: rings, dimming, breathing cue
- `game/src/render.js` — all drawing: sky, stars, moon, rings, breathing circle
- `game/src/input.js` — mouse drag and keyboard, both slow by design
- `game/src/audio.js` — synthesized soft pad and chimes (WebAudio, no files)
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|dim|breath`)
- `game/src/main.js` — the session loop
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play
