# Seven Floors: rules for agents

Seven Floors is a playable, hand-drawn explanation of how the world works, in the tradition of Nicky Case's explorable explanations. It is a standalone static site.

There are two specifications.

- `docs/HANDOFF.md` built v1, which is finished and live. It still rules the look, the sound, the kernel's contract, the words format, accessibility and the footnotes.
- `docs/HANDOFF-v2.md` is the work in hand: a playable slice of a new design, built beside v1 in `src/v2/`. Where the two disagree, v2 wins.

Read `docs/HANDOFF-v2.md` in full before your first change, and the sections of `docs/HANDOFF.md` that its section 0 says are still in force. Open `docs/frame-reference.html` in a browser. At the start of every later session, read `docs/PROGRESS.md` and the v2 sections for the milestone you are on.

## Always

- Work on one milestone at a time, in the order given in section 8 of the v2 handoff. Stop at every gate and wait for the owner. v1's gates were skipped, and v2 is the cost.
- Rules and numbers live in `src/sim/kernel.ts`. The UI shows what the kernel returns. If you need a number the kernel does not return, add a function and a test there.
- v2's on-screen strings live in `src/v2/content/words.en.ts`, which is generated. To change a line, edit section 6 of the v2 handoff and run `npm run words:v2`. v1's strings and `docs/HANDOFF.md` work as before.
- Draw everything with rough.js in SVG. No image files, no emoji, no icon fonts. The look to match is section 4 of the v1 handoff and `docs/look-reference.html`. The frame to match is section 4 of the v2 handoff and `docs/frame-reference.html`.
- One village. Never clear the stage. Draw the scene from the world's state.
- Put every control on the stage, on the thing it controls. Only `act`, `choose` and `bet` make a thing live, and a live thing wears the ring.
- Make a beat's result happen in the picture, beside what the player touched. Words name it afterwards.
- Before you report a milestone done: `npm run check` passes, including the experience checks in `e2e/v2/feel.ts` on every beat you built; you have looked at every beat in a real browser at 1366×650 and 390×700; and the v2 section of `docs/PROGRESS.md` is up to date.

## Never

- Never change a kernel number, a kernel test or a script line to make something easier to build. Ask instead.
- Never edit `e2e/v2/feel.ts` or `e2e/v2/feel.selftest.spec.ts`, lower a threshold in them, or skip one of their checks to get a beat through. Say which check fails, on which beat, at which window size, and ask.
- Never change v1 while building v2: `src/chapters/`, `src/ui/`, `src/engine/slideshow.ts`, `src/styles/base.css`, `e2e/c*.spec.ts`. The one exception is milestone V0.
- Never add a fact that is not in the script, or a toy number that is not in the kernel. Write `TODO(owner)` and carry on.
- Never add a dependency outside section 5.1 of the v1 handoff without asking.
- Never add analytics, tracking, a backend or a login.
- Never copy art, characters, words or code from Nicky Case's projects. The pattern is the inspiration. Everything on screen is ours.
- Never run a generator or command that empties or overwrites this folder. The provided files stay where they are.

## Commands

- `npm run dev`: local server
- `npm run build`: static site in `dist/`
- `npm run test`: unit tests, including v1's kernel tests and the slice's
- `npm run e2e`: Playwright. One spec per v1 chapter, and the v2 specs in `e2e/v2/`
- `npm run check`: types, both words files, the words audit, ids, unit tests, build, end-to-end tests
- `npm run words:v2`: regenerate the v2 words file from section 6 of the v2 handoff (`words:v2:check` to verify only)
- `npm run words:v2:audit`: check which v2 lines are word for word v1's (add `-- --list` to print the ones the owner reviews)
- `node scripts/words-from-handoff.mjs`: regenerate v1's words file (add `--check` to verify only)

## Style

- TypeScript, strict. Small files. No UI framework.
- v2 floor files hold beats and nothing else. Beat ids match the ids in section 6 of the v2 handoff, such as `f5_run`. A beat reads top to bottom like its script.
- No strings in floor files, and no numbers that the kernel owns.
- It should look drawn by hand. If a screen looks like a dashboard, remove boxes and labels and make the drawing bigger.
- If a beat can be followed with its words hidden, it is a beat. If it cannot, it is a slide.

## When unsure

Ask one specific question, write it under "Questions for the owner" in `docs/PROGRESS.md`, and wait. A wrong guess about the look or the script costs more than a pause.
