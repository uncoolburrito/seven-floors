# Seven Floors

A playable guide to how the world actually works. This folder is the handoff pack: the design, the full script, the tested simulation rules and the rules for the coding agent. Nothing is built yet.

## Start

1. Put this folder where the project will live. Open it in Antigravity, or run Claude Code inside it.
2. Paste the first kickoff prompt from Appendix A of `docs/HANDOFF.md`.
3. Run one milestone per session and look at the result at every gate. The first real gate is the sketchbook page (M1). That is where you approve the look, before any chapter is built.

## What is here

| File | What it is |
|---|---|
| `AGENTS.md` | Short rules the agent loads every session |
| `CLAUDE.md` | One line that points Claude Code at `AGENTS.md` |
| `docs/HANDOFF.md` | The design, the look, the architecture, the full script and the milestones |
| `docs/PROGRESS.md` | The agent's running log |
| `docs/look-reference.html` | A small working sample of the hand-drawn look. Open it in a browser |
| `src/sim/kernel.ts` | Every simulation rule in the game |
| `src/sim/kernel.test.ts` | 67 tests that pin every number the game shows |
| `src/content/words.en.ts` | Every on-screen string, generated from the script |
| `scripts/words-from-handoff.mjs` | Regenerates the words file |

## Changing a line of the script

Edit the line in section 6 of `docs/HANDOFF.md`, then run:

```
node scripts/words-from-handoff.mjs
```

## Changing a number

Change it in `src/sim/kernel.ts`. A test will fail and its name will tell you which line of the script promised the old number. Change the script line and the test to match.
