# Button & Broom — a curling game

![competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/yuesong1996/makefun-curling-game/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/yuesong1996/makefun-curling-game/reward.svg)

Entry for the [make.fun bounty](https://make.fun/bounty/best-curling-game-20261228-2125)
"Make the best curling game".

A complete curling match seen from above the sheet: eight stones each per
end, the hammer throwing last, draws that curl as they slow, takeouts,
guards, and sweepers whose brushing holds the line and carries the stone
further — brush trails and all. You skip the red stones against a rival
skip who reads the house and calls draws, takeouts and guards (or press T
for two players on one mouse). End, hammer, score and stones remaining
stay on screen throughout.

## Play

Serve `game/` with any static file server and open `index.html` in a
desktop browser — it plays fully offline, no network requests, all sound
synthesised with WebAudio:

```
npx serve game        # or: python3 -m http.server -d game
```

- **Aim** with the mouse; the dotted line predicts the curling path.
- **A / D** choose in-turn or out-turn.
- **Hold** mouse or SPACE to set the weight (guard → draw → tee → hit →
  peel), **release** to deliver.
- **Sweep** by scrubbing the mouse or holding SPACE while your stone
  slides: less friction, straighter line, visible brush trail.
- Closest stone to the button scores; scoring gives away the hammer.
  Stones short of the hog line or through the back line come off.
- Title screen: **T** toggles two players, **4 / 8 / 0** picks 4, 8 or
  10 ends.

## Layout

- `game/index.html` — the page; loads ES modules from `game/src/`
  (`config`, `physics`, `ai`, `render`, `audio`, `main`), one job each.
- `main.ts` — hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
  `dossier.json` via the kit's `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (`?shot=cover|play|end`
  stages the scenes; see `shots.json`).

MIT licensed; original code, art and sounds.
