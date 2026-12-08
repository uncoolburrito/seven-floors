# Progress

The agent updates this file at the end of every session. Newest entries go at the top of each list.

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
