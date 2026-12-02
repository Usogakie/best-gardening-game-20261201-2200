# EMBERBROOK GARDEN: 12 crops, 4 seasons, 9 beds, 6 tools, 20 feats

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Usogakie/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Usogakie/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)


Grow Marigold Hollow from first sprout to harvest festival, as Bramble — keeper
of the garden in the valley of Emberbrook. Plant 12 crops on 9 beds, keep the
soil wet, mind the seasons, sell the harvest, and chase 20 feats.

## How to play

Serve the `game/` folder with any static server and open `index.html` in a
desktop browser:

```sh
cd game
python3 -m http.server 8000
# open http://localhost:8000/
```

No network is needed: every script, style and sound is a file under `game/`
or synthesised live with WebAudio. No build step.

## Controls

- **Mouse** — click a seed in the Seed Pouch, then a bed to plant; click beds
  with the active tool; click the calendar, shop and buttons.
- **1–5** — Trowel, Watering Can, Basket, Compost, Shovel
- **6** — open the Seed Shop
- **Space** — End Day (crops grow, weather rolls, fresh daily quests)
- **H** — help, **M** — mute, **Esc** — close panels

## The game

- **12 crops** on different schedules: quick Radish (2 days) up to slow Melon
  (8 days), each with its own price and sell value.
- **4 seasons of 10 days.** A crop grows twice as fast and yields +1 in its
  favourite season; in Winter only hardy crops grow. Rain waters every bed
  for free — watch the forecast.
- **Water and soil carry between days:** moisture falls daily, dry beds stall
  growth, compost adds +1 yield at harvest.
- **Daily quests** (plant, water, harvest, earn) pay coins; **20 feats** pay
  score. Sell the harvest from the shelf and buy more seeds at the shop.

## Files

- `game/index.html` — the page, canvas 1280×720
- `game/src/crops.js` — the 12 crops and season rules
- `game/src/garden.js` — garden state, days, weather, quests, feats
- `game/src/input.js` — mouse and keyboard
- `game/src/render.js` — all canvas drawing
- `game/src/audio.js` — WebAudio synth sounds and music
- `game/src/ui.js` — screen layout and hit tests
- `game/src/main.js` — startup, screenshot scenes, frame loop
- `main.ts` — the entry program (copies `game/` + `screenshots/`, writes
  `dossier.json` with `vendor/makefun-game.ts`)

## Screenshots

The four shots in `screenshots/` are real renders of this game's own code in
a browser, staged through `?scene=cover|watering|harvest|calendar`.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=nc97zkkt&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
