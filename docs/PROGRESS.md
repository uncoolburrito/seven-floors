# Progress

The agent updates this file at the end of every session. Newest entries go at the top of each list.

# v2: the playable slice

Specified in `docs/HANDOFF-v2.md`. v1's log is below and is not to be edited.

## Status

- Current milestone: V1 (the frame and the skeleton) complete on branch `v2`. Waiting at **Gate B** for owner review against `docs/frame-reference.html`.
- Last gate passed: V0 tagged `gate-a2` on `main` (`5eab145`; `gate-a` kept at `f1f0490`).

| Milestone | State | Gate |
|---|---|---|
| V0: an afternoon on v1 (optional) | done (`gate-a2` tag on `main`; `gate-a` kept at `f1f0490`) | owner puts live for Gate A |
| Gate A: five people play v1 | waiting for the owner | must pass before V2 starts |
| V1: the frame and the skeleton | done on branch `v2` | B: owner compares `/world/v2/` with `docs/frame-reference.html` |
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

- V1 on branch `v2`: built `v2/index.html` and `v2/sketchbook/index.html` (`noindex`, added to `vite.config.ts`), table-parameterized `formatWordFromTable` in `src/engine/words.ts`, `src/v2/` core (`config.ts`, `types.ts`, `words.ts`, `content/aria.en.ts`, `world.ts` with `seven_floors_v2` + unknown-beat discard, `styles/frame.css` matching corrected `docs/frame-reference.html` phone rail, `frame.ts`, `scene.ts`, `notes.ts`, `rail.ts`, `live.ts` with all 3 ring states + 5 gestures + arrow-key choice navigation, `beat.ts`, `floors/skeleton.ts` borrowing `f1_gas` with >=1% stage change on every beat), full interactive `/world/v2/sketchbook/`, `src/v2/world.test.ts`, `e2e/v2/skeleton.spec.ts`, and `e2e/v2/sketchbook.spec.ts`. Clipped `.stage > svg` to `overflow: hidden` so neighbouring plots cannot bleed across the rail on wide viewports.
- V0 fixes (`gate-a2` on `main`): applied `seven-floors-v0-fixes.patch` on top of `f1f0490` (crank press gaps up to 0.6s, Enter/Space continue from focused sliders while arrows still move them, Continue beside the building, `c3_size` "same" reaction restored before run, stage touch-action lock released after 10s, focus/held-key guards). Verified `npm run check` (127 unit tests, 110 Playwright tests passing across Chromium/Firefox/WebKit: 54/28/28, 52 Chromium-only v2 skips) and 390px touch crank (`70ms` taps at ~6/s: `10.12s`, ~2/s: `10.23s`, circling: `10.08s`, all zero scroll & empty selection).
- V0 (on v1): moved Continue directly under words on `>= 960px`, added Space/Enter/ArrowRight continue and focus routing (`4e855d7`); stripped 21 decorative peep `onTap` cursors and disabled dead stage targets on exit in `c1_field`, `c1_work`, `c1_wrap`, `c4_break`, `c9_which`, `c9_big` (`a886002`); delayed bet reactions until after simulations in `c1_crank`, `c3_size`, `c4_split`, `c6_take`, slowed `c5_cheat` (600ms/350ms + 350ms/wave gossip), `c5_run` (beat 5.6 timings), and `c6_sheriff` (10 seasons, 600ms/350ms), and changed `c1_crank` to 10 real seconds of active cranking or holding. All checks pass (typecheck, words, audit, ids, 127 unit tests, build, 68 Playwright tests passing across Chromium, Firefox, WebKit).
- Committed v2 pack + `docs/frame-reference.html` phone-rail spacing fix (`033a2f9`).

## Next

- Owner: Gate A playtest on `gate-a2` (`main`), Gate B review comparing `/world/v2/` (and `/world/v2/sketchbook/`) against `docs/frame-reference.html` on laptop and phone, and §10 line/number confirmations.
- Agent: wait at Gate B (and Gate A) before starting V2.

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
