# Seven Floors

A playable guide to how the world actually works. Built with Vite, TypeScript (`strict`, `noUncheckedIndexedAccess`), `roughjs`, `zzfx`, and self-hosted `@fontsource-variable/shantell-sans`, deploying as a static site at `ramiz.studio/world`.

## Commands

- `npm run dev` — start local Vite dev server (`/world/`)
- `npm run build` — build production static bundle to `dist/` (`/world/`, `/world/notes/`, `/world/sketchbook/`)
- `npm run test` — run Vitest suite (including all 67 kernel tests)
- `npm run e2e` — run Playwright end-to-end specs (`e2e/c0.spec.ts`..`e2e/c9.spec.ts`)
- `npm run check` — run `typecheck`, `words:check`, `ids:check`, `test`, `build`, and `e2e`

## v2: the playable slice

A rebuild of chapter 0, floor 1 and floor 5 on a new design, to be tested on five people before the other floors are touched. It is specified in `docs/HANDOFF-v2.md` and built beside v1 in `src/v2/`, served at `/world/v2/`. v1 is unchanged and stays live.

- Owner: start at section 10 of `docs/HANDOFF-v2.md`, and open `docs/frame-reference.html` in a browser on a laptop and a phone.
- Agent: the kickoff prompts are in Appendix A of `docs/HANDOFF-v2.md`.
- `npm run words:v2` — regenerate the slice's words after editing section 6 of the v2 handoff
- `npm run words:v2:audit -- --list` — print the slice's lines that are new or changed since v1
- `npm run test` now also runs the slice's 57 kernel tests; `npm run e2e` also runs `e2e/v2/`

## Changing a line of the script

Edit section 6 of `docs/HANDOFF.md`, then run:

```
node scripts/words-from-handoff.mjs
```

## Owner settings (`src/config.ts`) & Audio (`src/engine/sfx.ts`)

- Set `LONG_READ_URL` in `src/config.ts` to reveal all long-version essay links in the HUD, footnotes (`/world/notes/`), and ending screen.
- Tune sound effect arrays in `src/engine/sfx.ts` to taste.
