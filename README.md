# Fathom & Foam — deep jigging off a little skiff

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zetinhere/best-fishing-game-20261213-1200-v2/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zetinhere/best-fishing-game-20261213-1200-v2/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

An original fishing game for the [make.fun best fishing game bounty](https://make.fun/c/best-fishing-game-20261213-1200).
You motor a little skiff over kelp forest, a sunken brig, the trench edge
and a vent field; ping the sonar to see fish arcs at depth; drop a jig to
the depth the arcs promised; work it in the cadence those fish read —
slow flutter, sharp dart, or a glow pulse in the black water — then fight
by boat position, chasing the run to keep the line angle honest while you
reel. Sell the hold into an hourly market board, fill restaurant
contracts, and upgrade sonar, motor and winch.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static server. No build step, no network requests.

- **A/D** motor the skiff · **E** ping sonar · **W/S** jig depth
- **SPACE** stroke the jig (tap in cadence); hold to reel during a fight
- **J** change jig · **L** manifest & market · **F** fish dex · **H** help · **M** mute

## What's down there

- 12 original species (Comet Sardine to the Void Angler), each with a depth
  band, a home structure, a jig cadence it reads, fight behaviour
  (runs, head-shakes, sounding for the bottom) and a market price.
- A 128-metre water column over five structures, tide current that drifts
  your jig, a dawn-to-dusk day, and prices that rewrite every hour.
- Sonar scope with fish arcs, three jigs, three upgrade lines, restaurant
  contracts, a fish dex, and a manifest that prices the whole hold.
- Synthesized sound: sonar ping, reel clicks, strike thump, market chime,
  sea wash. No audio files.

## Verify

```sh
node tests/logic.test.mjs        # 15 logic tests
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # dossier + game copy
```
