# Seven Floors: build handoff

**Working title:** *Seven Floors, a playable guide to how the world actually works.* Rename freely; the title lives in two words lines (`c0_title`, `c0_subtitle`).

This document is everything a coding agent needs to build the project from an empty folder. It is written to be followed in order. The owner is Ramiz. The agent is whoever is reading this in Antigravity or Claude Code.

**What is in the pack**

| File | What it is | Who edits it |
|---|---|---|
| `README.md` | One page for the owner: how to start. | Owner |
| `AGENTS.md` | Short always-on rules. Antigravity and Claude Code both load it at the start of a session. | Owner |
| `CLAUDE.md` | One line that imports `AGENTS.md`, for Claude Code set-ups that only read `CLAUDE.md`. | Nobody |
| `docs/HANDOFF.md` | This file: design, look, architecture, the full script, milestones. | Owner |
| `docs/PROGRESS.md` | The running log: what is done, what is next, open questions. | Agent |
| `docs/look-reference.html` | A small working sample of the look in section 4. Open it in a browser. | Nobody |
| `src/sim/kernel.ts` | Every simulation rule in the game, as pure functions. Tested. | Nobody, without changing the script too |
| `src/sim/kernel.test.ts` | The script's promises as 67 tests. | Same |
| `src/content/words.en.ts` | Every on-screen string, generated from section 6 of this file. | Generated |
| `scripts/words-from-handoff.mjs` | Regenerates the words file from section 6. | Nobody |

---

## 0. Read this first

1. **Build in milestone order (section 8). Stop at every gate.** The look is approved on a sketchbook page before any chapter is built.
2. **The kernel is the law.** All rules and numbers live in `src/sim/kernel.ts`. The UI animates what the kernel returns. Never re-implement a rule in a chapter file.
3. **The words file is the only place strings live.** No user-facing text in code. To change a line, edit section 6 here and run `node scripts/words-from-handoff.mjs`.
4. **Do first, read second.** Every beat has something to touch before its next button appears. The only exceptions are the title, beat 2.1 (which runs straight into its bet) and the quiet beat, 9.5.
5. **Everything is drawn in code.** No image files, no emoji, no icon fonts, no generated pictures. Sketchy shapes come from rough.js.
6. **Do not add facts.** Every claim in the script comes from the owner's long essay. If a line seems to need a new fact, write `TODO(owner)` and carry on.
7. **Small dependency list (section 5.1).** Ask before adding anything else.
8. **After each milestone:** run `npm run check`, update `docs/PROGRESS.md`, and show screenshots at 1280×800 and 390×844.

---

## 1. What we are making

A single-sitting, playable explanation of how the world works, about 40 minutes long, in the tradition of Nicky Case's *The Evolution of Trust*. The player makes one slice of toast from scratch. To do it they climb seven floors, and each floor exists only because the floor below runs into a problem:

1. **Stuff:** energy and a handful of materials.
2. **People:** who it is all for.
3. **Know-how:** recipes that pile up in the group.
4. **Work:** splitting the job among many hands.
5. **Coordination:** trust, money and banks between strangers.
6. **Rules and power:** someone who makes promises stick.
7. **Belief:** the reason anyone goes along with it.

Then the loop closes: belief is where wants come from, and wants send everyone back to floor 1.

The game teaches the skeleton. A 22,000-word essay by the owner holds the detail, and every chapter links to it. Nothing in the game should try to carry the whole essay.

**It has worked when** a player who has never read the essay can, afterwards, (a) say what each floor is for in a sentence, (b) place a news headline on a floor, and (c) explain why cheaper systems are more fragile.

**Not in scope for version 1:** accounts, a backend, multiplayer, analytics, translations (but keep it translatable: see 5.5), a level editor.

---

## 2. The pattern we are following

Measured from the public-domain source of *The Evolution of Trust*:

- About 3,400 words on screen in 233 small chunks. Most chunks are a sentence or two. Only 11 are longer than 60 words.
- Nine chapters, about 37 slides, roughly half an hour.
- One rule, taught by playing it. Three small simulations.
- A fixed rhythm, which we copy:
  1. A true story asks the question.
  2. The player acts within the first minute.
  3. The player **bets**, then watches, and the words react to their bet.
  4. The simulation scales up and something unexpected happens.
  5. The player is handed the **dial** that breaks the world.
  6. An optional sandbox.
  7. Three takeaways, one big line, and a return to the opening story.
  8. Footnotes hold the caveats.

**What we do not copy:** its art, characters, words or code. This project has its own cast, its own look and its own engine. Reading that source for patterns is fine.

Our script is about 4,200 words in 56 beats, labels included. No single string is longer than 45 words. If a beat ever needs more than that on screen at once, split it.

---

## 3. The design in one page

### 3.1 The spine: one slice of toast

The opening story is a man who spent nine months building a toaster from rocks. The question is how a £3.94 toaster can exist. The player's errand for the whole game is one slice of toast. A **toast meter** in the corner browns one step per floor, and the toast pops at the end of chapter 8.

### 3.2 The grammar: little people and the lines between them

Every chapter uses the same pieces: villagers ("peeps"), the lines between them, and small things that travel along the lines. Only the travelling thing changes.

| Chapter | What travels | Colour |
|---|---|---|
| 1 Stuff | sacks of wheat, heat | ochre |
| 2 People | (peeps themselves multiply) | coral |
| 3 Know-how | recipes (little lightbulbs) | yellow |
| 4 Work | half-made pins | blue |
| 5 Coordination | promises: goods one way, coins the other | green |
| 6 Rules and power | the take, fines | red |
| 7 Belief | going along, or not | violet |
| 8 Press play | shocks | ink |

### 3.3 Three verbs

Every chapter is built from the same three interactions, always in roughly this order:

- **DO:** do the thing by hand (tap, drag, hold).
- **BET:** choose an answer before the simulation runs. The next line reacts to the choice.
- **DIAL:** one slider or switch that changes the world, usually the one that breaks it.

Bets are stored and scored on the last screen ("You called 7 of 12").

### 3.4 The cast

Seven named villagers, one per floor. Each arrives when their floor does and stays on stage afterwards. In the words, a cast name is ink like everything else, with a thick wobbly underline in its floor colour.

| Token in words | Name | Prop | Floor colour |
|---|---|---|---|
| `{farmer}` | the Farmer | straw hat | ochre `#D9A441` |
| `{midwife}` | the Midwife | kerchief, bucket of clean water | coral `#E8735A` |
| `{tinkerer}` | the Tinkerer | goggles, lightbulb | yellow `#F2C230` |
| `{pinmaker}` | the Pin-maker | apron, one giant pin | blue `#4A90D9` |
| `{trader}` | the Trader | green visor, coin | green `#4FA36B` |
| `{bandit}` / `{sheriff}` | the Bandit, later the Sheriff | mask and club, later hat and star | red `#D9534F` |
| `{storyteller}` | the Storyteller | hood, speech scroll | violet `#8E6BBF` |

The Bandit and the Sheriff are the same villager, drawn 1.4 times bigger than the rest. He swaps the mask for a badge on stage.

### 3.5 The HUD

- **The building** (bottom centre): a tiny sketched seven-storey building. Floors are dashed outlines until their chapter is finished, then inked in their colour. The current floor wobbles. A lobby stands for chapter 0, the roof for chapter 8, a flag for chapter 9. Tapping any reached floor jumps to the start of that chapter. This is the chapter menu.
- **The player builds it.** Every floor's last beat ends the same way: a block labelled with the floor's name sits on the stage, and the player drags it (or taps it) onto the building. It lands with a thud, inks in, the building sways, and the toast meter browns one step. Only then does the next button appear. The beat notes call this "place the floor".
- **The toast meter** (top right): a slice of bread that browns one step per finished floor. Browning is soft-ink hatching that gets denser with each step, not a new colour.
- **Sound toggle** (top right), **footnotes link** and **long-version link** (top left, small).

### 3.6 Chapter map

| Ch | Title | Toys (kernel functions) | Bets | Minutes |
|---|---|---|---|---|
| 0 | The question | none | none | 2 |
| 1 | Stuff | `fieldLimit`, `harvest`, `crankWh` | 2 | 4 |
| 2 | People | `malthusRun`, `transitionStep` | 2 | 4 |
| 3 | Know-how | `recipesAfter`, `engineRun`, `knowledgeRun` | 1 | 5 |
| 4 | Work | `pinsPerDay`, `busyShare` | 1 | 3 |
| 5 | Coordination | `cheatHaulBySeason`, `coinRing`, `bankRun` | 2 | 6 |
| 6 | Rules and power | `banditRun`, `cheatHaul` with sheriff, `pondRun`, `pondTally` | 1 | 5 |
| 7 | Belief | `privateNumbers`, `cascade` | 2 | 4 |
| 8 | Press play | `engineRun`, `slackCascade`, `toastPrice` | 1 | 3 |
| 9 | Ending | `FLOOR_CARDS`, sandbox | none | 3 |

---

## 4. Look and feel

The target is a sketchbook: black wobbly outlines, flat marker fills that do not quite reach the edges, off-white paper, round friendly characters with dot eyes. It should look drawn by one person with two pens.

`docs/look-reference.html` is a small working sample of this section: the line, the peep, the seven cast members, a button, a dial, the building and the toast meter, drawn by rough.js from the numbers below, with line boil. Open it in a browser before you draw anything. It is a sample of the target and not code to keep. It loads rough.js and the font from a CDN so that it opens by itself; the real project bundles both.

### 4.1 Palette

| Role | Value |
|---|---|
| Paper (background) | `#FBF7EE` |
| Ink (lines, text) | `#2B2B2B` |
| Soft ink (secondary text, links between peeps) | `#8A857B` |
| Seven floor colours | as in 3.4 |

Rules: the seven colours appear only as fills on things that belong to that floor, and as the underline beneath a cast name. Text is always ink. Right and wrong are shown with a hand-drawn tick or cross in ink, never by colour alone. No gradients, no shadows, no blur.

### 4.2 Type

- One family: **Shantell Sans** (open licence, variable). Self-host it with the `@fontsource-variable/shantell-sans` package. Do not hotlink a font CDN.
- Its default weight is 300, which is too light. Set weights explicitly: body 500, emphasis 700, buttons 600.
- It has two unusual axes: Informality (`INFM`, 0 to 100) and Bounce (`BNCE`, −100 to 100). Use `INFM` 40 for body text, `INFM` 80 and `BNCE` 20 for titles and stamps. Import the package's `full.css`, which carries every axis.
- Sizes: top words 22px, bottom words 20px, buttons 20px, readouts 18px, small print 15px. On screens under 600px wide: 18, 17, 18, 16 and 15. Never below 15px. Line height 1.4.
- Fallback stack: `"Shantell Sans Variable", "Comic Neue", "Comic Sans MS", cursive`.
- Sentence case everywhere. Capitals only for floor names, the three stamps in 1.6, and the three takeaways in 9.3.

### 4.3 The line

All shapes are drawn with rough.js in SVG mode.

| Use | roughness | bowing | strokeWidth | fill |
|---|---|---|---|---|
| Peeps, props | 1.2 | 1 | 2.5 | solid paper, or floor colour with `fillStyle: 'hachure'`, `hachureGap: 5`, `fillWeight: 2` |
| Lines between peeps | 1.5 | 2 | 1.5, soft ink | none |
| Buttons, cards, bins | 1.0 | 0.8 | 2 | solid paper |
| Charts | 0.8 | 0.5 | 2.5 | none |

**Line boil.** Each shape is generated three times with three fixed seeds and the three versions are swapped every 140 ms. This makes everything shimmer like hand animation. Rules: pre-generate, never regenerate per frame; boil only what is on screen; stop when the tab is hidden; off entirely when the user prefers reduced motion.

**Two things the table does not show.** A hachure fill is see-through, so a coloured shape that overlaps another gets a solid paper copy of itself drawn underneath first. And the stage shrinks on a phone, so on screens under 600px wide draw stage lines 1.4 times heavier.

### 4.4 The peep

Drawn in a local box 48 wide by 60 tall, origin at the feet.

- **Body:** an egg shape, wider at the bottom, paper fill, ink outline.
- **Eyes:** two filled dots, 2.5 radius, set a little above centre. They blink every 3 to 6 seconds (squash to a line for 90 ms).
- **Mouth:** one short stroke. Flat when neutral, a curve up when happy, down when sad, a small circle when shocked.
- **Legs:** two short strokes. When walking, the body bobs 3 units.
- **Prop:** cast members wear their prop (3.4). Ordinary villagers have none, but vary slightly in width and height.
- **States:** idle (breathes: 3% taller and back, every 2 s), acting (quick squash and stretch), happy (hop), sad (droops, eyes lower), hungry (thinner, soft ink outline), gone (dashed outline, no eyes), lit (a small yellow bulb above the head), not going along (arms crossed: one stroke across the body; turns its back).
- **Crowds:** above 60 peeps, draw each as a 10-unit blob with two dots and no boil. Above 200, drop the eyes.
- **Starting point:** the body path and the eye, mouth and leg positions in `docs/look-reference.html`.

### 4.5 Props to draw

Field with ten rows; sack; fertilizer works with one pipe labelled "gas"; valve wheel; hand crank with a meter; toaster and its exploded parts (dots, strokes, coils); plate; two tall levers; lightbulb; hoe; pin; coin; deposit slip; bank with a vault door; half-built works; granary; club, mask, star badge; boat; fish; pond; clock face with one draggable hand; banknote; sorting cards; two bins; a slice of toast.

Each prop is one function in `src/draw/props.ts` returning an SVG group. Keep each under 40 lines. Simple reads better than detailed.

### 4.6 Controls

All controls are real HTML elements laid over or under the stage, styled to look drawn.

- **Next button:** a sketched rectangle with the label and an arrow. Wobbles on hover, squashes on press. Always bottom right of the words area.
- **Bet buttons:** two to four in a row (stacked on phones). After a choice, a hand-drawn circle appears around it and the others fade to soft ink. They cannot be changed afterwards.
- **Dial:** a drawn track with tick marks and a blob knob, backed by a real `<input type="range">` so keyboards and screen readers work. Dials have discrete stops.
- **Switch:** a drawn two-position toggle, backed by a checkbox.
- **Hold button:** fills while held; releasing pauses.
- **Card sort:** cards can be dragged, or tapped and then a bin tapped.
- Minimum touch target 44 by 44 CSS pixels. Tapping a peep selects the nearest peep within 40 stage units.

### 4.7 Motion

- Nothing moves linearly. Pops use ease-out-back with a little overshoot, 180 to 260 ms. Exits are 120 ms fades.
- Words rise 6px and fade in over 150 ms. Counters tick up over 600 to 900 ms and land exactly on the kernel's number.
- Things that travel along lines take 300 to 500 ms per hop.
- Cascades accelerate: 600 ms for the first step, shrinking to 60 ms.
- With reduced motion: no boil, no bobbing, no overshoot. Fades only. Counters jump to their final value.

### 4.8 Small things that make it feel alive

Build the peep with `lookAt(x, y)` and `react()` from the start so these are cheap to add. Most land in the polish milestone.

- Peeps' eyes follow the pointer or the last touch.
- A tapped peep does a small hop and blinks.
- Idle peeps fidget now and then: a glance sideways, a shuffle.
- Hovering or tapping a cast name in the words makes that peep wave.
- Numbers in the words pulse once when they change.
- Buttons wobble on hover and squash on press.
- The building sways when a floor lands. The toast meter gives off a curl of steam after each floor.
- When the toast pops, crumbs scatter and every peep on stage hops.

### 4.9 Sound

- Synthesised with ZzFX. No audio files.
- Named effects in `src/engine/sfx.ts`: `tap`, `pop`, `plink`, `thud`, `coin`, `whoosh`, `tick`, `sad`, `yay`, `stamp`, `crumble`, `ding`.
- Keep every effect under 250 ms and quiet (volume 0.25). The cascade plays `tick` at rising pitch.
- No music in version 1. No sound before the first tap. The toggle state persists. The quiet beats are silent.
- The owner will tune the sounds by ear (section 10). Start with sensible guesses.

### 4.10 Layout

- One centred column, max width 820px: **top words**, **stage**, **bottom words and controls**, **HUD**.
- The stage is one SVG with `viewBox="0 0 800 500"`, scaled to the column width. Words are HTML, never inside the SVG, so they reflow and can be translated.
- On screens under 600px wide: the stage is full width, bet buttons stack, the HUD building shrinks to seven dots plus the toast meter.
- No horizontal scrolling at any width from 360px up. A beat should fit a 390×844 phone without vertical scrolling. Where one cannot, let the page scroll rather than shrinking the stage or the type, and list the beat in `docs/PROGRESS.md`.

### 4.11 Accessibility

- Everything works with a keyboard: Tab to move, Enter or Space to act, arrow keys on dials.
- Words areas are `aria-live="polite"`. The stage has an `aria-label` that states the current situation in a sentence, updated when it changes. These sentences live in `src/content/aria.en.ts`, one or two per beat, written by you from the stage notes in section 6. They are the only text you write. They describe what is on stage and add no facts.
- Every tap-a-peep interaction also has a button that picks one for you.
- Contrast: ink on paper only for text.
- Honour `prefers-reduced-motion`.

---

## 5. Architecture

### 5.1 Stack

- **Vite + TypeScript**, strict mode, `noUncheckedIndexedAccess` on. No UI framework.
- **roughjs** for drawing.
- **zzfx** for sound.
- **@fontsource-variable/shantell-sans** for type.
- **vitest** for unit tests, **@playwright/test** for end-to-end tests.
- Animation: the Web Animations API and a small promise-based helper of your own (`tween`, `wait`, `sequence`). If you want an animation library, check its licence and ask first.
- Output is a static site in `dist/` that works on any static host with no rewrite rules. `/notes` and `/sketchbook` are separate entry pages (`notes/index.html`, `sketchbook/index.html`), and deep links use query strings.

### 5.2 Files

```
README.md                     provided; rewrite it for the finished site at M8
AGENTS.md                     provided
CLAUDE.md                     provided
docs/HANDOFF.md               provided
docs/look-reference.html      provided; the look to match
docs/PROGRESS.md              provided; you keep it up to date
index.html
scripts/words-from-handoff.mjs
src/main.ts
src/config.ts                 LONG_READ_URL and other owner settings
src/engine/slideshow.ts       slides, next, chapter jump
src/engine/stage.ts           the SVG root, layers, scaling
src/engine/words.ts           lookup, markup, placeholders
src/engine/tween.ts
src/engine/sfx.ts
src/engine/store.ts           bets, progress, settings (localStorage)
src/draw/sketch.ts            rough.js wrappers, line boil
src/draw/peep.ts
src/draw/props.ts
src/draw/lines.ts             links and things that travel on them
src/ui/                       button, bet, dial, switch, holdButton, cardSort, chart, hud
src/sim/kernel.ts             provided
src/sim/kernel.test.ts        provided
src/chapters/c0.ts ... c9.ts  slides only
src/content/words.en.ts       generated
src/content/notes.en.ts       footnotes (section 7)
src/content/aria.en.ts        stage descriptions for screen readers (4.11)
src/pages/sketchbook.ts       every component in every state
src/pages/notes.ts
src/styles/base.css
e2e/c0.spec.ts ... c9.spec.ts
```

### 5.3 Slides

A chapter is an array of slides. A slide is a plain object:

```ts
interface Slide {
  id: string;            // e.g. "c5_run": matches the beat id in section 6
  chapter: number;
  enter(ctx: Ctx): void | Promise<void>;
  exit?(ctx: Ctx): void;
}
```

`ctx` gives a slide everything it may touch: `stage` (add, get, remove named objects), `say.top(id, vars?)`, `say.bottom(id, vars?)`, `ui.next(id)`, `ui.bet(...)`, `ui.dial(...)`, `ui.toggle(...)`, `store`, `sfx`, `tween`, `kernel`, and `next()`.

Rules:

- Objects added to the stage stay until a slide removes them or the chapter ends. This is what lets the village persist across beats.
- The first slide of every chapter builds its whole scene from nothing, using only `store`. Any chapter must work when opened directly.
- A slide never contains a number that also exists in the kernel, and never contains a string.
- A slide's `enter` finishes by putting at least one control on screen. A player can never be stuck.

### 5.4 The kernel

`src/sim/kernel.ts` is provided and tested. Read its header comment. Its contract:

- Pure functions, no DOM, no timers, no `Math.random`. Same inputs, same outputs.
- Where a toy has "random" behaviour, the seed is fixed in the kernel and was chosen so the dial tells a clean story. The tests pin the exact readouts.
- If the UI needs something the kernel does not return, add a function and a test to the kernel. Do not compute it in a chapter.
- The tests were last run with vitest 5.1 and TypeScript 7.0, under `strict`, `noUncheckedIndexedAccess` and the other checks in Vite's default `tsconfig.json`.

### 5.5 Words

- `src/content/words.en.ts` exports one object: id to string. It is generated; do not edit it by hand.
- Markup inside strings: `*bold*`; `[name]` for a value filled in at run time; `{farmer}` and the other cast tokens, each replaced by its `cast_…` string with the underline from 3.4.
- `words.ts` turns a string into DOM nodes. It must not use `innerHTML` with unescaped values.
- A build-time check fails if any id used in code is missing from the file, or any id in the file is never used. Ids built at run time (`c4_step_` plus a number, for example) count as used when their prefix appears in code.
- Because every string is in one file keyed by id, a translation is one new file.

### 5.6 Store

`localStorage` under one key, versioned: current slide id, furthest chapter reached, each bet's choice, each free choice, sound on or off. On load, if progress exists, the title screen offers "pick up where you left off".

### 5.7 Debugging and deep links

Build these in milestone 0. They make every later check possible.

- `?slide=c5_run` opens any slide directly (its chapter builds itself first).
- `?debug` shows the slide id, the last kernel call and its result.
- `?mute`, `?reduce-motion`, `?fast` (animations 10 times faster, for tests).
- In development, `window.__game` exposes `{ slideId, store, lastKernelResult }`.
- Every control has a `data-testid`: `next`, `bet-<option>`, `dial-<name>`, `toggle-<name>`, `hold-<name>`, `stage`.

### 5.8 Tests

- `npm run test`: vitest. The provided kernel tests must always pass.
- `npm run e2e`: Playwright with `?fast`. One spec per chapter: play through, make each bet, move each dial, and assert the readouts named in section 6 (they are the same numbers the kernel tests pin).
- `npm run check`: type-check, `node scripts/words-from-handoff.mjs --check`, the unused-id check, unit tests, end-to-end tests.

---

## 6. The script

Every beat below has an id, a stage description, its words, what the player does, and where it goes next. Words lines are in the form `id`, then the text. Everything between the two markers is read by the generator, so keep the format.

Conventions:

- `…_top` and `…_bottom` are the two words areas. `…_after` replaces the bottom words once the beat's action is done.
- `…_q` is a bet question, `…_o_<x>` its options, `…_r_<x>` the reaction to option x.
- `…_btn` is the next button. It appears only when the beat's action is complete.
- A bet's reaction line shows as soon as the player chooses, before the simulation runs. It teases; it never gives the answer away.
- Where a dial beat does not say when it is complete, it is complete once the dial has been to its last stop.
- Whole numbers of 1,000 and over are shown with commas (48,000). Decimal places are as the beat note says.
- **Right answers to bets are marked ✔ in the beat notes, never in the words.**
- "Place the floor" means the shared ending described in 3.5. Its hint is `ui_place_floor`.

<!-- WORDS:START -->

### Chapter 0: the question

#### 0.1 Title `c0_title`

Stage: a dozen peeps wander a paper field. Faint lines flicker between them as they pass. In the middle a small toaster pops a slice every few seconds. Tapping the toaster pops a slice at once, and a tapped peep hops. The button is there from the start.

- `c0_title` — SEVEN FLOORS
- `c0_subtitle` — a playable guide to how the world actually works
- `c0_meta` — playing time: about 40 minutes
- `c0_title_btn` — let's make breakfast →
- `c0_continue_btn` — pick up where you left off →

#### 0.2 The toaster `c0_story`

Stage: one cheap toaster, centre. DO: tap it three times. On the third tap it bursts into its parts, which drift outward and settle. Two counters run up to 400 and 100.

- `c0_story_top` — In 2009, a design student named Thomas Thwaites decided to build a toaster from scratch. Not from parts. *From rocks.*
- `c0_story_bottom` — First he took apart the cheapest toaster he could find: £3.94. (tap it)
- `c0_story_count` — [parts] parts · about [materials] materials
- `c0_story_after` — More than 400 parts, made from around 100 different materials.
- `c0_story_btn` — so he tried to make his own →

#### 0.3 The attempt `c0_try`

Stage: a lumpy, melted-looking toaster with a plug. DO: press the button. A real five-second countdown runs while the toaster glows, then it slumps with a puff.

- `c0_try_top` — He smelted iron ore in a microwave. He cooked up plastic. Nine months and over £1,000 later, he had something that looked like a melted cake.
- `c0_try_bottom` — He plugged it in.
- `c0_try_do` — plug it in
- `c0_try_after` — It ran for about five seconds. Then it destroyed itself.
- `c0_try_btn` — …huh →

#### 0.4 The question `c0_q`

Stage: the dead toaster shrinks to a corner, leaving an empty lot with a small sign. DO: tap the lot. Seven dashed floors sketch themselves one above another, then shrink into the HUD beside an untoasted slice. `c0_q_mid` and `c0_q_bottom` appear after the tap.

- `c0_q_top` — No single human being knows how to make a toaster. So how can you buy one for £3.94?
- `c0_q_do` — (tap the empty lot)
- `c0_q_mid` — The answer is a building with seven floors. Each floor only exists because the floor below it runs into a problem.
- `c0_q_bottom` — Let's climb it by making the simplest breakfast there is.
- `c0_q_btn` — one slice of toast →

### Chapter 1: stuff

Kernel: `fieldLimit`, `harvest`, `crankWh`, `crankMinutesForToast`.

#### 1.1 The field `c1_field`

Stage: the Farmer beside a field of ten rows. A limit bar stands beside the field. DO: each tap on the field harvests one sack and fills one notch of the bar. At 10 the plants droop and further taps only thud. When the limit is hit, `c1_field_limit` replaces the bottom words and the bet in 1.2 appears below it.

- `c1_field_top` — *FLOOR 1: STUFF.* You want toast. Toast needs wheat.
- `c1_field_bottom` — This is {farmer}. Help her work the field. (tap the field)
- `c1_field_count` — [sacks] of [limit] sacks
- `c1_field_limit` — That's all the soil will give. Plants need nitrogen. The air is 78% nitrogen, but it's locked up tight and plants can't use it.

#### 1.2 Bet: work harder `c1_work`

BET. ✔ none. After the reaction the field stays tappable and a counter of wasted taps appears.

- `c1_work_q` — Say you work twice as hard next season. How much more wheat do you get?
- `c1_work_o_twice` — twice as much
- `c1_work_o_bit` — a bit more
- `c1_work_o_none` — none
- `c1_work_r_twice` — Sadly, no.
- `c1_work_r_bit` — Reasonable! Also no.
- `c1_work_r_none` — Exactly.
- `c1_work_after` — A hard limit doesn't care how hard you work. (Go on, keep tapping.)
- `c1_work_wasted` — wasted taps: [n]
- `c1_work_btn` — so what moved it? →

#### 1.3 The recipe `c1_recipe`

Stage: same field. DO: press the button. A small works pops up beside the field with a pipe labelled "gas". The limit bar stretches from 10 to 40 and the field turns lush. A hold button then harvests quickly up to 40.

- `c1_recipe_top` — For most of history the fixes were manure, beans, and bird poop shipped across oceans. Then, in 1909, a chemist got air and hydrogen to combine into ammonia. Fertilizer, from thin air.
- `c1_recipe_bottom` — Try the recipe.
- `c1_recipe_do` — use the recipe
- `c1_recipe_hold` — hold to harvest
- `c1_recipe_after` — Fertilizer made this way now grows the food for roughly half of everyone alive.
- `c1_recipe_btn` — what's the catch? →

#### 1.4 Dial: the valve `c1_valve`

DIAL: a valve wheel on the gas pipe, five stops from 100% to 0%. The limit follows `fieldLimit(true, gas)`: 40, 33, 25, 18, 10. Sacks above the limit crumble. `c1_valve_after` appears once the valve is at 25% or lower.

- `c1_valve_top` — The hydrogen comes from natural gas. So a good share of the protein in your body was, a few steps back, fossil gas.
- `c1_valve_bottom` — Turn the valve.
- `c1_valve_label` — gas
- `c1_valve_readout` — this field can feed [n]
- `c1_valve_after` — One invention moved the limit. It also created a brand-new dependency.
- `c1_valve_btn` — and toast needs one more thing →

#### 1.5 Bet, then the crank `c1_crank`

BET first. ✔ 25 minutes. Then the stage shows a hand crank wired to a toaster with a meter. DO: drag in circles on the crank, or press the mash button. Cranking adds energy at 100 watts while the player keeps moving. After ten seconds of cranking `c1_crank_ten` appears with the diesel button. Pressing it fills the meter at once and the toaster glows.

- `c1_crank_q` — Heat. Browning one slice takes about 40 watt-hours. Say you make that yourself, on a hand crank. How long do you crank?
- `c1_crank_o_30s` — 30 seconds
- `c1_crank_o_3m` — 3 minutes
- `c1_crank_o_25m` — 25 minutes
- `c1_crank_r_30s` — If only.
- `c1_crank_r_3m` — Closer. Still no.
- `c1_crank_r_25m` — Yep. Sorry.
- `c1_crank_do` — Crank it. (drag in circles, or mash the button)
- `c1_crank_mash` — crank
- `c1_crank_meter` — [wh] of 42 watt-hours
- `c1_crank_ten` — Ten seconds of hard cranking: about a quarter of a watt-hour. Only 25 minutes to go.
- `c1_crank_diesel` — burn a spoonful of diesel instead
- `c1_crank_after` — A litre of fuel does roughly the work of a week of strong human muscle. To a first approximation, that's what changed after 1800. *Wealth is energy put to work.*
- `c1_crank_btn` — so that's floor 1 →

#### 1.6 Floor 1 done `c1_wrap`

Stage: a rubber stamp and an ink pad. DO: tap three times; each tap thumps one line onto the page. Then place the floor.

- `c1_wrap_top` — Three things just happened. You'll see them again and again:
- `c1_wrap_1` — 1. There was a *HARD LIMIT*.
- `c1_wrap_2` — 2. *ONE INVENTION* moved it.
- `c1_wrap_3` — 3. The fix created a *NEW DEPENDENCY*.
- `c1_wrap_bottom` — So that's the stuff. But stuff doesn't want anything. A sack of wheat has no plans.
- `c1_wrap_btn` — who is all this for? →

### Chapter 2: people

Kernel: `malthusRun`, `foodPerHead`, `transitionStep`, `transitionGap`.

#### 2.1 Meet the village `c2_meet`

Stage: ten peeps beside the lush field. Above the village, one big plate piled four high. The plate readout shows `foodPerHead` to one decimal. This beat has no button of its own: after two seconds the bet in 2.2 appears under the plate.

- `c2_meet_top` — *FLOOR 2: PEOPLE.* Meet the village: ten people, and a field that now grows four times what it used to.
- `c2_meet_bottom` — The plate shows how well each villager eats. Right now: four times what they need.
- `c2_plate` — food per head: [x]×

#### 2.2 Bet: seven generations `c2_malthus`

BET. ✔ back where they started. Then the simulation plays one generation per second using `malthusRun(10, 40, 7)`: 10, 15, 23, 31, 35, 38, 39, 40 villagers. New peeps pop out small and grow. The plate shrinks: 4.0, 2.7, 1.7, 1.3, 1.1, 1.1, 1.0, 1.0.

- `c2_malthus_q` — Give it seven generations. How well will each villager eat then?
- `c2_malthus_o_four` — four times, like now
- `c2_malthus_o_twice` — about twice
- `c2_malthus_o_same` — back where they started
- `c2_malthus_r_four` — That's the dream. Watch.
- `c2_malthus_r_twice` — A sensible middle. Watch.
- `c2_malthus_r_same` — Grim. Watch.
- `c2_malthus_gen` — generation [n] · [pop] villagers
- `c2_malthus_after` — More food meant more surviving children, who ate the surplus. Back to square one, with more squares.
- `c2_malthus_after2` — For nearly all of history this was the rule. A farmer in 1700 lived a lot like a farmer in Roman times.
- `c2_malthus_btn` — then something new happened →

#### 2.3 Do: the two levers `c2_levers`

Stage: two tall levers, both up (high), with the 40 villagers between them. The Midwife arrives carrying a bucket and stands by the DEATHS lever. DO: pull DEATHS down. From then on a generation passes every 1.5 seconds and the village grows by `transitionStep(pop, 'high', 'low')`: 52, 68, 88, 114, 149, 193, 251, 326. The view zooms out as the crowd grows. After two generations the BIRTHS lever unlocks. DO: pull BIRTHS down at any time; growth stops. If the player has not pulled it after eight generations it pulls itself and `c2_levers_auto` shows. The result line uses the number of generations waited and `transitionGap` to one decimal.

- `c2_levers_top` — Two levers run a population: *BIRTHS* and *DEATHS*. For most of history both were stuck on high.
- `c2_levers_bottom` — {midwife} brings clean water, vaccines and more food. Pull DEATHS down.
- `c2_levers_label_births` — births
- `c2_levers_label_deaths` — deaths
- `c2_levers_growing` — [pop] villagers · growing 30% a generation
- `c2_levers_wait` — Births stay high for a generation or two. Pull BIRTHS down whenever you like.
- `c2_levers_auto` — Births fall by themselves in the end: kids survive, girls go to school, families move to cities.
- `c2_levers_result` — You waited [n] generations. The village is [k] times bigger.
- `c2_levers_after` — The population explodes in the gap between the two levers. That gap is the whole reason we went from 1 billion people in 1800 to 8 billion in 2022.
- `c2_levers_btn` — wait, how did the food keep up? →

#### 2.4 Bet: the bomb `c2_bomb`

Stage: the crowd, with a population curve drawn above it. BET. ✔ no.

- `c2_bomb_q` — Good question. In 1968 the biologist Paul Ehrlich looked at a curve like this one and predicted hundreds of millions would starve in the 1970s. Was he right?
- `c2_bomb_o_yes` — yes
- `c2_bomb_o_no` — no
- `c2_bomb_r_yes` — He wasn't.
- `c2_bomb_r_no` — Correct.
- `c2_bomb_after` — Two things proved him wrong. Births fell faster than anyone forecast. And a plant breeder named Norman Borlaug had bred a new wheat. India's wheat harvest roughly doubled within a few years.
- `c2_bomb_after2` — People are mouths. They're also *minds*.
- `c2_bomb_btn` — …minds? →

#### 2.5 Floor 2 done `c2_wrap`

Stage: the camera pulls in on one villager standing alone beside a pile of sacks. Place the floor.

- `c2_wrap_top` — People are both the point of the building and its main resource.
- `c2_wrap_bottom` — Here's the awkward part. Drop any one of them next to that pile of stuff, alone, and they're dead within a month.
- `c2_wrap_btn` — so how does anyone know what to do? →

### Chapter 3: know-how

Kernel: `recipesAfter`, `engineRun`, `takeoffSeason`, `knowledgeRun`, `KNOWLEDGE_LEVELS`.

#### 3.1 Alone at the creek `c3_alone`

Stage: one peep with a pack, a creek, a fern, a full sack. A strength bar with three notches. DO: three options. Whichever the player picks, the peep eats, the stomach fills, and the strength bar loses a notch; the reactions are shown in order (`r_1`, then `r_2`, then `r_3`) regardless of which option was chosen. After the second attempt a fourth option appears. Choosing it brings a second peep on stage who shows the three steps as three small drawings.

- `c3_alone_top` — *FLOOR 3: KNOW-HOW.* The 1860s. You're on a famous, well-funded expedition across Australia, stranded at a creek where the Yandruwandha people have lived comfortably for thousands of years.
- `c3_alone_bottom` — They make bread from the seeds of a fern. You've gathered a sackful. How do you prepare it?
- `c3_alone_o_bake` — grind it and bake it
- `c3_alone_o_boil` — boil it into porridge
- `c3_alone_o_raw` — eat it as it is
- `c3_alone_r_1` — You eat your fill. And you get weaker.
- `c3_alone_r_2` — A full stomach again. Weaker again.
- `c3_alone_r_3` — Same.
- `c3_alone_o_ask` — ask someone who knows
- `c3_alone_r_ask` — Wash it. Grind it wet. Bake it in ash. Skip a step and it destroys the vitamin B1 in your body.
- `c3_alone_after` — Nobody alive had worked that out. It had been handed down. Two of the explorers starved on full stomachs. The one who lived was taken in by the Yandruwandha.
- `c3_alone_after2` — Humans didn't take over the planet because individuals are smart. A lone human is a fairly useless ape. We took over because know-how *piles up in the group*.
- `c3_alone_btn` — watch it pile up →

#### 3.2 Do: hoe and recipe `c3_copy`

Stage: twelve peeps in a ring with lines to their neighbours. The Tinkerer has a hoe and a lit bulb. DO 1: drag the hoe to a neighbour. The Tinkerer's hands are now empty and she looks sad. DO 2: tap a neighbour: a second bulb appears and the Tinkerer keeps hers. After three taps a button offers to let it spread, and bulbs light around the ring along the lines.

- `c3_copy_top` — Back in the village, {tinkerer} has worked out a better way to rotate crops. That's a recipe.
- `c3_copy_bottom` — First, hand her hoe to a neighbour. (drag the hoe)
- `c3_copy_hoe` — An ingredient gets used up. If I'm using the hoe, you can't.
- `c3_copy_bottom2` — Now share her recipe. (tap a neighbour)
- `c3_copy_spread` — let it spread
- `c3_copy_count` — know the recipe: [n] of 12 · cost of copying: 0
- `c3_copy_after` — A recipe doesn't get used up. Once it's known, everyone can use it at once, forever, at no extra cost.
- `c3_copy_btn` — so more people means…? →

#### 3.3 Bet: three villages `c3_size`

Stage: three panels holding 10, 100 and 1,000 dots. BET. ✔ the village of 1,000. Then fifty seasons play in five seconds. Bulbs pop at random moments, far more often in the big panel, and each new bulb ripples across its whole panel. Final counts come from `recipesAfter(n, 50)`: 1, 10, 100.

- `c3_size_q` — Say every villager has a tiny chance each season of stumbling on a new recipe. Three villages: 10 people, 100 people, 1,000 people. After 50 seasons, where does a villager have the most recipes to use?
- `c3_size_o_small` — the village of 10
- `c3_size_o_big` — the village of 1,000
- `c3_size_o_same` — same everywhere
- `c3_size_r_small` — Cosy. But no.
- `c3_size_r_big` — Yes!
- `c3_size_r_same` — Each person's luck is the same. But watch.
- `c3_size_result` — recipes each villager can use: [a] · [b] · [c]
- `c3_size_after` — More people means more ideas, and every idea gets shared. Malthus saw the mouths. He missed the minds.
- `c3_size_btn` — put the two together →

#### 3.4 Do: hold to run `c3_stick`

Stage: an empty chart. The y axis is `perHead` from `engineRun()`. DO: hold the button. Time runs quickly through the flat part and slows at the bend: about four seconds of holding to reach `takeoffSeason(run, 1.5)`, then about four more for the climb. While flat, `c3_stick_flat` shows. When the line passes 1.5 the chart shakes slightly; when it leaves the top of the frame the axis rescales. A small dot count shows the population.

- `c3_stick_top` — Each recipe lets the field feed a few more people. More people find more recipes.
- `c3_stick_hold` — hold to run time
- `c3_stick_flat` — …nothing… still nothing… (keep holding)
- `c3_stick_axis` — what one villager gets
- `c3_stick_after` — For thousands of years the pile grew so slowly that nobody noticed in their own lifetime. Then, around 1800, it started growing faster than the mouths. Income per person has risen more than tenfold since.
- `c3_stick_btn` — can the pile shrink? →

#### 3.5 Dial: cut the lines `c3_loss`

Stage: thirty peeps in a ring, each linked to the three on either side, ten recipe bulbs spread among them. DIAL: lines kept, at the five `KNOWLEDGE_LEVELS`: 100, 50, 25, 10, 0 percent. Moving the dial erases lines. DO: press run. Sixty seasons play in six seconds from `knowledgeRun({ connectivity })`: peeps fade and are replaced by blank newcomers, bulbs hop along surviving lines, isolated bulbs go dark for good. Readout at the end (the last entry of `alive`), by level: 10, 10, 6, 1, 0. `c3_loss_after` shows once any run ends with 6 or fewer.

- `c3_loss_top` — Know-how lives in the lines between people. People don't last, and every newcomer has to learn it from somebody.
- `c3_loss_bottom` — Cut some lines. Run sixty seasons.
- `c3_loss_dial` — lines kept: [n]%
- `c3_loss_run` — run 60 seasons
- `c3_loss_readout` — recipes still known: [n] of 10
- `c3_loss_after` — Knowledge is hard to get, slow to spread, and possible to lose. The Royal Navy once had the cure for scurvy. Then it lost it.
- `c3_loss_btn` — one last problem →

#### 3.6 Floor 3 done `c3_wrap`

Stage: one peep with five small slots above the head. Bulbs rain down. Five fit; the rest bounce off and pile up. Beside it, a toaster outline lists the kinds of recipe it needs as small icons. Place the floor.

- `c3_wrap_top` — The village now knows hundreds of recipes. One head can hold a handful.
- `c3_wrap_bottom` — Nobody holds enough know-how to make even a toaster.
- `c3_wrap_btn` — so how does anything get made? →

### Chapter 4: work

Kernel: `PINS`, `pinsPerDay`, `busyShare`.

#### 4.1 Do: one pin, alone `c4_alone`

Stage: the Pin-maker at a bench, nine empty stools beside her. Eighteen small notches above. DO: eighteen taps, one step each. The caption names the step where a name exists.

- `c4_alone_top` — *FLOOR 4: WORK.* A toaster has more than 400 parts. Start smaller.
- `c4_alone_bottom` — Help {pinmaker} make one pin, alone. It takes about eighteen steps. (tap, tap, tap…)
- `c4_alone_do` — do the next step
- `c4_alone_step` — step [n] of 18
- `c4_step_1` — draw the wire
- `c4_step_2` — straighten it
- `c4_step_3` — cut it
- `c4_step_4` — sharpen the point
- `c4_step_5` — grind the top
- `c4_step_6` — make the head
- `c4_step_9` — fit the head
- `c4_step_17` — whiten the pins
- `c4_step_18` — put them in paper
- `c4_alone_count` — pins made: [n]
- `c4_alone_after` — One pin. Adam Smith reckoned a man working alone could barely make one a day.
- `c4_alone_btn` — now split the work →

Steps 6, 7 and 8 all show `c4_step_6`. Steps 10 to 16 show only the step number.

#### 4.2 Bet: ten people `c4_split`

Stage: nine more peeps take the stools. BET. ✔ 48,000. Then pins stream along the line of ten, hand to hand, and the counter runs up to `pinsPerDay(10, true)`.

- `c4_split_q` — Ten people split those eighteen steps. One draws the wire, one cuts it, one sharpens the point, one fits the head… How many pins do the ten make in a day, together?
- `c4_split_o_10` — 10
- `c4_split_o_100` — 100
- `c4_split_o_1000` — 1,000
- `c4_split_o_48000` — 48,000
- `c4_split_r_10` — That's ten people each working alone. Splitting the steps does far more.
- `c4_split_r_100` — Ten times better than alone is a fair guess. It's far too low.
- `c4_split_r_1000` — A hundred times better is a bold guess. Still far too low.
- `c4_split_r_48000` — Right. Most people guess far lower.
- `c4_split_count` — [n] pins a day
- `c4_split_after` — Some 48,000 pins a day. About 4,800 each. Practice at one task, no time lost switching, and tools built for a single step.
- `c4_split_btn` — but who buys 48,000 pins? →

#### 4.3 Dial: the market `c4_market`

DIAL: pins wanted a day, eight stops: 100, 500, 1,000, 5,000, 10,000, 25,000, 48,000, 100,000. The readout is `busyShare` as a percentage, with one decimal below 10 and none above: 0.2, 1.0, 2.1, 10, 21, 52, then "all day" for the last two. Below 48,000 the peeps doze between pins and a small village is drawn behind them; at 48,000 and above the background becomes a map with roads. `c4_market_village` shows below 48,000; `c4_market_nation` is added at 48,000 and above. `c4_market_after` and the next button appear once the dial has reached 48,000.

- `c4_market_top` — Splitting the work only pays if somebody wants that many pins.
- `c4_market_dial` — pins wanted a day: [n]
- `c4_market_busy` — your ten specialists are busy [p]% of the day
- `c4_market_busy_full` — your ten specialists are busy all day
- `c4_market_village` — A village can't keep a full-time pin-head-fitter busy.
- `c4_market_nation` — A nation can.
- `c4_market_after` — So anything that makes the market bigger (a road, a container ship, a payment app, a shared language) lets work be split finer. And that makes everybody richer.
- `c4_market_btn` — what's the catch? →

#### 4.4 Do: send one home `c4_break`

DO: tap any of the ten. That peep walks off and its stool is empty. The pins pile up at the gap and the counter drops to `pinsPerDay(9, true)`, which is 0.

- `c4_break_top` — One more thing. (tap anyone to send them home)
- `c4_break_pick` — send someone home
- `c4_break_count` — 0 pins today
- `c4_break_after` — The whole line stops. Working alone, a missing neighbour cost you nothing.
- `c4_break_after2` — Every step of specialization adds dependency. The system gets richer and more fragile *together*.
- `c4_break_btn` — now do that 400 times →

#### 4.5 Floor 4 done `c4_web`

Stage: the camera pulls back. The line of ten becomes one strand in a web of hundreds of dots and lines across a simple map. Parts fly inward along the lines and assemble into a toaster at the centre. Place the floor.

- `c4_web_top` — Do that for 400 parts and 100 materials, and you get a toaster.
- `c4_web_bottom` — Your breakfast now depends on thousands of strangers each doing their bit.
- `c4_web_btn` — why on earth would they? →

### Chapter 5: coordination

Kernel: `TRADE`, `honestHaul`, `cheatHaulBySeason`, `cheatHaul`, `coinRing`, `bankRun`.

#### 5.1 Choice: the stranger `c5_stranger`

Stage: your peep holding a sack, a stranger holding nothing. Free choice (not scored). Trade: the stranger takes the sack and strolls off screen. Keep: both stand there; a faint toaster above your head fades.

- `c5_stranger_top` — *FLOOR 5: COORDINATION.* A stranger offers you pins tomorrow for your wheat today.
- `c5_stranger_q` — Hand it over?
- `c5_stranger_o_trade` — trade
- `c5_stranger_o_keep` — keep your wheat
- `c5_stranger_r_trade` — They kept the wheat. Why wouldn't they? You'll never see them again.
- `c5_stranger_r_keep` — Sensible. Also: no pins, no toaster, no toast.
- `c5_stranger_after` — Using a market isn't free. You have to find the right person, agree on terms, and make sure they keep their word. The last one is the hard part.
- `c5_stranger_btn` — fix one: gossip →

#### 5.2 Bet: the village cheat `c5_cheat`

Stage: thirty peeps in a ring, all linked. One wears a sly grin. BET. ✔ an honest villager. Then ten seasons play. Season 1: the cheat takes 3 from a victim, who turns and gossip lines flash from the victim to everyone. Seasons 2 to 10: every villager the cheat approaches turns their back. Two running totals from `cheatHaulBySeason(30)` and `honestHaul()`: 3 and 20.

- `c5_cheat_q` — In a village of 30, everybody knows everybody. An honest trade earns each side 2. One villager cheats on every trade and grabs 3. After ten seasons, who's richer?
- `c5_cheat_o_cheat` — the cheat
- `c5_cheat_o_honest` — an honest villager
- `c5_cheat_r_cheat` — Let's see.
- `c5_cheat_r_honest` — Let's see.
- `c5_cheat_season` — season [n]
- `c5_cheat_result` — The cheat: [a]. An honest villager: [b].
- `c5_cheat_after` — Cheat once, lose a lifetime of business. In the 11th century, traders worked the whole Mediterranean this way, on letters and gossip.
- `c5_cheat_btn` — so why isn't that enough? →

#### 5.3 Dial: grow the town `c5_town`

DIAL: town size, five stops: 30, 150, 1,000, 10,000, 1,000,000. The ring becomes a crowd of dots; a soft circle around the last victim shows how far gossip reaches (150 dots). Two bars: the cheat's ten-season haul, `Math.round(cheatHaul(n))`: 3, 3, 16, 28, 30; and the honest 20. When the cheat's bar passes the honest one the cheat puts on a top hat and `c5_town_wins` shows. `c5_town_after` and the next button follow two seconds later.

- `c5_town_top` — Gossip has a reach. A person can keep track of roughly 150 others.
- `c5_town_bottom` — Grow the town.
- `c5_town_dial` — a town of [n]
- `c5_town_bars` — cheat: [a] · honest: [b]
- `c5_town_wins` — Past a certain size there's always a fresh stranger who hasn't heard. Reputation only works where the gossip can reach.
- `c5_town_after` — Everything past 150 people is an invention. Here come two of the big ones.
- `c5_town_btn` — invention: money →

#### 5.4 Do, bet, do: the ring `c5_ring`

Stage: six strangers in a ring. Each holds one good and has a thought bubble showing the next one's good. DO: tap two neighbours to try a swap; it fails with a speech bubble. After two failed tries the BET appears. ✔ 1. Then DO: drop the coin. It hops round the ring following `coinRing(6).trades`; at each hop one good moves the other way and one thought bubble is satisfied.

- `c5_ring_top` — Six strangers stand in a ring. Each makes one thing and wants what the next one makes.
- `c5_ring_bottom` — Try a swap. (tap two neighbours)
- `c5_ring_good_1` — wheat
- `c5_ring_good_2` — flour
- `c5_ring_good_3` — bread
- `c5_ring_good_4` — pins
- `c5_ring_good_5` — cloth
- `c5_ring_good_6` — pots
- `c5_ring_fail` — "I don't want your [have]. I want [want]."
- `c5_ring_q` — How many coins does this ring need for everyone to get what they want?
- `c5_ring_o_6` — 6
- `c5_ring_o_3` — 3
- `c5_ring_o_1` — 1
- `c5_ring_r_6` — One each seems fair. Watch.
- `c5_ring_r_3` — Half? Watch.
- `c5_ring_r_1` — Bold. Watch.
- `c5_ring_do` — drop in one coin
- `c5_ring_result` — One coin. Six trades. And it's back where it started.
- `c5_ring_after` — The coin was never the point. It's a way of saying "this person gave something and is owed something back" without anybody needing to know them. *Money is trust you can hand to someone else.*
- `c5_ring_btn` — invention: the bank →

#### 5.5 The bank `c5_bank`

Stage: the Trader behind a counter with an open vault, twenty villagers each holding a coin. DO 1: tap the villagers. They walk up in turn and swap a coin for a slip; twenty coins sit in the vault. DO 2: tap the vault. Eighteen coins roll out the back and become bricks in a half-built toaster works. Two stay.

- `c5_bank_top` — Twenty villagers leave a coin each with {trader}. (tap the villagers)
- `c5_bank_lend` — She keeps 2 in the vault and lends the other 18 to build the toaster works. (tap the vault)
- `c5_bank_bottom` — Her promise: anyone can have their coin back at any time. It holds as long as not everyone asks at once.
- `c5_bank_btn` — then a rumour starts →

#### 5.6 Choice: the run `c5_run`

Free choice (not scored). The result comes from `bankRun({ playerJoins })`. One nervous villager walks to the counter. If the player gets in line they stand second. Then villagers join one at a time in `queue` order, each with a small speech bubble, faster and faster. The vault pays the first two (`paid`). The third finds it empty, the shutter drops and the works stop being built. Everyone in `unpaid` drops their slip.

- `c5_run_top` — Somebody says the bank is in trouble. It isn't. One nervous villager walks to the counter anyway.
- `c5_run_q` — You have a coin in there. What do you do?
- `c5_run_o_line` — get in line, now
- `c5_run_o_leave` — leave it, the bank is fine
- `c5_run_bubble` — "if she's going…"
- `c5_run_closed` — CLOSED
- `c5_run_r_line` — You got your coin. You also helped kill a healthy bank.
- `c5_run_r_leave` — You did the sensible thing, and lost your coin.
- `c5_run_after` — If everybody believes everybody else is about to withdraw, withdrawing first is the smart move. The belief makes itself true.
- `c5_run_btn` — patch it →

#### 5.7 Dial: two patches `c5_patch`

Stage: the bank reset to before the rumour. DIAL: two switches, one at a time. DO: replay. With the lender on (`bankRun({ playerJoins: false, lender: true })`), a cart refills the vault, five villagers are paid, and the line melts away. With insurance on, the nervous villager is paid and nobody else moves. The next button appears once both have been tried.

- `c5_patch_top` — Two famous patches. Flip one and replay the rumour.
- `c5_patch_lender` — a lender of last resort
- `c5_patch_insurance` — deposit insurance
- `c5_patch_replay` — replay the rumour
- `c5_patch_r_lender` — A bigger bank lends to healthy banks in a panic. The line melts away. Side effect: banks start expecting to be rescued.
- `c5_patch_r_insurance` — Savers are guaranteed their coin, so nobody bothers to queue. Side effect: savers stop watching their bank.
- `c5_patch_after` — Most financial regulation is a stack of patches on this one flaw, each fixing the side effect of the last. That's scar tissue. It isn't stupidity.
- `c5_patch_btn` — there's one word under all of this →

#### 5.8 Floor 5 done `c5_wrap`

Stage: a coin, a slip, a brick and a contract float in a row; a thin line links each to a pair of peeps. Place the floor.

- `c5_wrap_top` — *Promise.* A coin, a deposit, a loan, a contract: all promises between strangers.
- `c5_wrap_bottom` — And every one of them quietly assumes that somebody, somewhere, will make the other guy pay up.
- `c5_wrap_btn` — who? →

### Chapter 6: rules and power

Kernel: `BANDIT`, `banditRun`, `rovingRaid`, `cheatHaul(n, true)`, `POND`, `pondRun`, `pondTally`.

#### 6.1 Do: the raid `c6_raid`

Stage: the village with a full granary of 100 sacks. The Bandit, masked, bigger than everyone, arrives. DO: tap the granary. Every sack flies to the Bandit, who leaves. A season passes: the field is bare and the villagers shrug.

- `c6_raid_top` — *FLOOR 6: RULES AND POWER.* Who makes people keep their promises? Whoever is strongest. Meet {bandit}.
- `c6_raid_bottom` — He rides in, takes everything, and moves on. (tap the granary)
- `c6_raid_after` — So nobody bothers to plant or build anything. Bad for the village. And bad for him: next year there's nothing to take.
- `c6_raid_btn` — what if he stayed? →

#### 6.2 Bet, then dial: the take `c6_take`

BET. ✔ about a third. Then a DIAL (his take, 0 to 100% in steps of 10) set to the player's bet, and a run button. Twenty years play in five seconds from `banditRun(take)`: two bars grow, his haul and the village's worth, while the village on stage grows or withers to match. Readouts, haul and village worth by take: 0%: 0 and 673; 10%: 416 and 475; 20%: 615 and 346; 30%: 687 and 260; 40%: 686 and 203; 50%: 639 and 164; 60%: 560 and 137; 70%: 458 and 120; 80%: 332 and 108; 90%: 182 and 102; 100%: 0 and 100. The hint appears after the first run; the next button after three runs or once the player has tried 30% or 40%.

- `c6_take_q` — A bandit who settles down has a new problem: how much to take, every year, for twenty years. The more he takes, the less villagers bother to grow. Which take makes *him* richest?
- `c6_take_o_all` — everything
- `c6_take_o_third` — about a third
- `c6_take_o_tenth` — a tenth
- `c6_take_r_all` — No. Take it all and there's nothing to take.
- `c6_take_r_third` — Yes. A share of a growing pie beats all of a dead one.
- `c6_take_r_tenth` — Kind! But he's leaving a lot on the table.
- `c6_take_dial` — his take: [n]%
- `c6_take_run` — run twenty years
- `c6_take_haul` — his haul: [n]
- `c6_take_village` — the village is worth: [n]
- `c6_take_hint` — Find the take that's best for him. Then the one that's best for the village. They're not the same number.
- `c6_take_after` — On this telling, the state starts out as a protection racket that turned out to work for both sides.
- `c6_take_btn` — give him a badge →

#### 6.3 Do: the sheriff `c6_sheriff`

Stage: the Bandit takes off his mask and pins on a star. Then the big town from 5.3 at 10,000, with the top-hatted cheat. DO: run ten seasons. Most of the cheat's attempts end with the Sheriff's hand on his shoulder and a fine. Totals: `Math.round(cheatHaul(10000, true))` is −9; honest is 20.

- `c6_sheriff_top` — He stays, keeps other bandits out, and takes his share. Now he has a reason to make deals stick. Call him {sheriff}.
- `c6_sheriff_bottom` — Remember the cheat who got rich in the town of 10,000? Run it again, with the Sheriff watching.
- `c6_sheriff_run` — run ten seasons
- `c6_sheriff_result` — The cheat: [a]. An honest villager: [b].
- `c6_sheriff_after` — An enforcer everybody fears a little lets people who'll never meet again do business. Contracts, property, money: everything on floor 5 leans on him.
- `c6_sheriff_btn` — but who watches him? →

#### 6.4 Dial: tied hands `c6_hands`

Stage: the village at a 30% take. Villagers keep half their sacks hidden behind their backs. DIAL: one switch. Off: `banditRun(0.3, false)`, haul 337. On: a small council of three villagers appears holding a strongbox, the hidden sacks come out, and the haul becomes `banditRun(0.3, true)`, 687. `c6_hands_after` and the next button appear once the switch has been on.

- `c6_hands_top` — A ruler strong enough to protect your property is strong enough to take it. Villagers know that, so they hold back, even when his take is fair.
- `c6_hands_word` — his word
- `c6_hands_tied` — his word, plus a council that holds the purse
- `c6_hands_haul` — his haul over twenty years: [n]
- `c6_hands_after` — Tie his hands and he gets *richer*, because his promises are finally worth something. That's what courts, constitutions and independent central banks are for.
- `c6_hands_btn` — what else is he for? →

#### 6.5 Do, then dial: the pond `c6_pond`

Stage: a pond with fish, ten boats round the edge; the player's boat is marked. A stock gauge. DO: each season, choose 1, 2 or 3. The season plays from `pondRun(choices, false)`: fish hop into boats, then the pond regrows. Boat 7 grabs three in the third season whatever the player does; from the next season the others match the greediest catch. If the player always takes 1 the pond is empty in the eighth season. The tally comes from `pondTally`: in that case 7.5 for the player and 16.7 for the other boats. Then DIAL: one switch for rules, and a replay. With rules on (`pondRun(choices, true)`) the player chooses for six seasons and the other six play by themselves with the last choice repeating. Boat 7 gets a warning flag in season three and falls back in line. If the player goes over the limit they get a warning, then a fine, then sit out a season. If the player sticks to 1 the gauge reads 100, 95, 91, 89, 87, 86, 85, 84, 84, 84, 83, 83, the tally is 12.0 each, and `c6_pond_alive` shows 83.

- `c6_pond_top` — Some things no trade can fix. Ten boats share one pond. Fish breed, but only so fast.
- `c6_pond_bottom` — Each season, pick your catch.
- `c6_pond_o_1` — 1 fish
- `c6_pond_o_2` — 2 fish
- `c6_pond_o_3` — 3 fish
- `c6_pond_season` — season [n] · [fish] fish in the pond
- `c6_pond_copy` — The other boats saw the biggest catch. Next season they match it.
- `c6_pond_dead` — The pond is empty.
- `c6_pond_tally` — you landed [a] · the other boats averaged [b]
- `c6_pond_after` — Each boat gained by catching more. No boat gained by holding back. So the pond died and everyone lost.
- `c6_pond_rules` — agree a limit, watch each other, fine the cheats
- `c6_pond_replay` — fish again
- `c6_pond_warning` — a warning
- `c6_pond_fine` — a fine
- `c6_pond_ban` — sits out a season
- `c6_pond_alive` — Twelve seasons on, the pond still holds [fish] fish.
- `c6_pond_after2` — It works. Real villages have shared pastures like this for more than 500 years. The catch: the group has to be small enough to watch each other.
- `c6_pond_after3` — Now picture one pond, eight billion boats, and nobody above them. That's the atmosphere.
- `c6_pond_btn` — one problem left →

#### 6.6 Floor 6 done `c6_wrap`

Stage: thirty villagers. The Sheriff's gaze is a soft cone that covers three of them and sweeps slowly. Place the floor.

- `c6_wrap_top` — The Sheriff can't be everywhere. In this village he can watch three people at a time.
- `c6_wrap_bottom` — No ruler has enough police to force everybody.
- `c6_wrap_btn` — so why does anyone go along with it? →

### Chapter 7: belief

Kernel: `privateNumbers`, `cascade`.

#### 7.1 Do: the clock `c7_clock`

Stage: a clock face showing 11:59 and a banknote beside a small drawing of a family dinner. DO: drag the hand past 12. As it crosses, the note's colour and markings drain away to a blank rectangle and the dinner fades.

- `c7_clock_top` — *FLOOR 7: BELIEF.* 8 November 2016, 8:15 pm. India's prime minister goes on television: at midnight, all ₹500 and ₹1,000 notes stop being money. That's 86% of the country's cash.
- `c7_clock_bottom` — You're holding a ₹1,000 note. It buys dinner for a family. (drag the clock past midnight)
- `c7_clock_after` — Not a single atom of the note changed. *A sentence changed.*
- `c7_clock_btn` — what else is like that? →

#### 7.2 Do: rock or Tuesday `c7_sort`

Stage: the Storyteller with eight cards and two bins. DO: sort the cards. Rock: a mountain, gravity, nitrogen. Tuesday: money, a border, a company, Tuesday, the offside rule. A wrong drop bounces back with `c7_sort_wrong`. The border card shows `c7_sort_border` when placed.

- `c7_sort_top` — This is {storyteller}. She keeps the village's shared stories. Some things are true whatever we think. Others are true only because we all treat them as true.
- `c7_sort_bottom` — Sort them.
- `c7_sort_bin_rock` — ROCK: true whatever we think
- `c7_sort_bin_tuesday` — TUESDAY: true because we agree
- `c7_sort_card_mountain` — a mountain
- `c7_sort_card_money` — money
- `c7_sort_card_border` — a border
- `c7_sort_card_gravity` — gravity
- `c7_sort_card_company` — a company
- `c7_sort_card_nitrogen` — nitrogen
- `c7_sort_card_tuesday` — Tuesday
- `c7_sort_card_offside` — the offside rule
- `c7_sort_wrong` — Try the other pile.
- `c7_sort_border` — Agreed-upon. Also very real: try ignoring one.
- `c7_sort_after` — The Tuesday pile is as real as rocks in its effects. And look what's in it: most of floors 5 and 6.
- `c7_sort_btn` — so what holds it up? →

#### 7.3 Bet, then do: thirty villagers `c7_ladder`

Stage: thirty villagers in loose rows, the Sheriff's cone on three. BET. ✔ everyone follows. DO: tap any villager. Numbers come from `privateNumbers(30, tapped, 'ladder')` and the order from `cascade`. The tapped villager crosses arms and turns. Then one more, then one more: 29 waves of one, accelerating from 600 ms to 60 ms, with a rising tick. At the end the Sheriff's badge falls off. Then each villager's private number appears above their head.

- `c7_ladder_top` — Back to {sheriff}, who can watch three villagers out of thirty. The rest go along because everyone else does. Each has a private number: how many others must stop before I do.
- `c7_ladder_q` — You're about to tap one villager and make them stop going along. What happens next?
- `c7_ladder_o_nothing` — nothing
- `c7_ladder_o_few` — a few follow
- `c7_ladder_o_all` — everyone follows
- `c7_ladder_r_nothing` — One villager out of thirty. Fair enough.
- `c7_ladder_r_few` — A few, maybe.
- `c7_ladder_r_all` — All thirty, from one tap?
- `c7_ladder_do` — (tap a villager)
- `c7_ladder_pick` — pick one for me
- `c7_ladder_count` — [n] of 30 have stopped
- `c7_ladder_result` — Everyone. One at a time, then all at once.
- `c7_ladder_reveal` — Their private numbers: 1, 2, 3, 4… Each needed just one more than the last.
- `c7_ladder_btn` — now change one number →

#### 7.4 Bet, then do: the twin village `c7_stuck`

Stage: the same thirty, reset. One villager's number flashes as it changes from 1 to 2, then all numbers hide. BET. ✔ nothing. DO: tap any villager. Numbers from `privateNumbers(30, tapped, 'stuck')`. The tapped one turns. Nothing else happens for three long seconds. The lone villager looks left and right.

- `c7_stuck_top` — Same village. Same Sheriff. One change: the villager who needed 1 other now needs 2.
- `c7_stuck_q` — Tap someone. What happens?
- `c7_stuck_o_nothing` — nothing
- `c7_stuck_o_few` — a few follow
- `c7_stuck_o_all` — everyone follows
- `c7_stuck_r_nothing` — After what just happened?
- `c7_stuck_r_few` — A careful guess.
- `c7_stuck_r_all` — It worked last time.
- `c7_stuck_do` — (tap a villager)
- `c7_stuck_result` — Nothing.
- `c7_stuck_after` — From the outside the two villages looked identical. One falls in a night. The other never moves. On 9 October 1989, 70,000 people marched in Leipzig and the police didn't shoot. A month later the Berlin Wall was open.
- `c7_stuck_after2` — An arrangement can be held in place by a belief nobody actually holds, as long as everyone believes everyone else holds it.
- `c7_stuck_btn` — turn the belief down →

#### 7.5 Dial: belief `c7_dial`

Stage: a summary scene with one of everything: field, sacks, villagers, lit bulbs, the pin line, coins, the bank, a contract, the Sheriff's badge, a fence for a border. DIAL: belief, 100% to 0% in five stops. As it falls, the things from floors 5 and 6 (coins, bank, contract, badge, fence) fade to dashed outlines and stop moving; at 0% they are barely there. The pin line slows and stops below 50%. The field, sacks, people and bulbs do not change at all. `c7_dial_low` shows at 25% and below. `c7_dial_after` and the next button appear once the dial has been to 0%.

- `c7_dial_top` — Here's everything you've built. Turn belief down and see what's left.
- `c7_dial_label` — belief: [n]%
- `c7_dial_low` — Floors 5 and 6 are made of this floor. Floors 1 to 3 don't care what you think.
- `c7_dial_after` — It's earned slowly and can be lost at once. A reputation. A currency. A government.
- `c7_dial_btn` — one more thing lives up here →

#### 7.6 Choice: wants, and the loop `c7_wants`

Free choice (not scored). Both options get the same reaction. Then thought bubbles rise over the villagers: toast, toast with jam, two toasters, a bigger toaster. Place the floor: it is the last one, so a roof pops on, and an arrow draws itself from the top floor down the side of the building to the ground.

- `c7_wants_top` — Wants. Past survival, a lot of what we want is whatever the neighbours have.
- `c7_wants_q` — Pick a world to live in.
- `c7_wants_o_ahead` — you earn 50, everyone else earns 25
- `c7_wants_o_richer` — you earn 100, everyone else earns 200
- `c7_wants_r` — Asked this, about half of people choose to be poorer, as long as they're ahead.
- `c7_wants_after` — Not everyone can be above average, so that kind of want never fills. And wants are what send the whole building back down to floor 1 to dig up more stuff.
- `c7_wants_btn` — press play →

### Chapter 8: press play

Kernel: `engineRun`, `takeoffSeason`, `RULE_SWITCH`, `SLACK_LEVELS`, `slackCascade`, `toastPrice`.

#### 8.1 Do: the loop `c8_loop`

Stage: the building, large, with nine labels around it joined by arrows into a loop. Below it an empty chart. DO: hold. The labels light in turn, faster and faster, while the chart draws `limit` from `engineRun()`: flat for a very long time, then straight up. The axis rescales twice. Same timing as 3.4.

- `c8_loop_top` — So far the building has been standing still. Run the floors as a loop.
- `c8_loop_1` — wants
- `c8_loop_2` — split the work
- `c8_loop_3` — trust strangers
- `c8_loop_4` — enforce the deals
- `c8_loop_5` — bigger market
- `c8_loop_6` — more tinkering
- `c8_loop_7` — more know-how
- `c8_loop_8` — higher limits
- `c8_loop_9` — more people
- `c8_loop_hold` — hold to run ten thousand years
- `c8_loop_axis` — everything the village makes
- `c8_loop_after` — It spun slowly for ten thousand years. Around 1800, it caught. Eight times as many people, each making well over ten times as much. Nothing else in human history looks like that.
- `c8_loop_btn` — can you switch it on? →

#### 8.2 Dial: the rule `c8_switch`

Stage: a thin, hungry village beside a field; a lamp; a sheet of paper with eighteen thumbprints. DIAL: one switch. On: the field is cut into family plots, the villagers perk up, and the harvest bar grows to five times its length (`RULE_SWITCH`).

- `c8_switch_top` — 1978. Eighteen farmers in a Chinese village sign a secret contract by lamplight. The land belongs to the collective, and so does everything they grow. They are starving.
- `c8_switch_bottom` — Flip the rule.
- `c8_switch_a` — everything goes to the collective
- `c8_switch_b` — each family keeps what it grows above the quota
- `c8_switch_harvest` — harvest: [n]×
- `c8_switch_after` — The next harvest was as big as the previous five put together. Nothing about the soil, the seeds or the people had changed. *The rule had.*
- `c8_switch_btn` — so why does it ever break? →

#### 8.3 Dial, bet, do: the spare `c8_slack`

Stage: 24 suppliers in a ring, each with an arrow from the two before it. Suppliers holding spare have a small crate beside them (`slackCascade(spare).hasSpare`). DIAL: four stops from `SLACK_LEVELS`. Crates vanish as the dial moves and the price falls with `toastPrice`: 1.40, 1.20, 1.10, 1.00. When the dial first reaches "none", the BET appears. ✔ nearly all of them. DO: send the bad day. Supplier 0 turns grey, then the failure travels round the ring in `waves`. Totals by level: 1, 5, 16, 24. Afterwards the dial and the button stay live for free play.

- `c8_slack_top` — Because we keep making it cheaper. Here's the web that makes your toast, with spare everywhere: extra stock, backup suppliers, idle trucks.
- `c8_slack_bottom` — Cut the spare. Watch the price.
- `c8_slack_dial_fat` — plenty of spare
- `c8_slack_dial_some` — some spare
- `c8_slack_dial_thin` — thin
- `c8_slack_dial_none` — none
- `c8_slack_price` — a slice costs [p]
- `c8_slack_q` — Cheapest toast ever. Now one supplier has a bad day. How many of the 24 stop?
- `c8_slack_o_one` — just that one
- `c8_slack_o_few` — a handful
- `c8_slack_o_all` — nearly all of them
- `c8_slack_r_one` — It's only one supplier.
- `c8_slack_r_few` — Its neighbours, maybe.
- `c8_slack_r_all` — From one bad day?
- `c8_slack_do` — send the bad day
- `c8_slack_count` — [n] of 24 stopped
- `c8_slack_after` — Efficiency removes spare capacity. Cheap and fragile are the same thing seen from two sides. Spare looks like waste right up until the day you need it.
- `c8_slack_hint` — Move the dial and send another bad day.
- `c8_slack_btn` — enough. breakfast. →

#### 8.4 Do: toast `c8_toast`

Stage: the finished toaster, centre, the whole cast around it. The toast meter is full. DO: push the lever. Three ticks, then the slice pops high, crumbs scatter, every villager hops. The slice lands in the HUD.

- `c8_toast_top` — Wheat from thin air. Mouths and hands. A pile of recipes. Work split among strangers. Promises. An enforcer. And enough people who believe in all of it.
- `c8_toast_bottom` — (push the lever)
- `c8_toast_do` — push the lever
- `c8_toast_after` — One slice of toast. It took seven floors.
- `c8_toast_btn` — so what was that? →

### Chapter 9: the ending

Kernel: `FLOOR_CARDS`, `cardIsRight`.

#### 9.1 Do: which floor is it on? `c9_which`

Stage: the building drawn large, seven floors as drop targets, and eight cards. DO: drop each card on a floor. A right drop (any floor in the card's `accept` list) pins the card to its best floor, the first in that list, and shows its line. A wrong drop bounces back. The score counts cards placed right on the first try.

- `c9_which_top` — Next time something confusing scrolls past your screen, try asking which floor it's on.
- `c9_which_bottom` — Drop each card on its floor.
- `c9_which_card_bitcoin` — Bitcoin
- `c9_which_card_un` — the United Nations
- `c9_which_card_cancer_drug` — a cancer drug
- `c9_which_card_trade` — international trade
- `c9_which_card_religion` — a religion
- `c9_which_card_central_bank` — a central bank
- `c9_which_card_climate` — climate change
- `c9_which_card_love` — love
- `c9_which_r_bitcoin` — Floor 5. Trust by design: a ledger nobody owns.
- `c9_which_r_un` — Floor 6. A table, a great-power veto and a bundle of shared standards. Not a world government.
- `c9_which_r_cancer_drug` — Floor 3. The slow piling-up of recipes.
- `c9_which_r_trade` — Floor 4. Specialization across borders. Fought over on floor 6.
- `c9_which_r_religion` — Floor 7. The oldest technology for trusting strangers.
- `c9_which_r_central_bank` — Floor 6, backing floor 5. Powerful because its hands are tied.
- `c9_which_r_climate` — Floor 1 meets floor 6. A waste limit, and a pond with eight billion boats.
- `c9_which_r_love` — Floors 2 and 7. It runs the households under everything. It's also one of the things all of this is for.
- `c9_which_wrong` — Not quite. Try another floor.
- `c9_which_score` — [n] of 8 on the first try.
- `c9_which_btn_sandbox` — the sandbox (optional) →
- `c9_which_btn_skip` — skip to the ending →

#### 9.2 The sandbox `c9_sandbox`

Stage: ten cards, one per toy. Choosing one opens that toy with every control unlocked, no script, and a back button. This is the chapter toys reused, not a new simulation.

- `c9_sandbox_top` — Every toy, every dial. Break things.
- `c9_sandbox_field` — the field
- `c9_sandbox_levers` — the two levers
- `c9_sandbox_recipes` — the recipes
- `c9_sandbox_pins` — the pin line
- `c9_sandbox_town` — the cheat and the town
- `c9_sandbox_bank` — the bank
- `c9_sandbox_take` — the take
- `c9_sandbox_pond` — the pond
- `c9_sandbox_thirty` — the thirty villagers
- `c9_sandbox_web` — the web
- `c9_sandbox_back` — back to the toys
- `c9_sandbox_btn` — what we learnt →

#### 9.3 Three lines `c9_three`

Stage: the stamp and ink pad from 1.6. DO: tap three times, one line per tap. Each stamp lights the floors it is about.

- `c9_three_top` — The whole thing in three lines:
- `c9_three_1` — 1. *EVERY FLOOR IS A FIX.* Each one exists to answer a problem the floor below runs into.
- `c9_three_2` — 2. *RICHER AND MORE FRAGILE, TOGETHER.* Every fix adds a dependency.
- `c9_three_3` — 3. *THE TOP FLOOR HOLDS UP THE REST.* Money, banks and states stand only while enough people believe in them.
- `c9_three_btn` — and the biggest one →

#### 9.4 The biggest one `c9_big`

Stage: the building drawn large, each floor with a small patch stuck to it. DO: tap a floor to peel the patch back and read the question that floor answers. The next button appears after three floors have been tapped.

- `c9_big_top` — Nobody sat down and designed this building. It's ten thousand years of "okay, but now we have a new problem." Every clumsy bit was once the clever fix.
- `c9_big_do` — (tap a floor)
- `c9_big_f1` — Floor 1 answers: what does everything run on?
- `c9_big_f2` — Floor 2 answers: who is it all for?
- `c9_big_f3` — Floor 3 answers: how does anyone know what to do?
- `c9_big_f4` — Floor 4 answers: how does anything get made?
- `c9_big_f5` — Floor 5 answers: why would strangers do their bit?
- `c9_big_f6` — Floor 6 answers: who makes promises stick?
- `c9_big_f7` — Floor 7 answers: why does anyone go along with it?
- `c9_big_bottom` — So when something in the world looks broken, ask what it was fixing.
- `c9_big_btn` — one honest footnote →

#### 9.5 Quiet `c9_quiet`

**Quiet beat.** Stage: the building, still. No boil, no sound, no animation except the words fading in. This is the one place the game stops being playful. Do not decorate it.

- `c9_quiet_top` — This was one way to tell it: the world as strangers learning to cooperate. That telling flatters the building. Conquest, slavery and forced labour are poured into its foundations too.
- `c9_quiet_bottom` — Tell it as a fight over who gets what, and floor 6 isn't a floor. It's the landlord. The long version tries on eight other pairs of glasses.
- `c9_quiet_btn` — the whole thing in one breath →

#### 9.6 One breath `c9_breath`

Stage: the building and a hold button. DO: hold. While held, the eight clauses appear one after another as a single sentence, about a second and a half each; each lights its floor, and the last draws the arrow from the roof back to the ground. Letting go pauses it. Then the bets score, the buttons and the credit. Share opens the browser's share sheet where there is one; otherwise it copies the page address and shows `ui_copied`.

- `c9_breath_hold` — hold to say it in one breath
- `c9_breath_1` — A handful of materials and a lot of energy
- `c9_breath_2` — keep 8 billion people alive,
- `c9_breath_3` — who know how to do things no single one of them understands,
- `c9_breath_4` — so they split up the work,
- `c9_breath_5` — which means trusting strangers,
- `c9_breath_6` — which needs someone to enforce the deals,
- `c9_breath_7` — which only works because enough people believe in it.
- `c9_breath_8` — And what they believe they want sends everyone back down to the bottom for more.
- `c9_breath_bottom` — That's the building.
- `c9_bets` — You called [n] of [m] bets.
- `c9_end_again` — play again
- `c9_end_long` — read the long version (22,000 words)
- `c9_end_notes` — footnotes
- `c9_end_share` — share
- `c9_end_credit` — by Ramiz Rahman · inspired by Nicky Case's The Evolution of Trust

### Shared strings

- `cast_farmer` — the Farmer
- `cast_midwife` — the Midwife
- `cast_tinkerer` — the Tinkerer
- `cast_pinmaker` — the Pin-maker
- `cast_trader` — the Trader
- `cast_bandit` — the Bandit
- `cast_sheriff` — the Sheriff
- `cast_storyteller` — the Storyteller
- `hud_floor_0` — the question
- `hud_floor_1` — 1. Stuff
- `hud_floor_2` — 2. People
- `hud_floor_3` — 3. Know-how
- `hud_floor_4` — 4. Work
- `hud_floor_5` — 5. Coordination
- `hud_floor_6` — 6. Rules and power
- `hud_floor_7` — 7. Belief
- `hud_floor_8` — Press play
- `hud_floor_9` — The ending
- `hud_toast` — toast: [n] of 7 floors
- `hud_sound_on` — sound on
- `hud_sound_off` — sound off
- `hud_notes` — footnotes
- `hud_long` — the long version
- `ui_place_floor` — (put the floor on the building)
- `ui_stamp` — (tap to stamp)
- `ui_restart` — start over
- `ui_pick_for_me` — pick one for me
- `ui_bet_right` — you called it
- `ui_bet_wrong` — not this time
- `ui_copied` — link copied
- `notes_title` — Footnotes
- `notes_back` — back to the game
- `meta_title` — Seven Floors: a playable guide to how the world actually works
- `meta_description` — Make one slice of toast from scratch and find out how the world actually works. Plays in about 40 minutes.

<!-- WORDS:END -->

### 6.1 Bets and their right answers

Twelve scored bets. A bet is "called" if the player chose the option below.

| Bet | Right option |
|---|---|
| `c1_work` | `none` |
| `c1_crank` | `25m` |
| `c2_malthus` | `same` |
| `c2_bomb` | `no` |
| `c3_size` | `big` |
| `c4_split` | `48000` |
| `c5_cheat` | `honest` |
| `c5_ring` | `1` |
| `c6_take` | `third` |
| `c7_ladder` | `all` |
| `c7_stuck` | `nothing` |
| `c8_slack` | `all` |

After a bet's reveal, a small hand-drawn tick or cross appears beside the player's choice with `ui_bet_right` or `ui_bet_wrong`. The three free choices (`c5_stranger`, `c5_run`, `c7_wants`) and the creek in 3.1 are not scored.

---

## 7. The footnotes page

A separate plain page at `/notes`, linked from the HUD and the last screen. Same paper, same type, no stage. Each note has a heading (the line it annotates), one or two sentences, and a link to the matching floor of the long essay. The owner supplies the essay URL as `LONG_READ_URL` and may add sources. While `LONG_READ_URL` is empty, hide every long-version link and button.

Starter notes. Put them in `src/content/notes.en.ts`:

1. **The toaster.** Thomas Thwaites wrote the project up as a book, *The Toaster Project*. Long version: floor 4.
2. **"Half of everyone alive."** The ammonia process is Haber and Bosch's. The same chemistry also makes explosives. Long version: floor 1.
3. **The crank.** A rough estimate: a 1 kW toaster for two and a half minutes is about 42 watt-hours, and a fit person can hold about 100 watts. Real toasters and real people vary.
4. **The field is a toy.** Real harvests also depend on water, phosphorus, seed and weather. Nitrogen is the limit this story is about.
5. **Malthus.** He published in 1798, at about the moment his rule stopped holding. Long version: floor 3.
6. **The two levers.** Real populations do not grow by exactly 30% a generation. The shape is right: deaths fall first, births follow. Long version: floor 2.
7. **The creek.** The expedition was Burke and Wills's; the fern is nardoo; the survivor was John King. The telling follows Joseph Henrich. Long version: floor 3.
8. **Recipes and village size.** The idea that ideas can be shared at no cost is Paul Romer's. Our villages are a toy: real ideas also need schools, time and luck.
9. **The pin factory.** Adam Smith, *The Wealth of Nations*, 1776. His numbers.
10. **The cheat and the town.** A toy with made-up payoffs. The traders are the Maghribi merchants studied by Avner Greif; the 150 is Robin Dunbar's estimate. For the full game theory, play Nicky Case's *The Evolution of Trust*.
11. **The ring and the coin.** Anthropologists went looking for villages that ran on barter and found credit instead. Long version: floor 5.
12. **The bank run.** The mathematics is Douglas Diamond and Philip Dybvig's. Real runs are messier and real banks hold more than two coins in twenty.
13. **The take.** The roving and settled bandits are Mancur Olson's. Our numbers are a toy: real rulers also face rivals, revolts and lenders.
14. **Tied hands.** The argument is Douglass North and Barry Weingast's about England after 1688. Historians dispute the details.
15. **The pond.** "Tragedy of the commons" is Garrett Hardin's phrase. The rules that work are Elinor Ostrom's findings. The 500-year pasture is Törbel in Switzerland.
16. **Thirty villagers.** The ladder of private numbers is Mark Granovetter's threshold model. The idea that people hide what they think until others speak is Timur Kuran's.
17. **The banknotes.** India's demonetisation, 8 November 2016. Long version: floor 7.
18. **Fifty or a hundred.** From a survey of people asked to choose between the two worlds. Long version: floor 7.
19. **The spare.** A toy: each supplier either holds spare or does not. Real supply chains fail in more interesting ways. Long version: "how it breaks".
20. **What this leaves out.** Almost everything. The long version is 22,000 words and tries on eight other ways of seeing the same building.

---

## 8. Milestones and gates

One milestone per working session. Each ends with `npm run check` green, `docs/PROGRESS.md` updated, and screenshots. **Gates** need the owner's yes before the next milestone starts.

### M0: skeleton

- Before anything else: `git init` and commit the pack exactly as it arrived. Do not run a project generator that empties or overwrites the folder. Write `package.json`, `tsconfig.json`, `vite.config.ts` and `index.html` by hand, or generate them in a scratch folder and copy them in.
- Vite and TypeScript project, strict. The provided kernel, tests, words file and generator stay where they are. `npm run check` exists and passes.
- Slideshow engine, stage scaling, words renderer, store, deep links and debug overlay (5.7).
- Three placeholder slides that show the engine working: one with a button, one with a bet, one with a dial.
- **Done when:** all 67 kernel tests pass; the words check passes; the placeholder slides work at 360, 820 and 1440 pixels wide with no overflow; `?slide=` jumps work.

### M1: the sketchbook. **Gate.**

- Start from `docs/look-reference.html`. Match its line, peep and controls, then go further.
- Everything in section 4, shown on one page at `/sketchbook`: a peep in every state; all seven cast members; a crowd of 30, 100 and 300; lines with each travelling thing; every prop; every control in every state; the HUD in three stages of completion; the three text sizes; line boil on and off.
- No chapter work yet.
- **Done when:** the page renders at desktop and phone widths, boil holds 60 frames a second with 100 peeps on a mid-range phone profile, and reduced motion turns it all still.
- **Gate:** the owner looks at the sketchbook and says yes to the look. Expect a round or two of changes here. It is far cheaper to change the look now than after ten chapters.

### M2: chapter 4 end to end. **Gate.**

- Chapter 4 complete with sound, the HUD building, the toast meter, bets stored, and its end-to-end test.
- Chapter 4 first because it is the smallest toy and uses every kind of control.
- **Gate:** the owner plays it on a phone and a laptop.

### M3: chapters 0 and 1

### M4: chapters 2 and 3

The hold-to-run chart is reused in chapter 8. Build it as a component.

### M5: chapter 5

The longest chapter. The crowd from 5.3 is reused in 6.3.

### M6: chapters 6 and 7

### M7: chapters 8 and 9, the notes page, the sandbox menu

### M8: polish. **Gate.**

- A motion pass: every beat has its squash, pop or shake, and everything in 4.8 is in. A sound pass. An accessibility pass against 4.11. A phone pass on a real 390-wide screen.
- Title and social card, favicon, page title and description.
- Performance: first load under 300 kB of script gzipped, interactive within two seconds on a mid-range phone profile.
- **Gate:** three people who have not read the essay play it start to finish while the owner watches. Fix what confuses them.

### M9: later (section 11)

---

## 9. Quality bars

Check these at every milestone, not only at the end.

- **Every beat has something to touch** before its next button, except 9.5.
- **A player is never stuck.** Every slide ends with a control on screen. Every drag has a tap alternative. Every tap-a-peep has a "pick one for me".
- **Numbers on screen equal kernel numbers.** No number is typed into a chapter file.
- **Words on screen equal the words file.** No string is typed into a chapter file.
- **A beat fits a phone screen** without scrolling, at 390 by 844. The few that cannot are listed in `docs/PROGRESS.md`.
- **Nothing important is carried by colour alone,** or by sound alone.
- **Reload anywhere and land where you were.**
- **It reads as hand-drawn.** If a screen looks like a dashboard, it is wrong: remove boxes, remove labels, make the drawing bigger.

---

## 10. What the owner has to do

Things an agent cannot judge.

1. **Approve the look** at the M1 gate.
2. **Tune the sounds** by ear with the ZzFX designer and paste the values into `sfx.ts`.
3. **Set `LONG_READ_URL`** and add essay links to the notes.
4. **Playtest** at M2 and M8. Watch where people stop reading, where they tap the wrong thing, and which bets feel unfair.
5. **Decide the title.**
6. **Read the whole script aloud once.** Lines that are awkward to say are awkward to read.
7. **Time a full playthrough** and correct the playing time in `c0_meta` and `meta_description`.
8. **Choose where it lives** (its own domain or a path on one) before M8. The share link and social card need the address, and a path needs Vite's `base` set.

---

## 11. Later

Self-contained extra beats, each taken from the essay, to add after version 1 if playtests show a floor is thin. One line each; none needs a new chapter.

- Floor 1: the supply map. Close a strait and watch what stops.
- Floor 2: humanity's 24-hour day on a dial. Guess how much of it is "the economy" (2.6 hours).
- Floor 2: the Broad Street pump. Find it on a map of deaths and take the handle off.
- Floor 3: the first clinical trial. Six pairs of sailors, six remedies, wait a week.
- Floor 3: GPS. Switch off relativity and watch the blue dot drift.
- Floor 4: a "double it" button for the cost of solar panels.
- Floor 5: used cars. Buy blind, watch good sellers leave, add a warranty.
- Floor 5: the clay ball that became writing.
- Floor 6: three switches for exchange rate, free money flows and your own interest rates. Only two stay on.
- Floor 6: same voters, three options. Choose the order of votes to make any option win.
- In motion: a shower tap with a ten-second delay.
- In motion: a hundred dots making fair coin-flip bets until one owns nearly everything.
- History: the last 75 seconds before midnight, in real time, from the steam engine to now.
- Lenses: buttons that redraw the building upside down, under a dome, or with floor 6 as the landlord.

---

## Appendix A: kickoff prompts

**First session, either tool:**

> Read `AGENTS.md` and `docs/HANDOFF.md` in full before writing anything. Then do milestone M0 only. Write your plan for M0 as a short task list first and wait for my go-ahead. Your first check once the project is set up: all 67 provided kernel tests pass. When M0 is done, run `npm run check`, update `docs/PROGRESS.md`, show me screenshots at 1280×800 and 390×844, and stop.

**Every later session:**

> Read `AGENTS.md`, `docs/PROGRESS.md` and the section of `docs/HANDOFF.md` for milestone M_. Do that milestone only. Check your work in a real browser at both sizes before you report. Stop at the gate.

**If the look drifts toward a generic web app:**

> Open `/sketchbook` next to `docs/look-reference.html` and section 4 of the handoff. List every place the page breaks a rule in 4.1 to 4.7, then fix them. No rectangles with rounded corners, no drop shadows, no system fonts, nothing that is not drawn with rough.js.
