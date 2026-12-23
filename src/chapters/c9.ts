/** Chapter 9: Which floor is it on?, Sandbox (10 toys reused), Three lines, Biggest one, Quiet, One breath. */
import { appPath, FLOOR_COLOURS, INK, LONG_READ_URL, PAPER, SOFT_INK, type FloorNum } from '../config';
import { words, type WordId } from '../content/words.en';
import { createPeep } from '../draw/peep';
import { propBank, propField, propGranary, propLever, propPin, propPond, propToast, propWorks } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Ctx, Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';

const CARD_WORD: Record<string, WordId> = {
  bitcoin: 'c9_which_card_bitcoin',
  un: 'c9_which_card_un',
  cancer_drug: 'c9_which_card_cancer_drug',
  trade: 'c9_which_card_trade',
  religion: 'c9_which_card_religion',
  central_bank: 'c9_which_card_central_bank',
  climate: 'c9_which_card_climate',
  love: 'c9_which_card_love',
};

const CARD_REACT: Record<string, WordId> = {
  bitcoin: 'c9_which_r_bitcoin',
  un: 'c9_which_r_un',
  cancer_drug: 'c9_which_r_cancer_drug',
  trade: 'c9_which_r_trade',
  religion: 'c9_which_r_religion',
  central_bank: 'c9_which_r_central_bank',
  climate: 'c9_which_r_climate',
  love: 'c9_which_r_love',
};

function drawBigBuilding(
  ctx: Ctx,
  onSelectFloor?: (floor: FloorNum) => void,
  litFloors: Set<FloorNum> = new Set([1, 2, 3, 4, 5, 6, 7]),
  testIdPrefix?: string,
): void {
  const g = svgEl('g');
  for (let f = 1; f <= 7; f++) {
    const fl = f as FloorNum;
    const y = 435 - f * 48;
    const active = litFloors.has(fl);
    const box = sketch((seed, mult) => {
      const rect = ctx.rc.rectangle(260, y, 280, 42, {
        seed: seed + f,
        stroke: active ? INK : SOFT_INK,
        strokeWidth: 2.2 * mult,
        fill: active ? FLOOR_COLOURS[fl] : PAPER,
        fillStyle: active ? 'hachure' : 'solid',
        hachureGap: 4.5,
      });
      const lbl = svgEl('text', {
        x: 400,
        y: y + 29,
        'text-anchor': 'middle',
        'font-size': 22,
        'font-weight': 700,
        fill: INK,
      });
      lbl.textContent = words[`hud_floor_${fl}` as WordId];
      return [rect, lbl];
    }, { boil: ctx.signal.aborted ? false : true });

    if (onSelectFloor) {
      makeInteractive(box, {
        ariaLabel: words[`hud_floor_${fl}` as WordId],
        testId: testIdPrefix ? `${testIdPrefix}${fl}` : undefined,
        onActivate: () => onSelectFloor(fl),
        signal: ctx.signal,
      });
    }
    g.appendChild(box);
  }
  ctx.stage.add('big_building', g, 'props');
}

function mountSandboxToy(ctx: Ctx, toyKey: WordId, onBack: () => void): void {
  ctx.stage.clear();
  ctx.ui.clear();
  ctx.say.top(toyKey);
  ctx.say.clearBottom();

  const backBtn = ctx.ui.btn('c9_sandbox_back', onBack, 'sandbox-back');
  void backBtn;

  if (toyKey === 'c9_sandbox_field') {
    ctx.stage.add('sb_field', svgEl('g', { transform: 'translate(180 215)' }, propField(ctx.rc, 240, 110)), 'props');
    ctx.stage.add('sb_works', svgEl('g', { transform: 'translate(540 315)' }, propWorks(ctx.rc, 'gas')), 'props');
    ctx.stage.addPeep('sb_farmer', createPeep(ctx.rc, { x: 105, y: 335, prop: 'farmer' }));
    const out = ctx.ui.readout('', 'sb-out');
    let gas = 1;
    let fert = true;
    const sync = () => {
      out.textContent = formatWord('c1_valve_readout', { n: ctx.kernel.fieldLimit(fert, gas) });
    };
    ctx.ui.toggle({ name: 'sb-fert', label: words.c1_recipe_do, checked: true, floor: 1, onChange: (v) => { fert = v; sync(); } });
    ctx.ui.dial({
      name: 'sb-gas',
      labelText: words.c1_valve_label,
      floor: 1,
      stops: [1, 0.75, 0.5, 0.25, 0].map((v) => ({ value: v, label: `${Math.round(v * 100)}%` })),
      onChange: (s) => { gas = s.value; sync(); },
    });
    sync();
  } else if (toyKey === 'c9_sandbox_levers') {
    ctx.stage.add('sb_bl', svgEl('g', { transform: 'translate(180 260)' }, propLever(ctx.rc, words.c2_levers_label_births, true, FLOOR_COLOURS[2])), 'props');
    ctx.stage.add('sb_dl', svgEl('g', { transform: 'translate(620 260)' }, propLever(ctx.rc, words.c2_levers_label_deaths, false, FLOOR_COLOURS[4])), 'props');
    ctx.stage.addPeep('sb_mw', createPeep(ctx.rc, { x: 400, y: 295, prop: 'midwife' }));
    const out = ctx.ui.readout('', 'sb-out');
    let pop = 40;
    let bHigh = true;
    let dHigh = false;
    const step = () => {
      pop = ctx.kernel.transitionStep(pop, bHigh ? 'high' : 'low', dHigh ? 'high' : 'low');
      out.textContent = formatWord('c2_levers_growing', { pop: Math.round(pop) });
    };
    ctx.ui.toggle({ name: 'sb-b', label: words.c2_levers_label_births, checked: false, floor: 2, onChange: (v) => { bHigh = !v; } });
    ctx.ui.toggle({ name: 'sb-d', label: words.c2_levers_label_deaths, checked: true, floor: 2, onChange: (v) => { dHigh = !v; } });
    ctx.ui.btn('c6_sheriff_run', step, 'sb-step');
    step();
  } else if (toyKey === 'c9_sandbox_recipes') {
    const out = ctx.ui.readout('', 'sb-out');
    const sync = (c: number) => {
      const res = ctx.kernel.knowledgeRun({ connectivity: c });
      out.textContent = formatWord('c3_loss_readout', { n: res.alive[res.alive.length - 1]! });
      const g = svgEl('g');
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2;
        g.appendChild(createPeep(ctx.rc, { x: 400 + Math.cos(a) * 200, y: 250 + Math.sin(a) * 145, scale: 0.65, boil: false, state: res.knows[i]?.some(Boolean) ? 'lit' : 'idle' }).g);
      }
      ctx.stage.add('sb_ring', g, 'peeps');
    };
    ctx.ui.dial({
      name: 'sb-lines',
      labelText: words.c3_loss_bottom,
      floor: 3,
      stops: ctx.kernel.KNOWLEDGE_LEVELS.map((c) => ({ value: c, label: `${Math.round(c * 100)}%` })),
      onChange: (s) => sync(s.value),
    });
    sync(ctx.kernel.KNOWLEDGE_LEVELS[0]);
  } else if (toyKey === 'c9_sandbox_pins') {
    const out = ctx.ui.readout('', 'sb-out');
    let split = true;
    let present = 10;
    const sync = () => {
      out.textContent = formatWord('c4_split_count', { n: ctx.formatWhole(ctx.kernel.pinsPerDay(present, split)) });
      const g = svgEl('g');
      for (let i = 0; i < present; i++) {
        g.appendChild(createPeep(ctx.rc, { x: 95 + i * 68, y: 290, scale: 1.0, prop: i === 0 ? 'pinmaker' : null, boil: false }).g);
      }
      ctx.stage.add('sb_pins', g, 'peeps');
      ctx.stage.add('sb_pin_icon', svgEl('g', { transform: 'translate(400 140) scale(1.5)' }, propPin(ctx.rc, 18)), 'props');
    };
    ctx.ui.toggle({ name: 'sb-split', label: words.c4_alone_btn, checked: true, floor: 4, onChange: (v) => { split = v; sync(); } });
    ctx.ui.dial({
      name: 'sb-ppl',
      labelText: words.c4_market_top,
      floor: 4,
      initialIndex: 10,
      stops: Array.from({ length: 11 }, (_, i) => ({ value: i, label: String(i) })),
      onChange: (s) => { present = s.value; sync(); },
    });
    sync();
  } else if (toyKey === 'c9_sandbox_town') {
    const out = ctx.ui.readout('', 'sb-out');
    let sheriff = false;
    let town = 30;
    const sync = () => {
      const c = Math.round(ctx.kernel.cheatHaul(town, sheriff));
      const h = ctx.kernel.honestHaul();
      out.textContent = formatWord('c5_town_bars', { a: c, b: h });
      const g = svgEl('g', { transform: 'translate(320 350)' }, sketch((seed, mult) => [
        ctx.rc.rectangle(0, -Math.max(10, Math.abs(c) * 8), 70, Math.max(10, Math.abs(c) * 8), { seed, stroke: INK, strokeWidth: 2 * mult, fill: FLOOR_COLOURS[6], fillStyle: 'hachure', hachureGap: 4 }),
        ctx.rc.rectangle(110, -h * 8, 70, h * 8, { seed: seed + 1, stroke: INK, strokeWidth: 2 * mult, fill: FLOOR_COLOURS[5], fillStyle: 'hachure', hachureGap: 4 }),
      ]));
      ctx.stage.add('sb_town_bars', g, 'props');
      if (sheriff) ctx.stage.addPeep('sb_sh', createPeep(ctx.rc, { x: 165, y: 310, prop: 'sheriff' }));
      else ctx.stage.remove('sb_sh');
    };
    ctx.ui.toggle({ name: 'sb-sher', label: words.cast_sheriff, floor: 6, onChange: (v) => { sheriff = v; sync(); } });
    ctx.ui.dial({
      name: 'sb-town',
      labelText: words.c5_town_bottom,
      floor: 5,
      stops: [30, 150, 1000, 10000, 1000000].map((v) => ({ value: v, label: ctx.formatWhole(v) })),
      onChange: (s) => { town = s.value; sync(); },
    });
    sync();
  } else if (toyKey === 'c9_sandbox_bank') {
    const out = ctx.ui.readout('', 'sb-out');
    let lender = false;
    let ins = false;
    let vault = 2;
    const sync = () => {
      const r = ctx.kernel.bankRun({ playerJoins: false, vault, lender, insurance: ins });
      ctx.stage.add('sb_bank', svgEl('g', { transform: 'translate(320 275) scale(1.25)' }, propBank(ctx.rc, r.failed)), 'props');
      ctx.stage.addPeep('sb_trader', createPeep(ctx.rc, { x: 170, y: 275, prop: 'trader' }));
      out.textContent = words[r.failed ? 'c5_run_closed' : 'c5_bank_bottom'];
    };
    ctx.ui.toggle({ name: 'sb-len', label: words.c5_patch_lender, floor: 5, onChange: (v) => { lender = v; sync(); } });
    ctx.ui.toggle({ name: 'sb-ins', label: words.c5_patch_insurance, floor: 5, onChange: (v) => { ins = v; sync(); } });
    ctx.ui.dial({
      name: 'sb-v',
      labelText: words.c5_bank_lend,
      floor: 5,
      initialIndex: 1,
      stops: [1, 2, 5, 10, 20].map((v) => ({ value: v, label: String(v) })),
      onChange: (s) => { vault = s.value; sync(); },
    });
    sync();
  } else if (toyKey === 'c9_sandbox_take') {
    ctx.stage.addPeep('sb_bandit', createPeep(ctx.rc, { x: 220, y: 315, prop: 'bandit' }));
    ctx.stage.add('sb_gran', svgEl('g', { transform: 'translate(410 315)' }, propGranary(ctx.rc, true)), 'props');
    const out = ctx.ui.readout('', 'sb-out');
    let take = 0.3;
    let tied = true;
    const sync = () => {
      const r = ctx.kernel.banditRun(take, tied);
      out.textContent = `${formatWord('c6_take_haul', { n: Math.round(r.haul) })} · ${formatWord('c6_take_village', { n: Math.round(r.villageWealth) })}`;
    };
    ctx.ui.toggle({ name: 'sb-tied', label: words.c6_hands_tied, checked: true, floor: 6, onChange: (v) => { tied = v; sync(); } });
    ctx.ui.dial({
      name: 'sb-tk',
      labelText: words.c6_take_o_third,
      floor: 6,
      initialIndex: 3,
      stops: Array.from({ length: 11 }, (_, i) => ({ value: i / 10, label: `${i * 10}%` })),
      onChange: (s) => { take = s.value; sync(); },
    });
    sync();
  } else if (toyKey === 'c9_sandbox_pond') {
    const out = ctx.ui.readout('', 'sb-out');
    let rules = true;
    let amt = 1;
    const sync = () => {
      const r = ctx.kernel.pondRun([amt], rules);
      const t = ctx.kernel.pondTally(r);
      ctx.stage.add('sb_pond', svgEl('g', { transform: 'translate(400 250)' }, propPond(ctx.rc, r.collapsedAt === null)), 'props');
      out.textContent = `${formatWord('c6_pond_tally', { a: t.you, b: t.others })} · ${formatWord('c6_pond_alive', { fish: Math.round(r.finalStock) })}`;
    };
    ctx.ui.toggle({ name: 'sb-pr', label: words.c6_pond_rules, checked: true, floor: 6, onChange: (v) => { rules = v; sync(); } });
    ctx.ui.dial({
      name: 'sb-pa',
      labelText: words.c6_pond_bottom,
      floor: 6,
      stops: [1, 2, 3].map((v) => ({ value: v, label: String(v) })),
      onChange: (s) => { amt = s.value; sync(); },
    });
    sync();
  } else if (toyKey === 'c9_sandbox_thirty') {
    const out = ctx.ui.readout('', 'sb-out');
    let v: 'ladder' | 'stuck' = 'ladder';
    const sync = () => {
      const c = ctx.kernel.cascade(ctx.kernel.privateNumbers(30, 0, v), 0);
      out.textContent = formatWord('c7_ladder_count', { n: c.total });
      const g = svgEl('g');
      for (let i = 0; i < 30; i++) {
        g.appendChild(createPeep(ctx.rc, { x: 185 + (i % 6) * 86, y: 120 + Math.floor(i / 6) * 76, scale: 0.8, boil: false, state: i < c.total ? 'crossed' : 'idle' }).g);
      }
      ctx.stage.add('sb_thirty', g, 'peeps');
    };
    ctx.ui.toggle({ name: 'sb-stuck', label: words.c7_stuck_result, floor: 7, onChange: (s) => { v = s ? 'stuck' : 'ladder'; sync(); } });
    sync();
  } else if (toyKey === 'c9_sandbox_web') {
    const out = ctx.ui.readout('', 'sb-out');
    const sync = (spare: number) => {
      const res = ctx.kernel.slackCascade(spare);
      out.textContent = formatWord('c8_slack_count', { n: res.failed });
      const g = svgEl('g');
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.appendChild(svgEl('circle', { cx: 400 + Math.cos(a) * 185, cy: 250 + Math.sin(a) * 155, r: 12, fill: res.hasSpare[i] ? FLOOR_COLOURS[5] : PAPER, stroke: INK, 'stroke-width': 2.2 }));
      }
      ctx.stage.add('sb_web', g, 'peeps');
    };
    ctx.ui.dial({
      name: 'sb-web',
      labelText: words.c8_slack_bottom,
      floor: 4,
      stops: ctx.kernel.SLACK_LEVELS.map((l) => ({ value: l.spare, label: `${Math.round(l.spare * 100)}%` })),
      onChange: (s) => sync(s.value),
    });
    sync(ctx.kernel.SLACK_LEVELS[0].spare);
  }
}

export const c9Slides: Slide[] = [
  {
    id: 'c9_which',
    chapter: 9,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c9_which_top');
      ctx.say.bottom('c9_which_bottom');

      const cards = ctx.kernel.FLOOR_CARDS;
      let idx = 0;
      let firstTryScore = 0;
      let missedCurrent = false;

      const curCardEl = ctx.ui.readout('', 'which-card');
      const syncCard = () => {
        const card = cards[idx];
        if (!card) return;
        curCardEl.textContent = words[CARD_WORD[card.id]!];
        missedCurrent = false;
      };

      const pickFloor = (floor: FloorNum) => {
        const card = cards[idx];
        if (!card) return;
        const right = ctx.kernel.cardIsRight(card.id, floor);
        ctx.recordKernel('cardIsRight', { card: card.id, floor, right });
        if (right) {
          ctx.sfx.play('plink');
          if (!missedCurrent) firstTryScore++;
          ctx.say.after(CARD_REACT[card.id]!);
          idx++;
          if (idx >= cards.length) {
            ctx.stage.get('big_building')?.querySelectorAll<SVGElement>('[role="button"]').forEach((el) => disableInteractive(el));
            ctx.say.clearBottom();
            curCardEl.textContent = formatWord('c9_which_score', { n: firstTryScore });
            floorBtnsRow.remove();
            const endRow = ctx.ui.addRow();
            const sbBtn = ctx.ui.btn('c9_which_btn_sandbox', () => ctx.jump('c9_sandbox'), 'open-sandbox');
            const skipBtn = ctx.ui.btn('c9_which_btn_skip', () => ctx.jump('c9_three'), 'skip-ending');
            endRow.append(sbBtn.el, skipBtn.el);
          } else {
            syncCard();
          }
        } else {
          missedCurrent = true;
          ctx.sfx.play('sad');
          ctx.say.after('c9_which_wrong');
        }
      };

      drawBigBuilding(ctx, pickFloor);
      const floorBtnsRow = ctx.ui.addRow();
      for (let f = 1; f <= 7; f++) {
        const fl = f as FloorNum;
        const b = ctx.ui.btn(`hud_floor_${fl}` as WordId, () => pickFloor(fl), `which-f${fl}`);
        floorBtnsRow.appendChild(b.el);
      }
      syncCard();
    },
    exit(ctx) {
      ctx.stage.get('big_building')?.querySelectorAll<SVGElement>('[role="button"]').forEach((el) => disableInteractive(el));
    },
  },
  {
    id: 'c9_sandbox',
    chapter: 9,
    async enter(ctx) {
      const renderMenu = () => {
        ctx.stage.clear();
        ctx.ui.clear();
        ctx.say.top('c9_sandbox_top');
        ctx.say.clearBottom();

        const toys: WordId[] = [
          'c9_sandbox_field',
          'c9_sandbox_levers',
          'c9_sandbox_recipes',
          'c9_sandbox_pins',
          'c9_sandbox_town',
          'c9_sandbox_bank',
          'c9_sandbox_take',
          'c9_sandbox_pond',
          'c9_sandbox_thirty',
          'c9_sandbox_web',
        ];
        const row = ctx.ui.addRow();
        for (const t of toys) {
          const b = ctx.ui.btn(t, () => mountSandboxToy(ctx, t, renderMenu), `sb-${t}`);
          row.appendChild(b.el);
        }
        ctx.ui.next('c9_sandbox_btn', () => ctx.jump('c9_three'));
      };
      renderMenu();
    },
  },
  {
    id: 'c9_three',
    chapter: 9,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c9_three_top');
      ctx.say.bottom('ui_stamp');

      const lit = new Set<FloorNum>();
      drawBigBuilding(ctx, undefined, lit);

      const pad = svgEl('g', { transform: 'translate(650 320)' });
      pad.appendChild(
        sketch((seed, mult) => [
          ctx.rc.rectangle(-58, -18, 116, 30, { seed, strokeWidth: 2.2 * mult, stroke: INK, fill: FLOOR_COLOURS[7], fillStyle: 'hachure', hachureGap: 4 }),
          ctx.rc.rectangle(-38, -48, 76, 30, { seed, strokeWidth: 2.2 * mult, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
        ]),
      );
      ctx.stage.add('three_stamp_pad', pad, 'props');

      const ids: WordId[] = ['c9_three_1', 'c9_three_2', 'c9_three_3'];
      const groups: FloorNum[][] = [
        [1, 2, 3, 4],
        [4, 5, 6],
        [5, 6, 7],
      ];
      let step = 0;

      const doStamp = () => {
        if (step >= 3) return;
        ctx.sfx.play('stamp');
        groups[step]!.forEach((f) => lit.add(f));
        drawBigBuilding(ctx, undefined, lit);
        ctx.say.afterAppend(ids[step]!);
        step++;
        if (step === 3) {
          disableInteractive(pad);
          ctx.say.clearBottom();
          ctx.ui.next('c9_three_btn');
        }
      };

      makeInteractive(pad, {
        ariaLabel: words.ui_stamp,
        testId: 'three-stamp',
        onActivate: doStamp,
        signal: ctx.signal,
      });
    },
  },
  {
    id: 'c9_big',
    chapter: 9,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c9_big_top');
      ctx.say.bottom('c9_big_do');

      const tapped = new Set<FloorNum>();

      const onTap = (f: FloorNum) => {
        tapped.add(f);
        ctx.sfx.play('plink', 0.8 + f * 0.06);
        ctx.say.after(`c9_big_f${f}` as WordId);
        if (tapped.size >= 3) {
          ctx.say.clearBottom();
          ctx.say.afterAppend('c9_big_bottom');
          ctx.ui.next('c9_big_btn');
        }
      };

      drawBigBuilding(ctx, onTap, new Set([1, 2, 3, 4, 5, 6, 7]), 'big-f');
    },
    exit(ctx) {
      ctx.stage.get('big_building')?.querySelectorAll<SVGElement>('[role="button"]').forEach((el) => disableInteractive(el));
    },
  },
  {
    id: 'c9_quiet',
    chapter: 9,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.sfx.setSuppressed(true);
      ctx.say.top('c9_quiet_top');
      ctx.say.bottom('c9_quiet_bottom');

      // Still building, no boil
      const g = svgEl('g');
      for (let f = 1; f <= 7; f++) {
        const y = 435 - f * 48;
        g.appendChild(
          sketch((seed) =>
            ctx.rc.rectangle(260, y, 280, 42, {
              seed: seed + f,
              stroke: SOFT_INK,
              strokeWidth: 2,
              fill: PAPER,
              fillStyle: 'solid',
            }), { boil: false },
          ),
        );
      }
      ctx.stage.add('quiet_building', g, 'props');
      ctx.ui.next('c9_quiet_btn');
    },
  },
  {
    id: 'c9_breath',
    chapter: 9,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.sfx.setSuppressed(false);
      ctx.say.clearTop();

      const lit = new Set<FloorNum>();
      drawBigBuilding(ctx, undefined, lit);

      const clauseIds: WordId[] = [
        'c9_breath_1',
        'c9_breath_2',
        'c9_breath_3',
        'c9_breath_4',
        'c9_breath_5',
        'c9_breath_6',
        'c9_breath_7',
        'c9_breath_8',
      ];
      const shown = new Set<number>();

      const holdBtn = ctx.ui.hold({
        name: 'breath',
        label: words.c9_breath_hold,
        durationMs: 8500,
        onProgress: (p) => {
          const targetStep = Math.max(1, Math.min(8, Math.floor(p * 8) + 1));
          for (let step = 1; step <= targetStep; step++) {
            if (!shown.has(step)) {
              shown.add(step);
              if (step <= 7) lit.add(step as FloorNum);
              drawBigBuilding(ctx, undefined, lit);
              ctx.say.topAppend(words[clauseIds[step - 1]!]);
              ctx.sfx.play('plink', 0.8 + step * 0.04);
              if (step === 8) {
                // Arrow from top back to floor 1
                const arrow = sketch((seed, mult) =>
                  ctx.rc.path('M 555 110 C 640 160 640 340 555 385', { seed, stroke: INK, strokeWidth: 3 * mult }),
                );
                ctx.stage.add('loop_arrow', arrow, 'fx');
              }
            }
          }
        },
        onDone: () => {
          holdBtn.el.disabled = true;
          const toast = svgEl('g', { transform: 'translate(400 72) scale(0.7)' }, propToast(ctx.rc, 7));
          ctx.stage.add('breath_toast', toast, 'fx');
          const score = ctx.store.scoreSummary();
          ctx.say.after('c9_breath_bottom');
          ctx.say.afterAppend('c9_bets', { n: score.right, m: score.total });

          const row = document.createElement('div');
          row.className = 'controls-row';
          const again = ctx.ui.btn('c9_end_again', () => {
            ctx.store.reset();
            ctx.jump('c0_title');
          }, 'play-again');
          row.appendChild(again.el);

          if (LONG_READ_URL) {
            const longBtn = ctx.ui.btn('c9_end_long', () => {
              window.open(LONG_READ_URL, '_blank', 'noopener,noreferrer');
            }, 'read-long');
            row.appendChild(longBtn.el);
          }

          const notesBtn = ctx.ui.btn('c9_end_notes', () => {
            window.location.href = appPath('notes');
          }, 'open-notes');
          row.appendChild(notesBtn.el);

          const shareBtn = ctx.ui.btn('c9_end_share', async () => {
            const shareUrl = window.location.origin + appPath('');
            if (typeof navigator.share === 'function') {
              try {
                await navigator.share({ title: words.meta_title, url: shareUrl });
                return;
              } catch {
                // fallback to clipboard
              }
            }
            if (navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(shareUrl);
            }
            const labelSpan = shareBtn.el.querySelector('span');
            if (labelSpan) labelSpan.textContent = words.ui_copied;
            else shareBtn.el.textContent = words.ui_copied;
          }, 'share-btn');
          row.appendChild(shareBtn.el);

          const credit = document.createElement('div');
          credit.className = 'small-print';
          credit.textContent = words.c9_end_credit;
          ctx.ui.addEnd(row);
          ctx.ui.addEnd(credit);
        },
      });
    },
  },
];
