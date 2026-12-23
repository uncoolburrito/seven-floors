# Seven Floors v2: build handoff for the playable slice

v1 is finished and live. It does what `docs/HANDOFF.md` asked for, and it plays like a presentation with buttons. This document specifies a rebuild of **chapter 0, floor 1 and floor 5** on a different design, so that the design can be tested on five people before the other five floors are touched.

It is written to be followed in order. It stands on top of the v1 handoff: section 0 says which parts of v1 still rule. The owner is Ramiz. The agent is whoever is reading this in Antigravity or Claude Code.

**What is in the pack**

| File | What it is | Who edits it |
|---|---|---|
| `docs/HANDOFF-v2.md` | This file: the design, the frame, the architecture, the slice's full script, milestones. | Owner |
| `docs/frame-reference.html` | A working sample of section 4: one beat inside the new frame. Open it in a browser, on a laptop and on a phone. | Nobody |
| `src/sim/kernel.ts` | v1's rules, untouched, with the slice's additions under a marked line at the end. | Nobody, without changing the script too |
| `src/sim/kernel.v2.test.ts` | The slice's promises as 57 tests. `kernel.test.ts` is unchanged and still passes. | Same |
| `src/v2/content/words.en.ts` | Every string in the slice, generated from section 6 of this file. | Generated |
| `scripts/words-from-handoff.mjs`, `scripts/unused-ids.mjs` | As in v1, and now able to read this file. With no options they do exactly what they did. | Nobody |
| `scripts/words-v2-audit.mjs` | Proves section 6.3: which lines of the slice are word for word v1's, and which are not. | Nobody |
| `e2e/v2/feel.ts` | The experience checks of section 9, as Playwright helpers. | Nobody, without asking |
| `e2e/v2/frame-reference.spec.ts` | Runs those checks on the frame sample in four windows. | Nobody |
| `e2e/v2/feel.selftest.spec.ts` | Breaks the sample sixteen ways and expects the checks to notice. | Nobody |
| `AGENTS.md`, `README.md`, `docs/PROGRESS.md`, `package.json` | Updated: the v2 rules, the new commands, a v2 log. | Owner, agent |

The review that led here is `seven-floors-v1-review.md`. The owner has it. You do not need it to build: everything it decided is in this file.

---

## 0. Read this first

1. **v1 stays exactly as it is.** v2 is built beside it in `src/v2/` and served at `/world/v2/`. Do not edit `src/chapters/`, `src/ui/`, `src/engine/slideshow.ts`, `src/styles/base.css` or `e2e/c*.spec.ts`. The one exception is milestone V0, which is optional and says which files it touches.
2. **The v1 handoff still rules everything this file is silent on.**

   | Still in force, from `docs/HANDOFF.md` | Replaced here |
   |---|---|
   | 4.1 palette, 4.2 type, 4.3 the line, 4.4 the peep, 4.5 props, 4.7 motion, 4.8 small things, 4.9 sound | 4.6 controls and 4.10 layout: see section 4 |
   | 4.11 accessibility, with the changes in 4.8 below | 3.3 three verbs and 3.5 the HUD: see sections 2 and 3 |
   | 5.1 stack, 5.4 the kernel's contract, 5.5 the words format | 5.3 slides, 5.6 store, 5.8 tests: see section 5 |
   | 5.7 the debug flags, with `?beat=` in place of `?slide=` | 6, for chapters 0, 1 and 5: see section 6 |
   | 7 the footnotes page | 8 milestones and 9 quality bars: see sections 8 and 9 |

3. **One village.** The stage is never cleared. Everything the player makes stays where they made it, and the picture is drawn from the village's state (5.2).
4. **The world answers, and then the words name it.** What a beat is about has to happen in the picture, beside the thing the player touched, slowly enough to follow. A sentence that reports a result is not a result.
5. **One way forward, and it is visible.** At every moment exactly one thing on the stage, or one set of choices, wears the ring (4.3). Nothing else looks or behaves as if it can be touched.
6. **Every control is in the picture, on the thing it controls.** Outside the stage there is the Continue dock, the top bar and the building. Nothing else.
7. **One beat, one screen.** The stage and the dock never move. Nothing scrolls. This holds at 1366×650 and at 390×700.
8. **Done is measured.** A beat is done when the experience checks in `e2e/v2/feel.ts` pass on it, as well as the words and numbers. Never edit that file or its self-test, lower a threshold or skip a check to get a beat through. Ask.
9. **The kernel is the law, and the words file is the only place strings live.** Both rules are v1's. The slice's strings come from section 6 of this file: `npm run words:v2`.
10. **Do not add facts, and do not add toy numbers.** If a beat seems to need either, write `TODO(owner)` and carry on.
11. **Stop at every gate (section 8).** v1's gates were skipped, and the result is this document.
12. **After each milestone:** run `npm run check`, update the v2 section of `docs/PROGRESS.md`, and show screenshots at 1366×650 and 390×700.

---

## 1. What we are making

A slice of the game on a new design: the title, the toaster story, floor 1, a one-screen bridge over floors 2 to 4, floor 5, and an end card. Seventeen beats. It is a test piece, unlinked from the live site, to be played by five people next to v1.

Floors 1 and 5 were chosen because between them they use both instruments of the new design (3.5 and 3.6), every kind of bet, and the worst of v1's layout problems.

### 1.1 What changes, and what was measured

| | v1, measured | v2, required |
|---|---|---|
| The world | 51 of 56 slides start from an empty stage. Nothing done earlier is read back later. | One village that persists. Earlier choices return. |
| What the player learns to use | 17 rule systems, almost all met once | Two instruments, each used on several floors |
| Who settles a bet | The narrator, at once, in 6 of 12 bets | The world, by something the player watches or does |
| Where controls are | In the text column, in 29 of 55 beats | On the stage, on the thing they control |
| Where results appear | In a sentence, up to 462 px from the cause | In the picture, beside the cause |
| What can be touched | 21 decorative tap sites and 21 real ones, with the same cursor and no mark | One ring, on the one live target |
| Continue | A median 550 px from the last thing touched; off-screen in 15 beats at 1366×650 | One dock, same place every beat; also space, Enter and the right arrow |
| The picture | 25% of a 1280×800 window. In 9 beats it ends as it started. | At least 40% of the window. It changes in every beat. |
| One beat, one screen | Page taller than a 390×844 phone in 26 of 55 beats | Never scrolls |
| First decision | Screen 6, after 19 prompted clicks | Screen 3 |

### 1.2 What stays

- The thesis, the floor order, the toaster, the voice.
- The script. Of the slice's 184 strings, 144 are word for word v1's and 17 more are v1 lines with a bracketed instruction or a sentence cut. One line is reworded and 22 are new, most of them short labels. Section 6.3 lists every one, and `npm run words:v2:audit` checks the list.
- The kernel. No v1 rule or number changes. The slice adds what it needs at the end of the file.
- The look, the cast, the sound, the footnotes.

### 1.3 It has worked when

Five people play v1 at gate A while the owner watches, and five others play the slice at gate C (Appendix B). The slice has worked when, on floors 1 and 5:

- fewer of its players than v1's ask "what do I do?" or tap something that does nothing;
- at least four of its five can say afterwards what each of the two floors is for, and why a healthy bank can fail;
- every experience check in section 9 is green on every beat.

If it has not worked, stop and look at where it failed before building another floor.

### 1.4 Not in the slice

Floors 2, 3, 4, 6 and 7, chapter 8, the ending, the sandbox, the footnotes for new beats. Section 7 outlines them so that nothing built now blocks them. Do not build them.

---

## 2. The pattern

### 2.1 Five moves on every floor

| Move | What happens | Floor 1 | Floor 5 |
|---|---|---|---|
| **Want** | What the toast still lacks. | wheat (1.1) | what a stranger makes (5.1) |
| **Wall** | The player tries with what they have and fails by their own hand, before anything is explained. | the field stops at 10 (1.1); ten seconds on the crank (1.4) | the stranger costs you either way (5.1); six strangers cannot swap (5.4) |
| **Fix** | A new thing arrives on the stage with a new verb. The player uses it and the plate fills. | the recipe (1.2); a spoon of diesel (1.4) | tell the village (5.2); a coin (5.4); a bank (5.5) |
| **Price** | The player is handed the control that breaks it, with a goal they can see. | the gas valve (1.3) | grow the town (5.3); the rumour (5.6); the patches (5.7) |
| **Name it** | Three stamps go on the things they name. The floor's block lands on the building with its dependency written on it. The player says the sentence so far. | 1.5 | 5.8 |

A true story is told after the thing it names has happened on the stage, as the caption to it. It never takes the stage with a cast of its own.

### 2.2 One loop in every beat

**taste → predict → act → watch it happen → see why.** And, on a later floor, **meet it again**.

v1 had the pieces and broke the loop in three places: the prediction came before the taste, "watch it happen" was often a sentence, and almost nothing was met again. Each beat in section 6 is written as numbered steps so that the order cannot drift.

### 2.3 Bets: seven rules

1. **A bet comes after a taste.** Never before the player has touched the thing.
2. **Bet with the thing itself:** a flag on the post, a tap on the villager, a pile of coins picked up.
3. **The narrator never says right or wrong.** A reaction line shows as soon as the player has chosen, and it only sends them on. The world gives the answer.
4. **The answer takes long enough to watch.** Two steps slow, or by the player's own hand, so the rule can be seen. Then it speeds up.
5. **A miss is shown as a distance,** once the world has answered: the flag, the place the world stopped, and both numbers (`ui_bet_gap`). Where the bet was between two things and not between numbers, the two stand side by side and the flag reads `ui_bet_wrong`. A hit gets `ui_bet_right`.
6. **Anything that has run can be run again** with one thing changed.
7. **No quizzes.** If nothing on the stage can settle it, it is not a bet.

A bet cannot be changed once made, is stored, and is counted on the last card (`bets_tally`). The six in the slice:

| Bet | After what taste | Made with | The world answers through | ✔ |
|---|---|---|---|---|
| `f1_work` | ten taps and a thud | three chips beside the post | the player's next five taps | none |
| `f1_gas` | the pile going from 10 to 40 | a flag on the post at 20, 10 or 0 | four turns of the valve | 10 |
| `f1_heat` | four seconds on the crank | a flag on the meter's time scale | the meter at ten seconds | 25 minutes |
| `f5_gossip` | one honest trade, one cheat | a flag beside the cheat or beside you | ten seasons, nine of them the player's taps | an honest villager |
| `f5_town` | the same toy at its first size | a flag on one of two purses | two seasons by hand, eight held | the cheat |
| `f5_coin` | two refused swaps | picking up a pile of 6, 3 or 1 coins | two hops by hand, four more alone | 1 |

Right answers come from `sliceBetAnswer()` in the kernel. They are never typed into a floor file.

### 2.4 Words: four places

| Kind | Where it goes | Longest allowed | It may change when |
|---|---|---|---|
| **Caption** | The slot above the stage. One thought. | 191 characters, which is the longest line in the script. The slot is sized to hold it (4.1). | the beat starts, or the player has just done something |
| **Note** | On the stage, pinned beside the thing it is about: a question, a reaction, a result. | 72 characters | the thing it is about changes |
| **Label** | On a thing: its name, its count, the name of a gesture. | 7 words | its number changes |
| **Dock** | Continue's label. | one line on a laptop, two on a phone | the beat is done |

- No more than **45 words** on screen in captions and notes together. Aim for 40. Labels and the one-breath sentence are not counted.
- **Words change because the player did something.** A caption or a note may appear when a beat starts, or as the result of the player's action, including at the end of an animation that action started. Nothing replaces a caption on a timer.
- New words replace old ones. A beat never stacks its setup, its result and its moral on screen together.
- There are no bracketed instructions. v1 had 20, such as "(tap it)". The ring does that job.

---

## 3. The design

### 3.1 The village, and you

There is one place. It starts as a field, a hamlet of ten and an empty lot, and it fills up as floors are added. Nothing is removed when a beat ends.

- **You** are one of the villagers: the one who wants toast. You wear an ink scarf, and a small `ui_you` label marks you the first time you appear on each floor. When the player acts, your villager is the one who moves.
- **The cast** arrive floor by floor and stay, as in v1 3.4. The slice has the Farmer and the Trader.
- **The stranger** of 5.1 is the cheat of 5.2 and 5.3: the same villager, drawn with a small feathered cap, later a top hat. Nothing in the words says so. It gives floor 5 one antagonist, and it gives floor 6 somebody to catch.
- **Villagers answer to the plate.** While the plate is lower than it was when the beat began they look worried; while it is higher they look pleased. This replaces v1's hop when a villager is tapped: decoration no longer answers a tap (4.3).

### 3.2 The map

The world is 3000 by 1500 units, in plots of 1000 by 500. The camera (4.2) rests on one plot at a time and pans between them.

| Plot | Top-left corner | Holds | Beats |
|---|---|---|---|
| `lot` | 0, 0 | the toaster, then the building | 0.1, 0.2, and the building view in 1.5, the bridge and 5.8 |
| `field` | 1000, 0 | the field, the pile and its post, the works, the pipe and valve, the hamlet, the crank bench | 1.1 to 1.5 |
| `green` | 1000, 500 | the village ring, later the town; the Trader's bank and the works it funds | 5.1 to 5.3, 5.5 to 5.8 |
| `market` | 2000, 500 | six strangers in a ring | 5.4 |

The other five plots are for the other floors. Leave them as bare paper.

**The safe column.** A phone shows a slice of a plot 400 units wide. So everything a beat needs, meaning its live targets, its notes and whatever changes, sits within 200 units either side of the beat's focus. What lies further out is the rest of the village: it is there to be seen on a laptop and it is never needed.

`docs/frame-reference.html` lays out the field plot this way. Use its positions as the starting point for floor 1.

### 3.3 The plate

The plate is in the rail (4.7) and is always in view. It shows **how well one villager lives**, in helpings: 1.0 is exactly enough. The kernel computes it: `plate({ villagers, sacks, money, bank })`.

On floors 1 and 2 it is food per head, which v1 already drew in chapter 2. Later floors add helpings on top of food. The slice needs two, and both are toy numbers in `PLATE_EXTRAS` that the owner still has to approve (section 10):

- `money: 1`. One more helping once the coin has gone round the ring.
- `bank: 1`. One more while the bank stands. v1's stage note for 5.6 says the works stop being built when the bank fails, and this is that.

What the plate reads through the slice. Every row is a kernel test.

| When | Villagers | Sacks | On top of food | Plate |
|---|---|---|---|---|
| 1.1, as the field is tapped | 10 | 0 to 10 | | 0.0× to 1.0× |
| 1.2, after the harvest | 10 | 40 | | 4.0× |
| 1.3, the five valve stops | 10 | 40, 33, 25, 18, 10 | | 4.0, 3.3, 2.5, 1.8, 1.0× |
| The bridge | 30 | 40 | | 1.3× |
| 5.4, the coin has gone round | 30 | 40 | money | 2.3× |
| 5.5, the works is funded | 30 | 40 | money, bank | 3.3× |
| 5.6, the bank falls | 30 | 40 | money | 2.3× |
| 5.7, patched | 30 | 40 | money, bank | 3.3× |

- Draw the helpings to one decimal place: the top one may be part of a helping.
- The label is `plate_food` while the plate holds only food, and `plate_x` from 5.4 on.
- The fall from 4.0× to 1.3× at the bridge is floor 2 in one glance: three times the mouths, the same field. It gets no words in the slice.
- A sack given to the stranger in 5.1 leaves the pile at 39. The plate still reads 1.3×.

### 3.4 The building

The building stands on the lot, where chapter 0 sketched it, and a miniature of it is in the rail.

- **A floor is a block.** It carries the floor's name (`floor_1`) and, on a tag, the dependency that floor brought (`dep_1`: gas; `dep_5`: a promise). Unbuilt floors are dashed outlines, as in v1.
- **The player places it.** At the end of a floor's last beat the camera goes to the lot, and the block is dragged or tapped onto the building (`place_floor`). It lands with a thud and the miniature in the rail inks in.
- **Then one headline.** From floor 3 on, a card with a headline is dealt after the block lands, and the player drops it on a floor (`card_prompt`). The slice has one: Bitcoin, after floor 5.
- **Then the sentence so far.** v1 ends on a sentence in eight clauses. In v2 the player says it after every floor: the clauses earned so far appear under the building in soft ink, and holding (`breath_hold`) inks them in one at a time. After floor 1 that is `breath_1`. After floor 5 it is `breath_1` to `breath_5`.
- **It is the menu.** Tapping the building in the rail takes the camera to the lot. Tapping a built floor there goes to that floor's first beat.

### 3.5 Instrument one: the pile

A stock, a limit, and something that fills or takes. v1 has seven of these and draws each differently: the field, Malthus, the two levers, the raid and the take, tied hands, the pond, the rule switch. v2 builds it once, in `src/v2/instruments/pile.ts`, and floor 1 is its first use.

| Part | What it is | On floor 1 |
|---|---|---|
| The source | What fills the pile. | the field |
| The heap | The stock, drawn as countable things, with its count on it. | sacks, two to a row |
| The post | A scale beside the heap. The heap's top is always where the post says it is. | five units of height per sack |
| The cap | The limit, as a bar across the heap that it cannot rise above. | at 10, then at 40 |
| Flags | Bets and their answers, planted on the post. | 20, 10, 0 |

What it does: one thing arrives from the source; a thing that arrives above the cap bounces off it and crumbles; the cap slides and whatever is above it crumbles; the source refills the heap up to the cap. Every one of those is drawn, with a sound.

```ts
interface Pile {
  sync(state: { stock: number; limit: number }, animate?: boolean): Promise<void>;
  /** One more from the source. Over the limit it bounces off the cap and crumbles. */
  add(): Promise<'kept' | 'wasted'>;
  /** The cap slides to a new limit. Anything above it crumbles. */
  setLimit(limit: number): Promise<void>;
  /** The source fills the heap up to `stock`. */
  fillTo(stock: number): Promise<void>;
  /** Bet flags on the post, as live targets that share one ring. */
  flags(values: readonly number[]): Live[];
  /** After the world has answered: the bracket from the guess to the answer. */
  showGap(guess: number, answer: number): void;
  readonly source: Thing; readonly heap: Thing; readonly post: Thing; readonly cap: Thing;
}
```

The pile decides nothing. A floor file asks the kernel and tells the pile what to show.

### 3.6 Instrument two: the lines

People joined by lines, with something travelling. v1 has seven of these too, drawn as rings of 6, 12, 24 and 30, a scatter, a grid and a queue. v2 builds it once, in `src/v2/instruments/lines.ts`, and floor 5 is its first use.

- **One layout: a ring.** Villagers stand on a ring, each joined to the `k` on either side (`ringLinks(n, k)`). The village is 30 with `k` = 3, which is the ring the kernel already uses in chapter 3. The six strangers are a ring of 6 with `k` = 1.
- **A hub, when there is one.** Something in the middle that every villager has a line to. The bank is a hub.
- **Things travel one hop at a time,** 300 to 500 ms a hop (v1 4.7): a sack, a coin, a good, a word of gossip. Spreading follows `hopsFrom()`: wave by wave, so the player can see it run down the lines.
- **A crowd is the same ring from further away.** Up to 60, villagers are peeps; up to 200, blobs with eyes; beyond that, dots (v1 4.4). Past 2,000 draw about 1,500 dots and let each stand for several people. You and the cheat stay drawn as peeps at any size.

```ts
interface Lines {
  sync(state: { n: number; k: number; hub?: boolean }, animate?: boolean): Promise<void>;
  node(i: number): Thing;
  /** Something travels one line. */
  send(from: number | 'hub', to: number | 'hub', what: Token): Promise<void>;
  /** Something spreads wave by wave. Pass kernel.hopsFrom(). */
  spread(waves: number[][], what: Token, onReach?: (i: number) => void): Promise<void>;
  /** A villager's pose, from v1 4.4: 'not going along' turns their back. */
  pose(who: number | 'all', pose: PeepPose): void;
  /** Draw the ring as a town of `size`, with `heardShare` of it turned away, nearest the victims first. */
  crowd(size: number, heardShare: number, victims: readonly Point[]): Promise<void>;
}
```

The gestures it will need on later floors are a swipe that cuts a line (floor 3) and a dial that fades all of them (floor 7). Leave room for them. Do not build them.

### 3.7 What the village remembers

A persistent village is only worth having if it shows. In the slice:

- The pile, the works, the valve and the crank bench are still on the field when the camera passes over it at the bridge.
- The sack you gave the stranger is gone from the pile for good.
- The villagers who turned their backs on the cheat in 5.2 are the dark knot in the middle of the town in 5.3.
- The cheat keeps his top hat. Floor 6 takes it off him.
- Both patches stay bolted to the bank after 5.7.
- `choices.stranger` and `choices.run` are stored for floors 6 and 7 (section 7).

---

## 4. The frame

`docs/frame-reference.html` is a working sample of this section: one beat, 1.3, with the caption, the stage, the rail, the dock, the ring, notes, a flag bet, a miss shown as a distance, and Continue on space. Open it before you build anything, on a laptop and on a phone, and add `?reduce-motion` to see it still. It is a sample of the target and not code to keep: it has no engine and one beat written flat. The experience checks pass on it in all four test windows.

### 4.1 Layout

```
 laptop                                                     phone
┌──────────────────────────────────────────────────────┐   ┌──────────────────┐
│ footnotes · start over                        sound  │   │ footnotes   sound│
│                                                      │   │                  │
│ Caption: one thought, in a slot of fixed height.     │   │ Caption, up to   │
│ ┌──────────────────────────────────────┐             │   │ five lines.      │
│ │                                      │   (plate)   │   │ ┌──────────────┐ │
│ │  STAGE                               │    4.0×     │   │ │              │ │
│ │  height from the window              │             │   │ │    STAGE     │ │
│ │  width from what is left             │  ┌───────┐  │   │ │              │ │
│ │                                      │  │   7   │  │   │ │              │ │
│ │  ◌ the ring: one target at a time    │  │   :   │  │   │ └──────────────┘ │
│ │                                      │  │   1   │  │   │ (plate) ▢▢▢▢▢▢▢  │
│ └──────────────────────────────────────┘  └───────┘  │   │                  │
│ ←               [ continue → ]                       │   │ ←  [ continue →] │
│                  or press space                      │   └──────────────────┘
└──────────────────────────────────────────────────────┘
```

Sizes, in CSS pixels. `W` and `H` are the window's width and height.

| | Laptop | Phone: `W` < 760, or taller than wide |
|---|---|---|
| Top bar | 36 | 32 |
| Caption slot | 93: three lines of 22 px. 20 px when the frame is under 866 wide. | 120: five lines of 17 px. 16 px when the frame is under 366 wide. |
| Stage height | `H` − 217, kept between 280 and 760 | `H` − 278 |
| Stage width | `W` − 224, and no more than twice the height | `W` − 20 |
| Stage shape | never narrower than 4:5, never wider than 2:1 | the same |
| Rail | 176 wide, to the right of the stage | a row under the stage, 44 high, growing to 150 when there is height to spare |
| Dock | 68, at the bottom of the window | 64, at the bottom of the window |

- The caption slot, the stage and the dock have fixed sizes. Nothing that happens in a beat moves them.
- The caption's text sits at the bottom of its slot, on the stage. Its type size is the largest at which the longest line in the script (`f5_coin_after`, 191 characters) fits the slot. This was measured in the real font at thirteen window sizes from 360×640 to 1920×1080.
- With these numbers the stage is 60% of a 1280×800 window, 42% of 1366×650, 52% of 390×844 and 57% of 390×700.
- Landscape phones, under about 500 px of height, are not a target for the slice. Let the layout shrink and say so in `docs/PROGRESS.md`.

### 4.2 The camera

A shot is a **focus point in the world**, and usually nothing else. The stage always shows 500 units of height. Its width in units is `500 × stage width ÷ stage height`, which the layout keeps between 400 and 1000. So a phone and a laptop frame the same beat differently from one number, and no beat is laid out twice.

- A shot may also zoom out, for the overview at the bridge and for the lot.
- Camera moves take 500 to 700 ms and ease in and out. With reduced motion they cut.
- The scene is one SVG, and the camera is its `viewBox`.

### 4.3 The ring

One sign says "act here": a dashed ring drawn round the live target. It replaces the pointer cursor on villagers, the 20 bracketed instructions and the hover wiggle.

- **Pulse:** the way forward. Exactly one target, or one set of options, pulses at any time. When the beat is done the thing that pulses is Continue.
- **Idle:** a quiet, still ring on something that can still be played with but is not the way forward. The valve after the beat is done is an example.
- **Nothing else.** A thing with no ring has no pointer cursor, no hover state and no tap handler. Peeps' eyes may follow the pointer. That is all decoration does.
- **A choice shares one ring.** The three flags of a bet are three buttons inside one ring, because they are one decision.
- **The nudge.** If the player presses space or taps Continue's empty place before the beat is done, the ring jumps once, to show where to act.
- **The ring is the mark at rest.** It is visible without hovering, and with reduced motion it stands still and stays visible.
- A live target is a real HTML `<button>` laid over the drawing, at least 44 by 44 px, with a name from `aria.en.ts`. The drawing under it is never the hit area. v1's last commit had to add hit overlays to make clicks reliable in Firefox and WebKit. Here that is the rule from the start.

### 4.4 Gestures

Five, each with a tap and a keyboard form. The ring shows which one is wanted.

| Gesture | With a pointer | With a tap or a key | The ring shows |
|---|---|---|---|
| **Tap** | click or tap | Enter or space | a plain pulse |
| **Hold** | press and hold | hold Enter or space | an arc that fills |
| **Drag to** | drag the thing onto its place | tap the thing, then tap the place. Enter takes it straight there when there is only one place it can go. | a dashed line to the place |
| **Turn** | drag round the wheel | tap for one stop; arrow keys | a curved arrow |
| **Crank** | drag in circles | press and hold; hold a key | a circling arrow |

A dial is backed by a real `<input type="range">` (v1 4.6) and a hold by a real button, so keyboards and screen readers work.

### 4.5 Captions, notes and labels

- All three are HTML, never text inside the SVG, so they wrap, can be translated and can be read by a screen reader. Notes and labels sit in a layer over the stage and are pinned to world coordinates: they move with the camera.
- **Caption:** 22 px (17 on a phone), ink, left-aligned to the stage. It rises 6 px and fades in over 150 ms (v1 4.7). `aria-live="polite"`.
- **Note:** 18 px (16 on a phone), ink, no box, at most 232 px wide (196 on a phone), with a paper-coloured halo so it reads over the drawing. It is placed beside its thing and is never allowed to leave the stage.
- **Label:** 15 to 17 px. The count on a heap, the name on a pipe, the number on a flag, the name of a gesture.
- Numerals that come straight from the kernel, such as a purse's total or the coins in a vault, may be drawn without a words id. Everything else on screen is a words id.

### 4.6 The dock

- **Continue** is in the middle of the dock and nowhere else. Its place is kept while it is hidden. It appears when the beat's last step is done, pulses, and takes the keyboard focus.
- **Space, Enter or the right arrow** continues. On a laptop `ui_space` sits under the button, and hides while the button has keyboard focus.
- **Back** is a small arrow at the left of the dock (`ui_back`). It returns to the start of the previous beat with the village as it was then. It never undoes a bet or a stored choice.
- On a phone a long label wraps to two lines, so the button never runs under the back arrow. All 17 labels in the slice were measured in the frame sample.
- **Focus.** When a step starts, focus goes to its target if it has one target, and to the stage if it is a choice. So the key that pressed Continue can never also make a bet.

### 4.7 The rail

The plate (3.3) with its label, and the building (3.4). Both are always in view. On a phone the rail is a row under the stage: a small plate, its label and seven small blocks. Where a tall phone has height to spare it goes to the rail, and both are drawn larger.

### 4.8 What changes in v1's section 4

- **4.6 Controls** is replaced by 4.3, 4.4 and 4.6 here. Bet buttons, the dial, the switch and the hold button no longer exist as separate controls beside the stage.
- **4.10 Layout** is replaced by 4.1.
- **4.11 Accessibility** stands, with three changes. Focus moves as in 4.6 here. "A button that picks one for you" is gone, because the ringed target is always reachable with Tab. And `aria.en.ts` now also names every live target.
- **4.8 Small things:** a tapped peep no longer hops. Everything else stands.

---

## 5. Architecture

### 5.1 Files

```
v2/index.html                          new entry page: /world/v2/
v2/sketchbook/index.html               new entry page: /world/v2/sketchbook/
src/v2/main.ts
src/v2/world.ts                        the village's state: one plain object, saved and restored
src/v2/beat.ts                         the beat runner: act, choose, bet, captions, notes, Continue, back
src/v2/frame.ts                        caption slot, stage, rail, dock; sizes from the window (4.1)
src/v2/scene.ts                        the one SVG, its layers, the camera, the things that persist
src/v2/live.ts                         live targets and the ring (4.3), gestures (4.4)
src/v2/notes.ts                        notes and labels pinned to world coordinates (4.5)
src/v2/rail.ts                         the plate and the building
src/v2/instruments/pile.ts             3.5
src/v2/instruments/lines.ts            3.6
src/v2/floors/f0.ts f1.ts fx.ts f5.ts  beats only
src/v2/content/words.en.ts             provided; generated from section 6
src/v2/content/aria.en.ts              stage descriptions and target names (v1 4.11)
src/v2/config.ts                       timings (5.4)
src/v2/styles/frame.css
src/v2/pages/sketchbook.ts             the frame and both instruments in every state: /world/v2/sketchbook/
e2e/v2/feel.ts                         provided
e2e/v2/frame-reference.spec.ts         provided
e2e/v2/feel.selftest.spec.ts           provided
e2e/v2/f0.spec.ts f1.spec.ts f5.spec.ts
```

Used from v1 as they are: `src/sim/kernel.ts`, `src/draw/`, `src/engine/tween.ts`, `src/engine/sfx.ts`, `src/config.ts`. `src/engine/words.ts` reads v1's words file: give it a way to be handed a table, and leave what v1 imports from it unchanged. Add the two new entry pages to the inputs in `vite.config.ts`, and mark both `noindex`.

### 5.2 The world

v1's kernel has the rules and nothing holds the state. v2 holds it in one plain object.

```ts
interface World {
  version: 2;
  beat: BeatId;                               // where the player is. A reload starts this beat again.
  furthest: BeatId;
  floors: number[];                           // blocks on the building, in the order placed
  bets: Partial<Record<SliceBet, string>>;    // never rolled back
  choices: { stranger?: 'trade' | 'keep'; run?: 'first' | 'late' | 'stayed' };   // never rolled back
  field: { recipe: boolean; gas: number; sacks: number };
  heat: 'cold' | 'burning';
  village: { size: number };                  // HAMLET, then TOWN_SIZES[0] from the bridge on
  town: { size: number };                     // one of TOWN_SIZES
  cheat: { shunned: boolean; topHat: boolean };
  money: boolean;                             // the coin has gone round
  bank: { state: 'none' | 'open' | 'failed'; patches: Array<'lender' | 'insurance'> };
  sound: boolean;
}
```

Rules:

- **The scene is drawn from the world.** Every thing that persists has `sync(world, animate)`, which draws it as that world says. `scene.sync(world)` is called on load, on a deep link and on back. If a thing cannot be drawn from the world alone, the world is missing a field.
- **A beat ends by settling.** Each beat has a pure function `settle(world, picks)` that returns the village as the beat leaves it. It is the only place a beat changes the world. It is also how deep links and tests get a village: fold `settle` over the earlier beats with default picks.
- **Nothing derived is stored.** The limit is `fieldLimit(field.recipe, field.gas)`. The plate is `plate(...)`. Ask the kernel each time.
- **Back** restores the snapshot taken when the previous beat began, except `bets` and `choices`.
- One `localStorage` key, `seven_floors_v2`, versioned. v1's key is not touched.

### 5.3 Beats

A beat is an object with an `async` function that reads like its script.

```ts
interface Beat {
  id: BeatId;                 // matches the id in section 6
  floor: number;
  shot: Shot;                 // where the camera rests when the beat starts
  btn: WordId;                // Continue's label
  run(b: BeatCtx): Promise<Picks | void>;
  settle(world: World, picks: Picks): World;
}
```

`BeatCtx` is everything a beat may use:

| | |
|---|---|
| `b.world` | the village as the beat began. Read only. |
| `b.caption(...ids)` | replaces the caption |
| `b.note(thing, id, vars?)`, `b.label(thing, id, vars?)` | pins words beside a thing; returns a handle with `set` and `remove` |
| `await b.act(thing, gesture?)` | rings one thing, waits for the gesture, takes the ring off |
| `await b.choose(things)` | rings a set of options as one choice and returns the one taken |
| `await b.bet(id, options, q)` | shows the question as a note, runs a choice, stores it and plants the flag. The beat shows the reaction. |
| `b.verdict(id)` | after the world has answered: `ui_bet_right`, `ui_bet_gap` or `ui_bet_wrong` on the flag (2.3) |
| `await b.camera(shot)` | moves the camera |
| `b.kernel`, `b.sfx`, `b.tween`, `b.wait` | as in v1 |

Rules:

- **`act`, `choose` and `bet` are the only ways to wait for the player.** They are what puts the ring on a thing and what takes it off. This is how rule 5 of section 0 is kept without anyone remembering it: a floor file cannot make something tappable and forget to mark it, or leave it tappable afterwards.
- A beat file contains no number the kernel owns and no string. Both are v1's rules.
- When `run` resolves, the runner settles the world, saves, shows Continue and moves focus to it.
- Leaving a beat by back, by the building or by a deep link aborts it: `act`, `tween` and `wait` reject, the runner catches that and calls `scene.sync` with the world it is going to.

The beat in the frame sample, written this way:

```ts
export const f1_gas: Beat = {
  id: 'f1_gas', floor: 1, shot: { plot: 'field', x: 500 }, btn: 'f1_gas_btn',

  async run(b) {
    const { pile, valve } = b.scene.field;
    const K = b.kernel;
    b.caption('f1_gas_top');

    const guess = await b.bet('f1_gas', pile.flags(K.SLICE_BET_OPTIONS.f1_gas.map(Number)), 'f1_gas_q');
    const hint = b.note(valve, 'f1_gas_turn');            // the reaction: it sends them to the valve

    for (const gas of K.GAS_STOPS.slice(1)) {             // four turns down. The world answers.
      await b.act(valve, 'turn');
      await valve.set(gas);
      await pile.setLimit(K.fieldLimit(true, gas));       // the cap slides, sacks crumble, the plate follows
    }
    pile.showGap(Number(guess), K.fieldLimit(true, 0));
    b.verdict('f1_gas');
    b.caption('f1_gas_after');

    hint.set('f1_gas_reopen');                            // the goal, stated
    for (const gas of [...K.GAS_STOPS].reverse().slice(1)) {
      await b.act(valve, 'turn');
      await valve.set(gas);
      await pile.setLimit(K.fieldLimit(true, gas));
      await pile.fillTo(K.fieldLimit(true, gas));         // the Farmer refills it
    }
    hint.remove();
    valve.stayPlayable();                                 // a quiet ring: still a toy
  },

  settle: (world) => ({ ...world, field: { ...world.field, gas: 1, sacks: 40 } }),
};
```

The `40` in `settle` is there to keep the example short. In the build it is `fieldLimit(true, 1)`.

The types this section and section 3 name without defining (`Thing`, `Live`, `Token`, `Point`, `PeepPose`, `Shot`, `Picks`, `BeatId`) are yours to define. Keep them small.

### 5.4 Timings

In `src/v2/config.ts`, and divided by ten under `?fast` as in v1.

| What | Time |
|---|---|
| Something travels one line | 300 to 500 ms (v1 4.7) |
| Gossip, each hop | 350 ms |
| A season played by hand | 600 ms |
| A season while held | 350 ms |
| A cascade | from 600 ms a step down to 60 (v1 4.7) |
| The crank bet appears | after 4 s of cranking |
| The crank's verdict | at 10 s of cranking |
| The bank run | see beat 5.6 |

"Cranking" means the pointer is circling the crank or a key is held. Time spent doing neither is not counted.

### 5.5 What the kernel gained

All at the end of `src/sim/kernel.ts`, under a marked line. Nothing above the line changed. Each has tests in `kernel.v2.test.ts`.

| Export | What it is for |
|---|---|
| `TOASTER` | 0.2: the two counters, and how long his toaster ran |
| `GAS_STOPS`, `HAMLET` | 1.3: the valve's five stops. The ten mouths the field feeds. |
| `PLATE_EXTRAS`, `plate()` | the plate (3.3) |
| `ringLinks()`, `hopsFrom()` | the ring of the lines, and how something spreads along it |
| `TOWN_SIZES`, `cheatSeasons()`, `cheatBeatsHonest()`, `gossipReachShare()` | 5.2 and 5.3: `cheatHaulBySeason` with its workings shown, season by season |
| `ringSwap()`, `coinRingFrom()` | 5.4: who refuses a swap and what they say; the coin dropped on any stranger |
| `BANK`, `bankRunJoiningAt()` | 5.5 to 5.7: the twenty coins and the 2 kept back; `bankRun` with the player free to get in line at any moment |
| `STAMP_TARGETS`, `stampIsRight()` | 1.5 and 5.8 |
| `SLICE_BET_OPTIONS`, `sliceBetAnswer()` | the six bets |

If a beat needs something the kernel does not return, add a function and a test there. That is v1's rule and it has not changed.

### 5.6 Hooks for tests and debugging

Build these in V1. The experience checks need them and nothing else.

- `<html data-beat="f1_gas" data-step="2" data-done="false">`. `data-step` counts the beat's `act`, `choose` and `bet` calls.
- `data-testid`: `stage`, `caption`, `dock`, `continue`, `rail`, `plate`, `building`. The top bar is a `<header>`. The checks let a pointer cursor and a live control exist in the header, the dock and the rail, and nowhere else outside the stage.
- Every live target has `data-live="pulse"` or `data-live="idle"`, and nothing else has `data-live`. Options of one choice share a `data-ring-group`.
- Every note has `data-note`. Every label has `data-label`. The one-breath sentence has `data-breath`.
- `?beat=f5_run` opens any beat, with the village settled up to it. `?debug`, `?mute`, `?reduce-motion` and `?fast` are as in v1 5.7.
- In development `window.__game` exposes `{ beat, step, world, lastKernelResult }`.

### 5.7 Tests

- `npm run test`: v1's 70 unit tests and the slice's 57 kernel tests. Add unit tests for `settle`: fold the slice with default picks and check the village at each beat.
- `npm run e2e`: one spec for each of `f0`, `f1` and `f5`. For every beat: play it; assert the numbers section 6 names; call `expectFeel` at the start of every step and when the beat is done; take `stageShot` at the start and call `expectStageChanged` at the moment the beat's event has just happened; call `expectDecorationInert` once per beat. Run every beat in the four windows in `WINDOWS`, with `?reduce-motion`.
- The two provided specs open `docs/frame-reference.html` as a file and run in Chromium only. They need no server.
- `npm run check` now also runs `words:v2:check` and `words:v2:audit`. `ids:check:v2` lists the v2 strings not yet used and does not fail. Take `--report-only` off it in V4.

### 5.8 Words

- `npm run words:v2` regenerates `src/v2/content/words.en.ts` from section 6 of this file. The format is v1's (5.5): `*bold*`, `[name]`, `{farmer}`.
- Every function that puts words on screen takes a `WordId` from that file, with no casts. Then a missing id is a type error.
- `npm run words:v2:audit` fails if a line that 6.3 does not list has drifted from v1's wording. `-- --list` prints the lines the owner has to review.
- `src/v2/content/aria.en.ts` is yours to write, on v1's terms: it describes what is on the stage and names each live target, and it adds no facts.

---

## 6. The script

### 6.1 How to read it

Every beat has an id, the move it makes (2.1), where the camera rests, what is on the stage, numbered steps, when it is done and what it settles (5.2). Words lines are in v1's form: an id, then the text. Everything between the two markers is read by the generator, so keep the format.

- A **step** is one thing the player does, or one thing the world does in answer. Steps happen in the order written.
- **Caption**, **note** and **label** mean what 2.4 says. A step names the words it shows and where they go.
- `…_top` is a beat's first caption and `…_after` its last. `…_q` is a bet's question. `…_o_<x>` are its options, which are labels on the things the player chooses between. `…_r` is the reaction, shown as soon as the player has chosen. `…_btn` is Continue's label.
- **BET** names the bet's id. **Right answers are marked ✔ in the beat notes, never in the words.**
- "Ringed" means it is the step's live target (4.3). Where a step names no gesture, it is a tap.
- A number in a beat note is there so you can check your work against it. Every one comes from the kernel and has a test in `kernel.v2.test.ts`. None is to be typed into a floor file.
- Whole numbers of 1,000 and over are shown with commas. The plate is shown to one decimal place.

<!-- WORDS:START -->

### Shared: the cast

- `cast_farmer` — the Farmer
- `cast_midwife` — the Midwife
- `cast_tinkerer` — the Tinkerer
- `cast_pinmaker` — the Pin-maker
- `cast_trader` — the Trader
- `cast_bandit` — the Bandit
- `cast_sheriff` — the Sheriff
- `cast_storyteller` — the Storyteller

### Shared: the frame

- `ui_notes` — footnotes
- `ui_restart` — start over
- `ui_sound_on` — sound on
- `ui_sound_off` — sound off
- `ui_back` — back one beat
- `ui_space` — or press space
- `ui_you` — you
- `ui_bet_right` — you called it
- `ui_bet_wrong` — not this time
- `ui_bet_gap` — you said [guess] · it was [answer]
- `ui_tried` — tried [n] of [m]
- `plate_food` — food per head: [x]×
- `plate_x` — [x]×
- `meta_title` — Seven Floors: a playable guide to how the world actually works

### Shared: the building

- `floor_1` — 1. Stuff
- `floor_2` — 2. People
- `floor_3` — 3. Know-how
- `floor_4` — 4. Work
- `floor_5` — 5. Coordination
- `dep_1` — gas
- `dep_5` — a promise
- `place_floor` — put the floor on the building
- `stamp_limit` — HARD LIMIT
- `stamp_invention` — ONE INVENTION
- `stamp_dependency` — NEW DEPENDENCY
- `breath_hold` — hold to say it in one breath
- `breath_1` — A handful of materials and a lot of energy
- `breath_2` — keep 8 billion people alive,
- `breath_3` — who know how to do things no single one of them understands,
- `breath_4` — so they split up the work,
- `breath_5` — which means trusting strangers,
- `card_prompt` — Which floor is this on?
- `card_bitcoin` — Bitcoin
- `card_r_bitcoin` — Floor 5. Trust by design: a ledger nobody owns.
- `card_wrong` — Not quite. Try another floor.
- `bets_tally` — You called [n] of [m] bets.

### Chapter 0: the dare

#### 0.1 Title `f0_title`

Shot: the lot. Stage: v1's title scene. A dozen villagers wander the paper and a small toaster in the middle pops a slice every few seconds. In v2 neither answers a tap. The title, the subtitle and `f0_meta` are notes on the stage. The only live thing is the dock: `f0_title_btn`, or `f0_continue_btn` when there is a saved game. Start over is in the top bar, as always. The page's title is `meta_title`, and the page is marked `noindex`: it is not to be found until gate C has passed.

- `f0_title` — SEVEN FLOORS
- `f0_subtitle` — a playable guide to how the world actually works
- `f0_meta` — test slice: floors 1 and 5
- `f0_title_btn` — let's make breakfast →
- `f0_continue_btn` — pick up where you left off →

#### 0.2 The dare `f0_dare`

One scene and one Continue, where v1 had three slides. Shot: the lot, focus 500. Kernel: `TOASTER`.

On stage: a cheap toaster on a crate. Further right, an empty lot with a small sign.

1. Caption `f0_dare_top`. Note beside the toaster: `f0_dare_took`. Tap the toaster three times. A panel comes off at each tap, and on the third it bursts into its parts, which drift out and settle in a heap. A label on the heap, `f0_dare_count`, runs up to 400 and 100.
2. When the count lands: caption `f0_dare_made`. His toaster stands where the cheap one was, lumpy and melted-looking, with a plug lying beside a socket. Note by the plug: `f0_dare_plug`. Drag the plug to the socket.
3. It glows for a real five seconds, with the seconds counting on it, then slumps with a puff. The wait is the point. Note beside it: `f0_dare_died`. Caption `f0_dare_q`. The lot is ringed. Tap it.
4. Seven dashed floors sketch themselves on the lot, one above another, and the camera pulls back to take them in. A miniature of them appears in the rail, under an empty plate. Caption: `f0_dare_answer` and `f0_dare_climb`, together.

Done when the floors have drawn. Settles nothing.

- `f0_dare_top` — In 2009, a design student named Thomas Thwaites decided to build a toaster from scratch. Not from parts. *From rocks.*
- `f0_dare_took` — First he took apart the cheapest toaster he could find: £3.94.
- `f0_dare_count` — [parts] parts · about [materials] materials
- `f0_dare_made` — He smelted iron ore in a microwave. He cooked up plastic. Nine months and over £1,000 later, he had something that looked like a melted cake.
- `f0_dare_plug` — He plugged it in.
- `f0_dare_died` — It ran for about five seconds. Then it destroyed itself.
- `f0_dare_q` — No single human being knows how to make a toaster. So how can you buy one for £3.94?
- `f0_dare_answer` — The answer is a building with seven floors. Each floor only exists because the floor below it runs into a problem.
- `f0_dare_climb` — Let's climb it by making the simplest breakfast there is.
- `f0_dare_btn` — one slice of toast →

### Floor 1: stuff

#### 1.1 The field `f1_field`

Moves: want, wall. Shot: the field, focus 500. Kernel: `fieldLimit`, `harvest`, `plate`, `HAMLET`. BET `f1_work` ✔ none.

On stage: the field, ten rows. Beside it an empty place for the pile, and the post with its cap at 10. Along the bottom the hamlet: ten villagers in a row, you in your scarf with `ui_you` over your head, the Farmer next to you. The plate reads 0.0×.

1. Caption `f1_field_top`. Note by the Farmer: `f1_field_help`. Tap the field. At each tap you and the Farmer swing, a sack flies to the pile, the label on the pile (`f1_field_count`) ticks and the plate gains a tenth. Ten taps.
2. At 10 the plants droop and the pile is touching the cap. The note becomes the bet: `f1_field_q`, with its three options as chips beside the post, in one ring. The reaction is the same for all three: `f1_field_r`.
3. Tap the field again. Each sack bounces off the cap and crumbles. A label on the cap counts them (`f1_field_wasted`), and five small tally marks beside it fill one by one, so the player can see how many are wanted.
4. After five: caption `f1_field_limit`. Note on the cap: `f1_field_after`. `b.verdict('f1_work')`.

Done after five wasted taps. The field stays playable and goes on counting. Settles: 10 sacks in the pile.

This is the first decision in the game, on its third screen. It is an easy one on purpose: it teaches that a bet is settled by what happens next.

- `f1_field_top` — *FLOOR 1: STUFF.* You want toast. Toast needs wheat.
- `f1_field_help` — This is {farmer}. Help her work the field.
- `f1_field_count` — [sacks] of [limit] sacks
- `f1_field_q` — Say you work twice as hard next season. How much more wheat do you get?
- `f1_field_o_twice` — twice as much
- `f1_field_o_bit` — a bit more
- `f1_field_o_none` — none
- `f1_field_r` — Go on, keep tapping.
- `f1_field_wasted` — wasted taps: [n]
- `f1_field_limit` — That's all the soil will give. Plants need nitrogen. The air is 78% nitrogen, but it's locked up tight and plants can't use it.
- `f1_field_after` — A hard limit doesn't care how hard you work.
- `f1_field_btn` — so what moved it? →

#### 1.2 The recipe `f1_recipe`

Move: fix. Shot: the field, focus 500. Kernel: `fieldLimit(true)`, `plate`.

1. Caption `f1_recipe_top`. A crate lands beside the field with a thud, a recipe pinned to it. Tap it.
2. The works builds itself above the field: a chimney, a tank, a thin pipe down to the field and a thick one running off to the right, with a valve wheel on it and the label `f1_gas_label`. The cap slides up the post from 10 to 40. The field turns lush. Caption `f1_recipe_story`.
3. The field is ringed for a hold, with the label `f1_recipe_hold`. Hold it: sacks stream to the pile until it reaches 40, and the plate climbs to 4.0×. Letting go pauses.
4. At 40: caption `f1_recipe_after`.

Done when the pile is at 40. Settles: the recipe, and 40 sacks.

- `f1_recipe_top` — Try the recipe.
- `f1_recipe_story` — For most of history the fixes were manure, beans, and bird poop shipped across oceans. Then, in 1909, a chemist got air and hydrogen to combine into ammonia. Fertilizer, from thin air.
- `f1_recipe_hold` — hold to harvest
- `f1_recipe_after` — Fertilizer made this way now grows the food for roughly half of everyone alive.
- `f1_recipe_btn` — what's the catch? →

#### 1.3 The gas `f1_gas`

Move: price. Shot: the field, focus 500. Kernel: `GAS_STOPS`, `fieldLimit`, `plate`. BET `f1_gas` ✔ 10. This is the beat in `docs/frame-reference.html`.

1. Caption `f1_gas_top`. Note above the valve: `f1_gas_q`. Three flags on the post, at 20, 10 and 0, in one ring. Tap one. It stays; the other two fade.
2. The note becomes `f1_gas_turn`, which is this bet's reaction. Turn the valve: four stops down. At each stop the cap slides, the sacks above it crumble, and the count and the plate follow. The pile reads 40, 33, 25, 18, 10. The plate reads 4.0, 3.3, 2.5, 1.8, 1.0×.
3. Shut. A bracket is drawn from the player's flag to the cap, with `ui_bet_gap` or `ui_bet_right` as its label. Caption `f1_gas_after`. The note becomes `f1_gas_reopen`: the goal, said out loud.
4. Turn it back, four stops. The cap rises and the Farmer refills the pile behind it. The bracket's label goes when the pile starts back. The flag and the bracket stay.

Done when the valve is fully open again. The valve stays playable. Settles: gas open, 40 sacks.

Nobody starves in this beat. Ten sacks feed ten villagers, which is what the field gave before the recipe, and that is why 10 is the answer. The version where people go hungry needs forty mouths and belongs to floor 2.

- `f1_gas_top` — The hydrogen comes from natural gas. So a good share of the protein in your body was, a few steps back, fossil gas.
- `f1_gas_label` — gas
- `f1_gas_q` — Shut the gas all the way. Where does the pile end up?
- `f1_gas_o_20` — 20
- `f1_gas_o_10` — 10
- `f1_gas_o_0` — 0
- `f1_gas_turn` — Turn the valve.
- `f1_gas_after` — One invention moved the limit. It also created a brand-new dependency.
- `f1_gas_reopen` — Better turn it back on.
- `f1_gas_btn` — and toast needs one more thing →

#### 1.4 Heat `f1_heat`

Moves: wall, then fix. Shot: the field, focus 800. Kernel: `crankWh`, `crankMinutesForToast`. BET `f1_heat` ✔ 25 minutes.

On stage: a bench with a hand crank wired to a toaster, a slice in it, and a meter with the label `f1_heat_meter`. Under the meter, a short scale with three notches.

1. Caption `f1_heat_top`. Note by the crank: `f1_heat_do`. Crank. The meter's number is `crankWh()` of the seconds cranked so far, to one decimal place. It hardly moves.
2. After four seconds of cranking the bet appears beside the meter: `f1_heat_q`. The three notches take their labels, `f1_heat_o_30s`, `f1_heat_o_3m` and `f1_heat_o_25m`, in one ring. Tap one to plant a flag. Reaction: `f1_heat_r`.
3. Keep cranking. At ten seconds: caption `f1_heat_ten`. A marker on the scale slides to where `crankMinutesForToast()` puts it, which is the 25-minute notch. `b.verdict('f1_heat')`. A spoon of diesel appears on the bench, ringed, with the label `f1_heat_diesel`.
4. Tap the spoon, or drag it to the burner. The meter fills at once and the toaster glows. Caption `f1_heat_after`.

Done when the diesel is burning. The crank stays playable, and it is honest: anyone who cranks all the way to 42 watt-hours gets the same glow. Settles: heat.

There is no button that stands in for cranking. v1 gave "Ten seconds of hard cranking" after one and a sixth turns of the handle, or 20 clicks.

- `f1_heat_top` — Heat. Browning one slice takes about 40 watt-hours. Say you make that yourself, on a hand crank.
- `f1_heat_do` — Crank it.
- `f1_heat_meter` — [wh] of 42 watt-hours
- `f1_heat_q` — How long do you crank?
- `f1_heat_o_30s` — 30 seconds
- `f1_heat_o_3m` — 3 minutes
- `f1_heat_o_25m` — 25 minutes
- `f1_heat_r` — Keep cranking.
- `f1_heat_ten` — Ten seconds of hard cranking: about a quarter of a watt-hour. Only 25 minutes to go.
- `f1_heat_diesel` — burn a spoonful of diesel instead
- `f1_heat_after` — A litre of fuel does roughly the work of a week of strong human muscle. To a first approximation, that's what changed after 1800. *Wealth is energy put to work.*
- `f1_heat_btn` — so that's floor 1 →

#### 1.5 Floor 1 done `f1_name`

Move: name it. Shot: the field, focus 500. Then the lot. Kernel: `STAMP_TARGETS`.

1. Caption `f1_name_top`. A rubber stamp and an ink pad sit at the bottom of the stage. Tap the stamp three times. Each tap thumps one line onto the thing it names, as a note: `f1_name_1` on the post's cap, `f1_name_2` on the works, `f1_name_3` on the valve. On this floor the stamp finds its own target. On floor 5 the player aims it.
2. The camera goes to the lot. A block sits at the foot of the building: `floor_1`, with the tag `dep_1`, and the label `place_floor`. Drag it onto the building.
3. Under the building `breath_1` appears in soft ink, with the label `breath_hold`. Hold: it inks in.
4. Caption `f1_name_after`.

Done when the clause is inked. Settles: floor 1 is on the building.

- `f1_name_top` — Three things just happened. You'll see them again and again:
- `f1_name_1` — 1. There was a *HARD LIMIT*.
- `f1_name_2` — 2. *ONE INVENTION* moved it.
- `f1_name_3` — 3. The fix created a *NEW DEPENDENCY*.
- `f1_name_after` — So that's the stuff. But stuff doesn't want anything. A sack of wheat has no plans.
- `f1_name_btn` — who is all this for? →

### The bridge (slice only)

#### The bridge `fx_bridge`

Floors 2, 3 and 4 in one screen, so that floor 5 has a village of thirty to happen in. Shot: the whole map. Kernel: `plate`, `TOWN_SIZES`.

1. The camera pulls back over the whole map: the lot with the building on it, the field with everything the player made, bare paper elsewhere. Caption `fx_bridge_top`. At the bottom of the stage is the sentence so far: `breath_1` in ink, then `breath_2`, `breath_3` and `breath_4` in soft ink, with the label `breath_hold`. Hold.
2. As each clause inks in, a grey block lands on the building with its name (`floor_2`, `floor_3`, `floor_4`) and no tag. With the first of them the hamlet becomes a village of thirty, standing in a ring on the green, and the plate falls from 4.0× to 1.3×.

Done when the three clauses are inked. Settles: a village of thirty.

- `fx_bridge_top` — Floors 2, 3 and 4 aren't in this slice. Here they are in one breath.
- `fx_bridge_btn` — on to floor 5 →

### Floor 5: coordination

#### 5.1 The stranger `f5_stranger`

Moves: want, wall. Shot: the green, focus 500. A free choice: stored, not scored.

On stage: the village of thirty in a ring round the green, joined by faint lines. You are at the bottom of the ring with `ui_you` over your head and one of the pile's sacks beside you. Above you, the faint outline of a toaster. Just outside the ring stands a stranger in a feathered cap, holding pins.

1. Caption `f5_stranger_top`. Note between the two of you: `f5_stranger_q`. Two chips beside your sack, in one ring: `f5_stranger_o_trade` and `f5_stranger_o_keep`.
2. Trade: your sack slides across to him. He looks at it, looks at you, and strolls off with the sack and the pins. Note where he stood: `f5_stranger_r_trade`. Keep: you hug the sack, he shrugs and strolls off, and the toaster over your head fades. Note: `f5_stranger_r_keep`.
3. When he has gone: caption `f5_stranger_after`.

Done when he has left the stage. Settles: the choice. After a trade the pile is one sack shorter for good.

- `f5_stranger_top` — *FLOOR 5: COORDINATION.* A stranger offers you pins tomorrow for your wheat today.
- `f5_stranger_q` — Hand it over?
- `f5_stranger_o_trade` — trade
- `f5_stranger_o_keep` — keep your wheat
- `f5_stranger_r_trade` — They kept the wheat. Why wouldn't they? You'll never see them again.
- `f5_stranger_r_keep` — Sensible. Also: no pins, no toaster, no toast.
- `f5_stranger_after` — Using a market isn't free. You have to find the right person, agree on terms, and make sure they keep their word. The last one is the hard part.
- `f5_stranger_btn` — fix one: gossip →

#### 5.2 Gossip `f5_gossip`

Move: fix. Shot: the green, focus 500. Kernel: `TRADE`, `cheatSeasons(30)`, `ringLinks(30)`, `hopsFrom`. BET `f5_gossip` ✔ an honest villager.

On stage: the same ring. The stranger has moved in and stands in it, two places to your right. In the middle of the green are a season clock with ten notches, labelled `f5_gossip_season`, and two purses, yours and his, both at 0.

1. Caption `f5_gossip_top`. The neighbour on your left is ringed. Tap them. A sack goes along the line between you, a good comes back, and +2 rises over each of you. Your purse reads 2. This is season 1.
2. In the same season the cheat turns to the neighbour on your right, takes their good and gives nothing back. His purse reads 3, and −1 rises over his victim. Note beside him: `f5_gossip_cheat`.
3. The bet. Note in the middle: `f5_gossip_q`. Its options are the two purses, in one ring, labelled `f5_gossip_o_cheat` and `f5_gossip_o_honest`. Tap one to plant a flag. Reaction: `f5_gossip_r`. At this moment he is ahead, 3 to 2.
4. The victim is ringed, with the label `f5_gossip_tell`. Tap them. A word of gossip runs out along the lines in the waves `hopsFrom()` gives, 350 ms a hop: five hops and all 29 have heard. Each villager it reaches turns their back on him.
5. Seasons 2 to 10 are the player's. Your neighbour is ringed and each tap is a season: you trade and your purse gains 2, while he tries the next villager round the ring and is refused. The first two seasons play in full, about 600 ms each. The rest are as quick as the taps. Nine taps.
6. After season 10 the purses stand side by side, 3 and 20. Note: `f5_gossip_result`. `b.verdict('f5_gossip')`. Caption `f5_gossip_after`.

Done after season 10. Settles: the village has turned its back on him, and stays that way.

The fix is the player's own verb here. In v1 the gossip flashed by itself and all 29 changed pose in one frame.

- `f5_gossip_top` — In a village of 30, everybody knows everybody. An honest trade earns each side 2.
- `f5_gossip_cheat` — One villager cheats on every trade and grabs 3.
- `f5_gossip_q` — After ten seasons, who's richer?
- `f5_gossip_o_cheat` — the cheat
- `f5_gossip_o_honest` — an honest villager
- `f5_gossip_r` — Let's see.
- `f5_gossip_tell` — Tell the village.
- `f5_gossip_season` — season [n]
- `f5_gossip_result` — The cheat: [a]. An honest villager: [b].
- `f5_gossip_after` — Cheat once, lose a lifetime of business. In the 11th century, traders worked the whole Mediterranean this way, on letters and gossip.
- `f5_gossip_btn` — so why isn't that enough? →

#### 5.3 The town `f5_town`

Move: price. Shot: the green, focus 500. Kernel: `TOWN_SIZES`, `cheatSeasons`, `gossipReachShare`, `cheatBeatsHonest`. BET `f5_town` ✔ the cheat.

On stage: as 5.2 left it. Now a dashed circle is drawn round his last victim: how far one person's gossip reaches. In the village it takes in everybody. A signpost stands at the village's edge with the label `f5_town_sign`.

1. Caption `f5_town_top`. The purses and the clock empty. Note: `f5_town_q`, with [n] as 10,000. The options are the two purses again. Reaction: `f5_town_r`.
2. The signpost is ringed, with the note `f5_town_grow`. Drag it outward, or tap it: 150, then 1,000, then 10,000. At each size the view pulls back, the villagers shrink to blobs and then to dots, and the thirty who know him stay a dark knot in the middle. The gossip circle keeps its size in people, so on the stage it shrinks to `gossipReachShare()` of the town's area. At 10,000 that is 1.5%.
3. Season 1: he cheats a fresh stranger and his purse reads 3, yours 2. His victim is ringed. Tap them to tell: the dots inside their gossip circle go dark. Season 2: the same again somewhere else in the town. His purse reads 6.
4. The clock is ringed for a hold, with the label `f5_town_run`. Hold. Seasons 3 to 10 run at 350 ms each. Every season another patch goes dark and he finds somebody outside all of them. His purse reads 9, 12, 15, 17, 20, 23, 25, 28. Yours ends on 20. The dark part of the town is always `heardShare` from the kernel: 14% at the end.
5. He puts on a top hat. Label by the purses: `f5_town_bars`. `b.verdict('f5_town')`. Caption `f5_town_wins`.

Done after season 10 at 10,000. The signpost stays playable: at any other size the ten seasons run by themselves in about a second, and the label reads 3, 3, 16 or 30 for him against 20. Settles: the town's size, and his top hat.

It is the same bet on the same toy, and the answer has turned over. A player who was right in 5.2 for the wrong reason finds out here.

- `f5_town_top` — Gossip has a reach. A person can keep track of roughly 150 others.
- `f5_town_q` — The town grows to [n]. Same ten seasons. Who's richer now?
- `f5_town_o_cheat` — the cheat
- `f5_town_o_honest` — an honest villager
- `f5_town_r` — Let's see.
- `f5_town_grow` — Grow the town.
- `f5_town_sign` — a town of [n]
- `f5_town_run` — hold to run the other eight
- `f5_town_bars` — cheat: [a] · honest: [b]
- `f5_town_wins` — Past a certain size there's always a fresh stranger who hasn't heard. Reputation only works where the gossip can reach.
- `f5_town_btn` — invention: money →

#### 5.4 The coin `f5_coin`

Moves: wall, then fix. Shot: the market, focus 500. Kernel: `ringSwap`, `coinRing`, `coinRingFrom`, `plate`. BET `f5_coin` ✔ 1.

On stage: six strangers in a ring. Each holds what they make, `f5_coin_good_1` to `f5_coin_good_6` in ring order, and has a thought bubble showing the next one's good. You stand below the ring.

1. Caption: `f5_coin_top` and `f5_coin_ring`, together. Note in the middle: `f5_coin_try`. The six goods are in one ring. Drag any good to any other stranger. `ringSwap()` says who refuses, and they say so in a speech bubble: `f5_coin_fail`. The good goes back. From the first drag on, the caption is `f5_coin_ring` alone.
2. After two refusals the bet appears, and dragging still works. Note: `f5_coin_q`. Three piles of coins lie at your feet, of 6, 3 and 1, in one ring. Tap a pile and it is yours; the other two go. The reaction depends on the pile: `f5_coin_r_6`, `f5_coin_r_3` or `f5_coin_r_1`.
3. One coin of your pile is ringed, with the label `f5_coin_do`. Drag it to any stranger. `coinRingFrom(6, start)` gives the six trades from there.
4. The stranger holding the coin is ringed. Tap: they buy from the next one. The coin goes forward along the line and the good comes back. Tap again for the second trade. The other four run by themselves at 450 ms each, and the coin is back where it started. Six thought bubbles are answered.
5. Note in the middle: `f5_coin_result`. Whatever is left of the player's pile lies unused at your feet with `ui_bet_gap` or `ui_bet_right` beside it (`b.verdict('f5_coin')`). The plate gains a helping: 2.3×. Caption `f5_coin_after`.

Done when the coin is home. Settles: money.

- `f5_coin_top` — Everything past 150 people is an invention. Here come two of the big ones.
- `f5_coin_ring` — Six strangers stand in a ring. Each makes one thing and wants what the next one makes.
- `f5_coin_try` — Try a swap.
- `f5_coin_good_1` — wheat
- `f5_coin_good_2` — flour
- `f5_coin_good_3` — bread
- `f5_coin_good_4` — pins
- `f5_coin_good_5` — cloth
- `f5_coin_good_6` — pots
- `f5_coin_fail` — "I don't want your [have]. I want [want]."
- `f5_coin_q` — How many coins does this ring need for everyone to get what they want?
- `f5_coin_o_6` — 6
- `f5_coin_o_3` — 3
- `f5_coin_o_1` — 1
- `f5_coin_r_6` — One each seems fair. Watch.
- `f5_coin_r_3` — Half? Watch.
- `f5_coin_r_1` — Bold. Watch.
- `f5_coin_do` — drop in one coin
- `f5_coin_result` — One coin. Six trades. And it's back where it started.
- `f5_coin_after` — The coin was never the point. It's a way of saying "this person gave something and is owed something back" without anybody needing to know them. *Money is trust you can hand to someone else.*
- `f5_coin_btn` — invention: the bank →

#### 5.5 The bank `f5_bank`

Move: fix. Shot: the green, focus 500. Kernel: `BANK` (20 depositors, 2 in the vault), `plate`.

On stage: the village ring at its first size, with the town a hint beyond it. In the middle of the green the Trader stands behind a counter with an open vault. She is a hub: a faint line runs from her to each of twenty villagers. Each of the twenty holds a coin, and you are one of them. The other ten have no coin and stand back in soft ink.

1. Caption `f5_bank_top`. Your coin is ringed. Drag it to the counter: it runs down your line into the vault and a slip comes back. The vault's count reads 1. Then one neighbour's coin is ringed: tap it. Then the other eighteen file in by themselves, faster and faster, and the count reads 20.
2. Caption `f5_bank_lend`. The vault is ringed. Tap it. Eighteen coins roll out of the back along a line to a building site beside the bank and turn into bricks: the toaster works goes up. Two coins stay. The plate gains a helping: 3.3×.
3. Caption `f5_bank_promise`. A note with a seal is pinned to the bank's wall: her promise. It is a thing on the stage from now on, and 5.8 needs it.

Done when the works is up. Settles: the bank is open.

- `f5_bank_top` — Twenty villagers leave a coin each with {trader}.
- `f5_bank_lend` — She keeps 2 in the vault and lends the other 18 to build the toaster works.
- `f5_bank_promise` — Her promise: anyone can have their coin back at any time. It holds as long as not everyone asks at once.
- `f5_bank_btn` — then a rumour starts →

#### 5.6 The run `f5_run`

Move: price. Shot: the green, focus 500. Kernel: `bankRunJoiningAt`. A free choice: stored, not scored. It is played in real time.

1. Caption `f5_run_top`. A rumour hangs over the green: a spiky scribble, ringed. Note beside you: `f5_run_q`. Two labels are already on the stage: `f5_run_o_leave` at your feet, and `f5_run_o_line` on a dashed footprint where the end of the line will be. Tap the rumour.
2. The run. From this moment the footprint is ringed, and it stays ringed until the bank shuts. Nothing else is live.

   | Time | What happens |
   |---|---|
   | 0 s | The nervous villager leaves her place and walks to the counter. The line is 1 long. |
   | 1.6 s | She is paid. The vault reads 1. |
   | 2.4 s | The next villager in `queue` shows a bubble: `f5_run_bubble`. |
   | 3.2 s | They step into line. The line is 2 long. |
   | after that | Each next villager shows the bubble and steps in. The first gap is 1 s, and each gap is four fifths of the one before, down to 120 ms. |
   | when a third reaches the counter | The vault is empty. The shutter drops: `f5_run_closed`. The works stop being built. Everybody still to come arrives in a crowd within 800 ms, and everyone in `unpaid` drops their slip. |

   Tapping the footprint when the line is `L` long puts you in it. The result is `bankRunJoiningAt(L)`, and `f5_run_o_leave` at your feet is struck through. Only `L` = 1 gets you paid: the first 3.2 seconds. In `queue`, 0 is the nervous villager and 1 is you; the others step in in the order it gives.
3. The result is a note at the counter. In line at 1: `f5_run_r_line`. In line later: `f5_run_r_late`, with [n] as `playerPlace` and [vault] as `BANK.vault`. Never in line: `f5_run_r_leave`. The plate loses a helping: 2.3×. Caption `f5_run_after`.

Done when the shutter is down and the crowd has arrived. The rumour comes back with a quiet ring and the label `f5_patch_replay`: tapping it mends the bank and plays the run again, so a player can try to be first. Only the first run is stored. Settles: the bank has failed, and the choice.

Most players will watch, hesitate and get in line too late. That is the lesson arriving by itself: the only safe place was second. v1 played this in 1.2 seconds, after a two-button choice.

This is the one step in the slice that runs on a clock. It is allowed to because nothing rides on being quick: no outcome is scored, each of the three teaches the same thing, and the run can be played again. Keep it that way.

- `f5_run_top` — Somebody says the bank is in trouble. It isn't. One nervous villager walks to the counter anyway.
- `f5_run_q` — You have a coin in there. What do you do?
- `f5_run_o_line` — get in line, now
- `f5_run_o_leave` — leave it, the bank is fine
- `f5_run_bubble` — "if she's going…"
- `f5_run_closed` — CLOSED
- `f5_run_r_line` — You got your coin. You also helped kill a healthy bank.
- `f5_run_r_leave` — You did the sensible thing, and lost your coin.
- `f5_run_r_late` — Too late. You were number [n] in line, and the vault held [vault].
- `f5_run_after` — If everybody believes everybody else is about to withdraw, withdrawing first is the smart move. The belief makes itself true.
- `f5_run_btn` — patch it →

#### 5.7 Two patches `f5_patch`

Move: price. Shot: the green, focus 500. Kernel: `bankRunJoiningAt` with `lender`, and with `insurance`.

On stage: the bank as it was before the rumour: open, 2 in the vault, the works going up. Two things wait at the side: a cart of coins with the label `f5_patch_lender`, and a wax seal with the label `f5_patch_insurance`. A label beside them, `ui_tried`, reads 0 of 2.

1. Caption `f5_patch_top`. The two patches are in one ring. Drag one onto the bank: the cart parks behind the vault, or the seal sticks to the door.
2. The rumour is ringed, with the label `f5_patch_replay`. Tap it. The run plays as in 5.6 at a little over half the times, and the footprint is live as before. With the lender, five villagers line up, the cart tops up the vault as each is paid, and the line melts away. With insurance the nervous villager is paid and nobody else moves. The caption becomes that patch's result: `f5_patch_r_lender` or `f5_patch_r_insurance`.
3. The patch comes off and waits at the side with a tick on it. `ui_tried` reads 1 of 2. The other patch is ringed. The same again.
4. After both, both go onto the bank and stay. The plate is back at 3.3×. Caption `f5_patch_after`.

Done when both have been tried. Settles: the bank is open, with both patches on it.

v1's line said "Flip one" while its gate wanted both, and nothing said so. The line now says what the beat needs, and the count shows how far along the player is.

- `f5_patch_top` — Two famous patches. Try each one and replay the rumour.
- `f5_patch_lender` — a lender of last resort
- `f5_patch_insurance` — deposit insurance
- `f5_patch_replay` — replay the rumour
- `f5_patch_r_lender` — A bigger bank lends to healthy banks in a panic. The line melts away. Side effect: banks start expecting to be rescued.
- `f5_patch_r_insurance` — Savers are guaranteed their coin, so nobody bothers to queue. Side effect: savers stop watching their bank.
- `f5_patch_after` — Most financial regulation is a stack of patches on this one flaw, each fixing the side effect of the last. That's scar tissue. It isn't stupidity.
- `f5_patch_btn` — there's one word under all of this →

#### 5.8 Floor 5 done `f5_name`

Move: name it. Shot: the green, focus 500. Then the lot. Kernel: `STAMP_TARGETS`, `stampIsRight`, `cardIsRight`.

1. Caption `f5_name_top`. The gossip circle is drawn round the village again. Three stamps sit at the bottom of the stage in one ring, with `stamp_limit`, `stamp_invention` and `stamp_dependency` on their faces. Drag a stamp onto a thing. While a stamp is held, the things that could take it show a soft outline: the gossip circle, a coin, the bank, the promise on its wall, the works, the cart and the seal. `stampIsRight(5, stamp, thing)` decides. Right: it thumps down and prints. Wrong: it bounces back to the tray, and no words are needed. ✔ the limit on the gossip circle; the invention on a coin or on the bank; the dependency on the promise.
2. The camera goes to the lot. The block: `floor_5`, tagged `dep_5`. Drag it onto the building, above the three grey ones.
3. A card is dealt at the foot of the building: `card_bitcoin`. Note beside it: `card_prompt`. Drag it onto a floor. Floors 1 to 5 will take it, and `cardIsRight('bitcoin', floor)` decides. Right: it pins to floor 5 and the note becomes `card_r_bitcoin`. Wrong: it comes back and the note becomes `card_wrong`.
4. The sentence so far, `breath_1` to `breath_5`, with `breath_hold`. Hold.
5. Caption `f5_name_after`.

Done when the sentence is inked. Settles: floor 5 is on the building.

- `f5_name_top` — *Promise.* A coin, a deposit, a loan, a contract: all promises between strangers.
- `f5_name_after` — And every one of them quietly assumes that somebody, somewhere, will make the other guy pay up.
- `f5_name_btn` — who? →

### The end of the slice

#### The end `fx_end`

Shot: the lot. The building with floors 1 and 5 inked, 2 to 4 grey, 6 and 7 dashed. Caption `fx_end_top`. Note: `bets_tally`, with [n] as the number of the player's bets that `sliceBetAnswer()` agrees with and [m] as 6. Continue's label is `ui_restart`.

- `fx_end_top` — That's the slice.

<!-- WORDS:END -->

### 6.3 What changed from v1's words

The slice has 184 strings. 144 are word for word a v1 line, under a new id. The 40 that are not are all in this table. `npm run words:v2:audit` reads the table and both words files and fails if the table is wrong in either direction: a line it calls a cut may not add or reorder a word, and a line it does not mention must match v1 exactly.

- **cut**: a v1 line with words taken out and none put in. Most are a bracketed instruction removed, or one v1 line shown in pieces at different moments.
- **changed**: reworded. The owner reviews it.
- **new**: no v1 source. The owner reviews it. Ten are more than a label. The rest are one to three words.

<!-- MAP:START -->

| v2 line | v1 line | kind | what happened |
|---|---|---|---|
| `ui_back` | — | new | the back arrow's name |
| `ui_space` | — | new | under Continue on desktop |
| `ui_you` | — | new | label on your villager the first time they appear |
| `ui_bet_gap` | — | new | a miss shown as a distance |
| `ui_tried` | — | new | progress toward a goal the player has to see |
| `plate_x` | — | new | the plate's label once it holds more than food |
| `dep_5` | — | new | the tag on floor 5's block |
| `place_floor` | `ui_place_floor` | cut | brackets removed |
| `stamp_limit` | `c1_wrap_1` | cut | the two words on the stamp's face |
| `stamp_invention` | `c1_wrap_2` | cut | same |
| `stamp_dependency` | `c1_wrap_3` | cut | same |
| `card_prompt` | — | new | beside a headline card |
| `f0_meta` | — | new | replaces "playing time: about 40 minutes" for the slice |
| `f0_dare_took` | `c0_story_bottom` | cut | "(tap it)" removed: the ring says it |
| `f1_field_help` | `c1_field_bottom` | cut | "(tap the field)" removed |
| `f1_field_r` | `c1_work_after` | cut | the aside in brackets, now the one reaction to all three options |
| `f1_field_after` | `c1_work_after` | cut | the aside removed |
| `f1_gas_q` | — | new | the gas bet |
| `f1_gas_o_20` | — | new | flag on the post |
| `f1_gas_o_10` | — | new | flag on the post |
| `f1_gas_o_0` | — | new | flag on the post |
| `f1_gas_reopen` | — | new | the goal after the verdict |
| `f1_heat_top` | `c1_crank_q` | cut | the question is held back until the player has cranked |
| `f1_heat_do` | `c1_crank_do` | cut | "(drag in circles, or mash the button)" removed |
| `f1_heat_q` | `c1_crank_q` | cut | the last sentence, shown four seconds in |
| `f1_heat_r` | — | new | replaces three reactions that gave the answer away |
| `fx_bridge_top` | — | new | slice only |
| `fx_bridge_btn` | — | new | slice only |
| `fx_end_top` | — | new | slice only |
| `f5_gossip_top` | `c5_cheat_q` | cut | first two sentences, shown before the player trades |
| `f5_gossip_cheat` | `c5_cheat_q` | cut | third sentence, shown as the cheat acts |
| `f5_gossip_q` | `c5_cheat_q` | cut | fourth sentence, the bet |
| `f5_gossip_tell` | — | new | the fix, as a verb |
| `f5_town_q` | — | new | the second bet on the same toy |
| `f5_town_run` | — | new | after two seasons by hand |
| `f5_coin_try` | `c5_ring_bottom` | cut | "(tap two neighbours)" removed |
| `f5_bank_top` | `c5_bank_top` | cut | "(tap the villagers)" removed |
| `f5_bank_lend` | `c5_bank_lend` | cut | "(tap the vault)" removed |
| `f5_run_r_late` | — | new | a third outcome: you ran, but not first |
| `f5_patch_top` | `c5_patch_top` | changed | "Flip one" became "Try each one": the beat has always needed both |

<!-- MAP:END -->

Some v1 lines are word for word the same and used in a new place: `c5_town_after` now opens 5.4 as `f5_coin_top`, and `c9_breath_1` to `c9_breath_5` are said after floors 1 and 5 as well as at the end.

Fifteen v1 lines from chapters 0, 1 and 5 have no place in the slice:

| v1 line | Why |
|---|---|
| `c0_meta` | the slice is not 40 minutes long |
| `c0_story_after` | the counter on the heap says it |
| `c0_story_btn`, `c0_try_btn` | chapter 0 is one scene with one Continue |
| `c0_try_do`, `c0_q_do`, `c1_recipe_do`, `c1_crank_mash` | button labels and bracketed instructions; the ring does their job |
| `c1_work_r_twice`, `c1_work_r_bit`, `c1_work_r_none` | reactions that gave the answer away |
| `c1_crank_r_30s`, `c1_crank_r_3m`, `c1_crank_r_25m` | the same |
| `c1_valve_readout` | the count on the pile and the plate say it |

---

## 7. The other floors, in outline

**Do not build any of this.** It is here so that nothing in the slice is built in a way that blocks it, and so the owner can see where the design is going. Each floor gets its own beat sheet, in the form of section 6, written and approved before it is built. Every fact below is already in v1's script.

| Floor | Wall | Fix | Price | Story, told after | Instrument | Card dealt after |
|---|---|---|---|---|---|---|
| 2 People | You set the surplus aside. Seven generations on, the plate is back to 1.0×. | Two levers on the stage: deaths, then births. | Your timing decides how big your village is for the rest of the game. Then the valve again, with forty mouths: this time people go hungry. | Ehrlich and Borlaug | pile | |
| 3 Know-how | Turn wheat into bread: three tries, three failures. | Ask. Then pass it along the lines: the hoe moves, the recipe copies. | Keep 8 of 10 recipes alive for sixty seasons on as few lines as you can. | Burke and Wills; the Navy and scurvy | lines | a cancer drug |
| 4 Work | One pin alone: eighteen taps at the bench, timed. | Seat nine neighbours. Pins flow down the line. | Send anyone home and it stops. Then find the smallest market that keeps ten busy. | Adam Smith | lines | international trade |
| 6 Rules and power | The Bandit empties your granary. Next season nobody plants. | He stays, and you set his take. He pins on the badge. | Find the take that is best for him, then the one best for the village. Then the pond. | The settled bandit; the 500-year pasture | pile | the UN, a central bank, climate change |
| 7 Belief | At midnight your own coins go blank. | None. This is the floor the others stand on. | Tap one villager and all follow. In the twin village none do. Then turn belief down on your own village: the lines fade and the piles stay. | India 2016; Leipzig 1989 | lines | a religion, love |
| 8 Press play | | | Cut the spare to make toast cheap. One supplier has a bad day. Buy back as much spare as you think you need. Toast. | Xiaogang 1978 | both | |
| 9 The ending | | | New headlines, shuffled across all seven floors. The whole sentence. | | | |

**What comes back.** Each of these is a choice or a thing from an earlier floor returning. The slice already stores what the second, third, fourth and fifth need.

- Your lever timing on floor 2 is the size of your village from then on.
- The stranger of 5.1 comes back on floor 6, once there is a Sheriff, and this time he has to pay up. A player who traded gets their pins at last.
- The top-hatted cheat of 5.3 is who the Sheriff catches. v1's line already fits: "Remember the cheat who got rich in the town of 10,000?"
- The bank queue of 5.6 and floor 7's thirty villagers are the same ladder, and floor 7 says so. `choices.run` lets it say what you did.
- The coins that go blank on floor 7 are the ones from 5.4.
- The take you found on floor 6 returns as the rule eighteen farmers signed in 1978.
- The spare you cut on floor 8 decides how bad the bad day is.

**Still to be decided by the owner, floor by floor:** the plate's extra helpings for floors 3, 4, 6, 7 and 8; where each floor sits on the map; whether one clause of the sentence is blanked for the player to supply from floor 4 on; the new headlines for the ending.

---

## 8. Milestones and gates

One milestone per working session. Each ends with `npm run check` green, the v2 section of `docs/PROGRESS.md` updated, and screenshots at 1366×650 and 390×700. **Gates** need the owner's yes before the next milestone starts. They are the part of v1's plan that was skipped.

### V0: an afternoon on v1 (optional)

Independent of everything below, and the only milestone that touches v1's files. It makes the live game kinder while v2 is built, and it makes gate A a fairer comparison. Skip it freely.

1. **Continue under the words.** In the `@media (min-width: 960px)` block of `src/styles/base.css`, replace the rows, the areas and the `.next-row` rule:

   ```css
   .app-shell {
     grid-template-rows: auto auto auto auto auto auto 1fr auto;
     grid-template-areas:
       'top   top'
       'stage wtop'
       'stage wbot'
       'stage ctrl'
       'stage after'
       'stage next'
       'stage .'
       'hud   .';
   }
   .next-row { align-self: start; justify-content: flex-start; }
   ```

   Measured on a full playthrough at 1280×800, this takes the median trip to Continue from 550 px to 304.
2. **Space, Enter or the right arrow continues.** Focus goes to each new control as it appears.
3. **Only real targets look like targets.** Take the pointer cursor and the hover wiggle off villagers whose tap only makes them hop. Strip the interactive state from stage objects when a slide exits: the field in 1.3 and 1.4, the workers after 4.4, the floors after 9.1.
4. **Four reaction lines move.** In `c1_crank`, `c3_size`, `c4_split` and `c6_take` the reaction gives the answer away before the simulation runs. Show it after the simulation has played. No words change.
5. **Three events slow down** so they can be followed: the bank run (1.2 s now), the cheat's ten seasons (2.9 s) and the Sheriff's ten seasons (0.9 s). Use the times in 5.4 and beat 5.6 here. Make the crank take ten real seconds of cranking.

Done when v1's own checks pass and its end-to-end specs have been updated for the new timings only.

### Gate A: five people play v1

The owner's, and it needs no code: Appendix B. It can run while V1 is being built. **V2 does not start until it has happened,** because without it there is nothing to compare the slice against.

### V1: the frame and the skeleton. **Gate.**

- `v2/index.html`, the world (5.2), the beat runner (5.3), the frame (4.1), the scene and camera (4.2), live targets, the ring and all five gestures (4.3, 4.4), captions, notes and labels (4.5), the dock with back and the keys (4.6), the rail with an empty plate and a dashed building (4.7), save and reload, and the hooks in 5.6.
- Three placeholder beats on a bare plot: one with a tap, one with a bet of three flags, one with a hold. They use real words ids from the shared sections.
- `e2e/v2/skeleton.spec.ts`: play the three beats, calling `expectFeel` at every step, in the four windows, in all three browsers.
- **Done when:** that spec, the two provided specs and all of v1's checks are green; `?beat=` jumps work; a reload lands at the start of the beat it left; back works; the three beats can be played with the keyboard alone.
- **Gate B:** the owner opens `/world/v2/` beside `docs/frame-reference.html` on a laptop and on a phone, and says yes to the frame. It is far cheaper to change the frame now than after two floors.

### V2: the pile, chapter 0 and floor 1. **Gate.**

- The pile (3.5) as a component, shown on `/world/v2/sketchbook/` in every state: empty, at its cap, crumbling, refilling, with flags, with a gap bracket. Also there: the valve at each stop, the crank and its meter, the plate at 0.0, 1.0, 2.5 and 4.0×, the building with no block and with one, the stamp, the ring pulsing, idle and round a group.
- Beats 0.1 to 1.5, with sound.
- `e2e/v2/f0.spec.ts` and `f1.spec.ts`, as 5.7 says.
- **Done when:** the specs are green in the four windows; every number in the beat notes of 0.2 to 1.5 is asserted; reload and back work in every beat.
- **Gate:** the owner plays chapter 0 and floor 1 on a phone and a laptop.

### V3: the lines, the bridge, floor 5 and the end

- The lines (3.6) as a component, on the sketchbook: the ring of 30 with something travelling, gossip spreading, backs turned, the ring of 6, the hub, and the town at each of its five sizes.
- The bridge, beats 5.1 to 5.8, and the end card, with sound.
- `e2e/v2/f5.spec.ts`. For 5.6, test all three outcomes. Put the line's length on the bank as `data-line`, so a test can wait for a length and then tap the footprint.
- **Done when:** the specs are green in the four windows; the slice can be played from the title to the end card without a reload; `ids:check:v2` reports every string in use.

### V4: polish. **Gate.**

- A motion pass against v1 4.7 and 4.8. A sound pass. An accessibility pass: the whole slice with the keyboard alone, and with a screen reader reading `aria.en.ts`. A phone pass on a real 390-wide screen.
- Performance: the town of 10,000 and the bank with twenty villagers hold 60 frames a second on a mid-range phone profile, with line boil on.
- Take `--report-only` off `ids:check:v2`.
- **Gate C:** five people play the slice while the owner watches (Appendix B), and the result is set beside gate A's. Section 1.3 says what counts as having worked.

### After gate C

The owner decides: go on, change course, or stop. If it is go on, the floors are built one per milestone in the order 2, 3, 4, 6, 7, 8, 9, each from an approved beat sheet, each ending with the experience checks green. v1 stays live until the last of them is done.

---

## 9. Quality bars

Check these at every milestone, on every beat. The first nine are the experience checks, and `expectFeel` in `e2e/v2/feel.ts` runs seven of them in one call. The last column is what was measured on v1.

| Bar | The check | v1, measured |
|---|---|---|
| **One screen.** Nothing scrolls, and nothing is cut off, at 1366×650 and 390×700. | `expectOneScreen` | Continue off-screen in 15 of 55 beats at 1366×650; page taller than a phone in 26 |
| **The frame holds still.** The stage and the dock are where they were on the last beat. Continue is in the middle of the dock. | `expectFrameSteady` | on a phone the stage changes position in 45 of 54 beat changes |
| **The stage is at least 40% of the window.** | `expectStageBigEnough` | 25% |
| **One way forward.** Exactly one thing or one choice pulses. It is Continue when, and only when, the beat is done. | `expectOneWayForward` | nothing marked at rest |
| **Honest targets.** A pointer cursor only on live things. Every live thing at least 44 px each way and not covered. | `expectHonestTargets` | 21 decorative tap sites with a pointer cursor |
| **Decoration is inert.** A click anywhere that is not live changes nothing. | `expectDecorationInert` | a tapped villager hops |
| **Controls are in the picture.** Nothing live, and no note, outside the stage, apart from the dock, the top bar and the rail. | `expectControlsOnStage` | every control in the text column in 29 of 55 beats |
| **Few words.** No more than 45 in the caption and notes together. The caption fits its slot. | `expectFewWords`, `expectCaptionFits` | 60 or more in 21 beats |
| **Something happens in the picture.** At least 1% of the stage's drawing differs between the start of a beat and the moment its event has happened. Notes, labels and rings are hidden for the comparison. | `stageShot`, `expectStageChanged` | 9 beats end as they began; the median beat changes 1.1% of a smaller stage |
| **The world answers.** No words say or imply right or wrong until the thing the bet was about has happened on the stage. | by eye, per bet | 6 of 12 bets answered by their own reaction line |
| **The result is beside the cause.** | by eye, per step | up to 462 px apart |
| **A goal is always visible.** If a step wants something done several times, the count is on the stage. | by eye, per step | two hidden gates |

From v1's section 9, still in force: numbers on screen equal kernel numbers; words on screen equal the words file; nothing important is carried by colour alone, or by sound alone; reload anywhere and land where you were; it reads as hand-drawn.

v1's "every beat has something to touch" and "a player is never stuck" are now enforced by the beat runner: a beat that waits for the player without ringing something cannot be written (5.3).

The three bars marked "by eye" are the ones an agent can satisfy on paper and miss in fact. Look at each beat in a real browser, at both sizes, before reporting it done.

---

## 10. What the owner has to do

1. **Read the new lines.** `npm run words:v2:audit -- --list` prints the one changed line and the 22 new ones. Ten are more than a label, and they were written to sound like the rest of the script, which only you can judge: `f1_gas_q`, `f1_gas_reopen`, `f1_heat_r`, `f5_gossip_tell`, `f5_town_q`, `f5_town_run`, `f5_run_r_late`, `card_prompt`, `fx_bridge_top`, `fx_end_top`. Rewrite them in section 6 and run `npm run words:v2`.
2. **Approve or change two toy numbers:** `PLATE_EXTRAS` in the kernel, one helping for money and one for a standing bank (3.3). If you change them, the last four rows of the table in 3.3 and the kernel tests that quote them change too.
3. **Confirm where floor 5's stamps go** (beat 5.8). Your script names the three things for floor 1 only. For floor 5 this handoff reads 5.3 to 5.8 as: the limit is gossip's reach, the invention is the coin or the bank, the dependency is the promise.
4. **Read section 11** and say if you disagree with any of the five departures.
5. **Gate A, before V2 starts:** watch five people play v1 (Appendix B).
6. **Gates B, V2 and C.**
7. **Time the slice** and decide what `f0_meta` should say.
8. **Keep `/world/v2/` unlisted** until gate C. Nothing links to it.
9. Everything on v1's list that is still open: the sounds, `LONG_READ_URL`, reading the script aloud.

---

## 11. Where this departs from the review

Five places. Each is a decision the owner can reverse.

1. **Floor 1's price.** The review said "close it as far as you can before anyone goes hungry". With the kernel's numbers nobody does: shut, the field still gives 10 sacks for ten villagers. So 1.3 is a bet on where the pile ends up, followed by turning the gas back on. The hungry version moves to floor 2, where there are forty mouths.
2. **"Work twice as hard" is still a bet.** The review said to drop it as a quiz. It is kept, moved to after the player has hit the limit, and settled by the player's own next five taps, because that puts the first decision of the game on its third screen.
3. **You are the honest villager, and the stranger is the cheat.** The review's worked example made the player the cheat. Here the player trades honestly and is the one who tells the village. Three reasons: the fix becomes a verb the player uses, which is what a fix is on every other floor; one hero stays one person; and floor 6's lines about "the cheat who got rich" stay true as written. Playing the cheat yourself is more fun for a minute and is a one-beat experiment if you want to compare.
4. **The town has a second bet in place of a search.** The review said to "grow the town until the cheat comes out ahead and find that size". The size at which it turns over, somewhere between 1,000 and 10,000, is a property of the toy's numbers and not a fact about the world, so it is a poor thing to send a player hunting for. The same bet at 10,000 makes the point, and the other sizes are there to try.
5. **The "how well could you explain a toaster?" bookend is left out.** It needs the real ending to be worth asking twice.

---

## Appendix A: kickoff prompts

**First v2 session, either tool:**

> Read `AGENTS.md` and `docs/HANDOFF-v2.md` in full, and the sections of `docs/HANDOFF.md` that section 0 of the v2 handoff says are still in force. Open `docs/frame-reference.html` in a browser at 1366×650 and at 390×700 and play it. Then do milestone V1 only. Write your plan for V1 as a short task list first and wait for my go-ahead. When V1 is done, run `npm run check`, update the v2 section of `docs/PROGRESS.md`, show me screenshots at both sizes, and stop at gate B.

**Every later session:**

> Read `AGENTS.md`, `docs/PROGRESS.md` and the sections of `docs/HANDOFF-v2.md` for milestone V_. Do that milestone only. For every beat you build, call `expectFeel` at each step and `expectStageChanged` at its event, in the four windows. Look at each beat in a real browser at both sizes before you report. Stop at the gate.

**If a beat starts to read like a slide:**

> Play beat ___ with the caption and the notes hidden. Say what a stranger could tell had happened from the picture alone. Then list every place where it breaks rules 3 to 7 of section 0 of `docs/HANDOFF-v2.md`, and fix them. Do not touch `e2e/v2/feel.ts`.

**If a check will not pass:**

> Do not change the check. Tell me which check fails on which beat at which window size, what the beat is doing that the check objects to, and the two smallest changes to the beat that would satisfy it.

---

## Appendix B: the two playtests

Gate A is run on v1 and gate C on the slice, the same way, so the two can be set side by side. Each takes an afternoon.

**Who.** Five people for each gate who have not read the essay and have not seen either version. Do not reuse gate A's people for gate C.

**How.** One at a time. v1 takes about 30 minutes and the slice is a good deal shorter. Their own laptop or phone if possible; use at least one phone at each gate. Ask them to think aloud. Record the screen. Give no help. If they are stuck for a full minute, note it and point.

**What to note, beat by beat.** For gate A, floors 1 and 5 are the ones that will be compared.

| | |
|---|---|
| Seconds until their first action | from the beat appearing |
| What they touched first | the right thing, a decoration, or nothing |
| Any "what do I do?" | said or shown |
| Whether they read the last line before pressing Continue | yes, skimmed, no |
| Where their attention dropped | the beat |

**What to ask afterwards.**

1. In a sentence each: what is floor 1 for? What is floor 5 for?
2. The bank was healthy. Why did it fail?
3. Here are three headlines you have not seen. Which floor is each on? Gate A, all seven floors. Gate C, floors 1 and 5 only, so use headlines that belong on one or the other.
4. Which moment surprised you most?

**A week later,** by message: the two sentences from question 1 again.

**What to bring to the decision.** For each of the two floors, v1 beside the slice: how many of five got stuck, how many first touched a decoration, how many could say what the floor is for, and which moment they named. The experience checks say whether the slice is built as specified. Only this says whether the specification was right.
