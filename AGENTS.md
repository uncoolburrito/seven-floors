# Seven Floors: rules for agents

Seven Floors is a playable, hand-drawn explanation of how the world works, in the tradition of Nicky Case's explorable explanations. It is a standalone static site.

The full specification is `docs/HANDOFF.md`. Read all of it before your first change. At the start of every later session, read `docs/PROGRESS.md` and the handoff section for the milestone you are on.

## Always

- Work on one milestone at a time, in the order given in section 8 of the handoff. Stop at every gate and wait for the owner.
- Rules and numbers live in `src/sim/kernel.ts`. The UI shows what the kernel returns. If you need a number the kernel does not return, add a function and a test there.
- On-screen strings live in `src/content/words.en.ts`, which is generated. To change a line, edit section 6 of the handoff and run `node scripts/words-from-handoff.mjs`.
- Draw everything with rough.js in SVG. No image files, no emoji, no icon fonts. The look to match is section 4 of the handoff and `docs/look-reference.html`.
- Give the player something to touch in every beat, and leave a control on screen at the end of every beat.
- Before you report a milestone done: `npm run check` passes, you have looked at the result in a real browser at 1280×800 and 390×844, and `docs/PROGRESS.md` is up to date.

## Never

- Never change a kernel number, a kernel test or a script line to make something easier to build. Ask instead.
- Never add a fact that is not in the script. Write `TODO(owner)` and carry on.
- Never add a dependency outside section 5.1 of the handoff without asking.
- Never add analytics, tracking, a backend or a login.
- Never copy art, characters, words or code from Nicky Case's projects. The pattern is the inspiration. Everything on screen is ours.
- Never run a generator or command that empties or overwrites this folder. The provided files stay where they are.

## Commands

Milestone M0 creates the npm scripts. The generator works from the start.

- `npm run dev`: local server
- `npm run build`: static site in `dist/`
- `npm run test`: unit tests, including the provided kernel tests
- `npm run e2e`: Playwright, one spec per chapter
- `npm run check`: types, words, unit tests, end-to-end tests
- `node scripts/words-from-handoff.mjs`: regenerate the words file (add `--check` to verify only)

## Style

- TypeScript, strict. Small files. No UI framework.
- Chapter files hold slides and nothing else. Slide ids match the beat ids in the script, such as `c5_run`.
- No strings in chapter files, and no numbers that the kernel owns.
- It should look drawn by hand. If a screen looks like a dashboard, remove boxes and labels and make the drawing bigger.

## When unsure

Ask one specific question, write it under "Questions for the owner" in `docs/PROGRESS.md`, and wait. A wrong guess about the look or the script costs more than a pause.
