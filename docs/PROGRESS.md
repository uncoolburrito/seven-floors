# Progress

The agent updates this file at the end of every session. Newest entries go at the top of each list.

# v2: the playable slice

Specified in `docs/HANDOFF-v2.md`. v1's log is below and is not to be edited.

## Status

- Current milestone: none started. V1 (the frame and the skeleton) is next.
- Last gate passed: none.

| Milestone | State | Gate |
|---|---|---|
| V0: an afternoon on v1 (optional) | not started | |
| Gate A: five people play v1 | waiting for the owner | must pass before V2 starts |
| V1: the frame and the skeleton | not started | B: the owner compares it with `docs/frame-reference.html` |
| V2: the pile, chapter 0 and floor 1 | not started | the owner plays floor 1 |
| V3: the lines, the bridge, floor 5 and the end | not started | |
| V4: polish | not started | C: five people play the slice |

## Provided with the handoff

- `docs/HANDOFF-v2.md`, `docs/frame-reference.html`.
- The kernel's additions and their 57 tests (`src/sim/kernel.v2.test.ts`). v1's 70 unit tests are unchanged: 127 in all.
- `src/v2/content/words.en.ts`: 184 strings, generated. `npm run words:v2:audit`: 144 word for word from v1, 17 cut from a v1 line, 1 changed, 22 new.
- `e2e/v2/feel.ts`, `e2e/v2/frame-reference.spec.ts`, `e2e/v2/feel.selftest.spec.ts`: 26 tests, Chromium only.
- `AGENTS.md`, `README.md` and the scripts in `package.json`, updated.

## Done

- Nothing yet.

## Next

- Owner: section 10 of the v2 handoff, starting with the new lines and gate A.
- Agent: V1.

## Questions for the owner

- None yet.

## Decisions

- None yet.

## Beats that break a bar in section 9

- None yet.

# v1

## Status

- Current milestone: M8 (all chapters 0–9, sketchbook, notes, sandbox, sound, accessibility, and Playwright suite complete; integrated at `ramiz.studio/world`)
- Last gate passed: M0–M8 checks passing (`npm run check`: typecheck, `words-from-handoff.mjs --check`, `unused-ids.mjs`, 70 Vitest tests, Vite production build, 11 Playwright specs)

## Done

- M0–M8 complete in `/Users/ramiz/Downloads/seven-floors` (built with `base: '/world/'` so static output runs cleanly at `ramiz.studio/world`).
- Built draw layer (`src/draw/sketch.ts`, `peep.ts`, `props.ts`, `lines.ts`), engine (`slideshow.ts`, `stage.ts`, `words.ts`, `store.ts`, `sfx.ts`, `tween.ts`), and accessible rough.js UI controls (`button.ts`, `bet.ts`, `dial.ts`, `toggle.ts`, `holdButton.ts`, `cardSort.ts`, `chart.ts`, `hud.ts`).
- Implemented Chapters 0 through 9 (all 56 beats, 12 scored bets, 3 free choices, 10 reused sandbox toys, footnotes `/notes`, sketchbook `/sketchbook`, ARIA stage descriptions `src/content/aria.en.ts`, and `e2e/c0.spec.ts`..`c9.spec.ts`).
- Tuned desktop stage sizing and mobile `<600px` HUD layout after desktop `1280×800` and mobile `390×844` visual checks.

## Next

- Owner playtest, ZzFX ear-tuning in `src/engine/sfx.ts`, and setting `LONG_READ_URL` in `src/config.ts` when the 22,000-word essay is published.

## Questions for the owner

- Would you like to tune any ZzFX presets in `src/engine/sfx.ts` by ear or plug in `LONG_READ_URL` in `src/config.ts`?

## Decisions

- 2026-12-08: Owner requested building the complete project straight through to deploy at `ramiz.studio/world` (`base: '/world/'`), synced to `website/public/world/`.

## Beats that do not fit a 390×844 screen

- `c7_sort` (8 cards + 2 bins) and `c9_which` / `c9_sandbox` (7 floor buttons / 10 toy cards) may require light vertical scrolling on 390px-wide phones; page scrolling is enabled with zero horizontal overflow.
