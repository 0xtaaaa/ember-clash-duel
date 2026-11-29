# Ember Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/0xtaaaa/ember-clash-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/0xtaaaa/ember-clash-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the make.fun bounty — **KIRA**, the ember
brawler, against **NOX**, the frost grappler, duelling on a lantern-lit
rooftop at dusk. Best of 3 rounds, 60 seconds a round, first to two rounds
takes the match.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no assets to download — every
sprite is drawn procedurally and every sound is synthesized with WebAudio.

| Player 1 (KIRA) | Player 2 (NOX) |
| --- | --- |
| A / D — move | ← / → — move |
| W — jump | ↑ — jump |
| S — block | ↓ — block |
| F — jab (fast, short reach) | , — jab |
| G — heavy kick (slow, long reach) | . — heavy kick |
| H — sweep (low) | / — sweep |
| T — super (needs a full meter) | ' — super |

Press **Enter** to start, **R** to rematch after the match ends.

## The fighting

- **Distinct moves:** the jab is fast with short reach, the heavy kick is
  slow with long reach and big damage, the sweep is low and quick, and the
  super — once the meter is full — hits hardest of all. Spacing and reading
  your opponent win rounds, not mashing.
- **Feel:** clean hits freeze the action for a few frames (hitstop), heavy
  hits shake the screen, blocked hits spark blue and chip 1 HP, and a KO
  slows time while the winner's banner lands.
- **Meter:** landing hits builds your super meter; taking hits builds it
  slower. A full meter lights up `SUPER READY` under your health bar.

## Structure

- `game/src/game.js` — main loop, rounds, timer, physics, demo AI
- `game/src/fighters.js` — fighter definitions, move data, state machine
- `game/src/combat.js` — hit resolution, blocking, meter, hitstop, sparks
- `game/src/render.js` — fighters, HUD, effects, banners
- `game/src/stage.js` — the lantern rooftop, drawn procedurally
- `game/src/input.js` — keyboard state for both players
- `game/src/audio.js` — synthesized WebAudio sound effects
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library

All art, names and sounds are original — nothing is copied from a
commercial game.
