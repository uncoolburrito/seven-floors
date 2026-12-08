/** Chapter 2: People — Malthus, the two levers, Ehrlich/Borlaug, lone villager. */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { words } from '../content/words.en';
import { createPeep, miniPeep, type PeepHandle } from '../draw/peep';
import { propField, propLever, propPlate, propSack } from '../draw/props';
import { makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Ctx, Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';

function drawFoodPiles(ctx: Ctx, perHead: number): void {
  const plateG = svgEl('g', { transform: 'translate(400 135)' });
  plateG.appendChild(propPlate(ctx.rc));
  const stacks = Math.max(1, Math.min(4, Math.round(perHead)));
  for (let i = 0; i < stacks; i++) {
    const s = propSack(ctx.rc, FLOOR_COLOURS[1], 0.55);
    s.setAttribute('transform', `translate(${(i - 1.5) * 14} -12) scale(0.55)`);
    plateG.appendChild(s);
  }
  ctx.stage.add('c2_plate_group', plateG, 'props');
}

function drawVillageGroup(ctx: Ctx, count: number): PeepHandle[] {
  ctx.stage.remove('c2_crowd');
  const g = svgEl('g');
  ctx.stage.add('c2_crowd', g, 'peeps');
  const handles: PeepHandle[] = [];

  if (count <= 60) {
    const cols = Math.min(10, count);
    const dx = Math.min(54, 540 / cols);
    const startX = 400 - ((cols - 1) * dx) / 2;
    for (let i = 0; i < count; i++) {
      const px = startX + (i % cols) * dx;
      const py = 270 + Math.floor(i / cols) * 46;
      const h = createPeep(ctx.rc, {
        x: px,
        y: py,
        scale: count > 24 ? 0.92 : 1.35,
        boil: count <= 25,
        onTap: () => h.react('hop'),
      });
      g.appendChild(h.g);
      handles.push(h);
    }
  } else {
    const showEyes = count <= 200;
    const cols = Math.ceil(Math.sqrt(count * 1.8));
    const dx = Math.min(26, 620 / cols);
    const dy = Math.min(22, 210 / Math.ceil(count / cols));
    const startX = 400 - ((cols - 1) * dx) / 2;
    for (let i = 0; i < count; i++) {
      const px = startX + (i % cols) * dx;
      const py = 225 + Math.floor(i / cols) * dy;
      g.appendChild(miniPeep(ctx.rc, px, py, i === 0 ? FLOOR_COLOURS[2] : PAPER, showEyes));
    }
  }
  return handles;
}

export const c2Slides: Slide[] = [
  {
    id: 'c2_meet',
    chapter: 2,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c2_meet_top');
      const introLine = document.createElement('div');
      introLine.className = 'words-bottom';
      introLine.textContent = words.c2_meet_bottom;
      ctx.say.topEl.appendChild(introLine);

      const field = svgEl('g', { transform: 'translate(290 385) scale(0.95 0.75)' });
      field.appendChild(propField(ctx.rc, 220, 95, FLOOR_COLOURS[1]));
      ctx.stage.add('c2_field', field, 'props');

      const food = ctx.kernel.fieldLimit(true, 1);
      const series = ctx.kernel.malthusRun(10, food, 7);
      const ratio = ctx.kernel.foodPerHead(10, food);
      ctx.recordKernel('foodPerHead', ratio);
      drawFoodPiles(ctx, ratio);
      drawVillageGroup(ctx, 10);

      const plateReadout = ctx.ui.readout(
        formatWord('c2_plate', { x: ratio.toFixed(1) }),
        'plate-readout',
      );

      await ctx.wait(2000);
      if (ctx.signal.aborted) return;

      // Reveal the 2.2 bet right below while keeping the Floor 2 intro visible!
      ctx.recordKernel('malthusRun', series);
      ctx.say.bottom('c2_malthus_q');
      const genReadout = ctx.ui.readout(
        formatWord('c2_malthus_gen', { n: 0, pop: series[0]! }),
        'gen-readout',
      );

      const bet = ctx.ui.bet({
        betId: 'c2_malthus',
        scored: true,
        options: [
          { id: 'four', labelId: 'c2_malthus_o_four' },
          { id: 'twice', labelId: 'c2_malthus_o_twice' },
          { id: 'same', labelId: 'c2_malthus_o_same' },
        ],
        onChoose: async (opt) => {
          bet.setReaction(formatWord(`c2_malthus_r_${opt}` as keyof typeof words));
          for (let g = 1; g < series.length; g++) {
            await ctx.wait(900);
            if (ctx.signal.aborted) return;
            const pop = series[g]!;
            const ph = ctx.kernel.foodPerHead(pop, food);
            drawFoodPiles(ctx, ph);
            drawVillageGroup(ctx, pop);
            plateReadout.textContent = formatWord('c2_plate', { x: ph.toFixed(1) });
            genReadout.textContent = formatWord('c2_malthus_gen', { n: g, pop });
            ctx.sfx.play('pop', 0.9 + g * 0.04);
          }
          bet.reveal();
          ctx.say.after('c2_malthus_after');
          ctx.say.afterAppend('c2_malthus_after2');
          ctx.ui.next('c2_malthus_btn', () => ctx.jump('c2_levers'));
        },
      });
    },
  },
  {
    id: 'c2_malthus',
    chapter: 2,
    async enter(ctx) {
      if (!ctx.stage.get('c2_field')) {
        const field = svgEl('g', { transform: 'translate(290 385) scale(0.95 0.75)' });
        field.appendChild(propField(ctx.rc, 220, 95, FLOOR_COLOURS[1]));
        ctx.stage.add('c2_field', field, 'props');
      }
      const food = ctx.kernel.fieldLimit(true, 1);
      const series = ctx.kernel.malthusRun(10, food, 7);
      ctx.recordKernel('malthusRun', series);

      drawFoodPiles(ctx, ctx.kernel.foodPerHead(series[0]!, food));
      drawVillageGroup(ctx, series[0]!);

      ctx.say.top('c2_malthus_q');
      const plateReadout = ctx.ui.readout(
        formatWord('c2_plate', { x: ctx.kernel.foodPerHead(series[0]!, food).toFixed(1) }),
        'plate-readout',
      );
      const genReadout = ctx.ui.readout(
        formatWord('c2_malthus_gen', { n: 0, pop: series[0]! }),
        'gen-readout',
      );

      const bet = ctx.ui.bet({
        betId: 'c2_malthus',
        scored: true,
        options: [
          { id: 'four', labelId: 'c2_malthus_o_four' },
          { id: 'twice', labelId: 'c2_malthus_o_twice' },
          { id: 'same', labelId: 'c2_malthus_o_same' },
        ],
        onChoose: async (opt) => {
          bet.setReaction(formatWord(`c2_malthus_r_${opt}` as keyof typeof words));
          for (let g = 1; g < series.length; g++) {
            await ctx.wait(900);
            if (ctx.signal.aborted) return;
            const pop = series[g]!;
            const ph = ctx.kernel.foodPerHead(pop, food);
            drawFoodPiles(ctx, ph);
            drawVillageGroup(ctx, pop);
            plateReadout.textContent = formatWord('c2_plate', { x: ph.toFixed(1) });
            genReadout.textContent = formatWord('c2_malthus_gen', { n: g, pop });
            ctx.sfx.play('pop', 0.9 + g * 0.04);
          }
          bet.reveal();
          ctx.say.after('c2_malthus_after');
          ctx.say.afterAppend('c2_malthus_after2');
          ctx.ui.next('c2_malthus_btn');
        },
      });
    },
  },
  {
    id: 'c2_levers',
    chapter: 2,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c2_levers_top');
      ctx.say.bottom('c2_levers_bottom');

      let birthsHigh = true;
      let deathsHigh = true;
      let pop = 40;
      let gapGens = 0;

      const pullDeaths = () => {
        if (!deathsHigh) return;
        deathsHigh = false;
        deathsSw.setChecked(true, true);
        deathsSw.input.disabled = true;
        midwife.react('hop');
        drawLevers();
        void runLoop();
      };

      const pullBirths = () => {
        if (deathsHigh || !birthsHigh) return;
        birthsHigh = false;
        birthsSw.setChecked(true, true);
        drawLevers();
        finish(false);
      };

      const drawLevers = () => {
        const bl = svgEl('g', { transform: 'translate(105 260)' });
        bl.appendChild(propLever(ctx.rc, words.c2_levers_label_births, birthsHigh, FLOOR_COLOURS[2]));
        if (!deathsHigh && birthsHigh) {
          makeInteractive(bl, {
            ariaLabel: words.c2_levers_label_births,
            onActivate: pullBirths,
            signal: ctx.signal,
          });
        }
        const dl = svgEl('g', { transform: 'translate(695 260)' });
        dl.appendChild(propLever(ctx.rc, words.c2_levers_label_deaths, deathsHigh, FLOOR_COLOURS[4]));
        if (deathsHigh) {
          makeInteractive(dl, {
            ariaLabel: words.c2_levers_label_deaths,
            onActivate: pullDeaths,
            signal: ctx.signal,
          });
        }
        ctx.stage.add('lever_births', bl, 'props');
        ctx.stage.add('lever_deaths', dl, 'props');
      };

      const midwife = createPeep(ctx.rc, {
        x: 735,
        y: 365,
        prop: 'midwife',
        onTap: () => midwife.react('hop'),
      });
      ctx.stage.addPeep('midwife', midwife, 'midwife');
      drawVillageGroup(ctx, Math.round(pop));

      const readout = ctx.ui.readout(
        formatWord('c2_levers_growing', { pop: Math.round(pop) }),
        'levers-pop',
      );
      readout.style.display = 'none';

      let finished = false;
      const finish = (autoDropped: boolean) => {
        if (finished) return;
        finished = true;
        deathsSw.input.disabled = true;
        birthsSw.input.disabled = true;
        const factor = ctx.kernel.transitionGap(gapGens);
        ctx.recordKernel('transitionGap', Number(factor.toFixed(1)));
        readout.textContent = formatWord('c2_levers_result', {
          n: gapGens,
          k: factor.toFixed(1),
        });
        ctx.say.clearBottom();
        if (autoDropped) {
          ctx.say.after('c2_levers_auto');
          ctx.say.afterAppend('c2_levers_after');
        } else {
          ctx.say.after('c2_levers_after');
        }
        ctx.ui.next('c2_levers_btn');
      };

      const runLoop = async () => {
        readout.style.display = '';
        for (let step = 0; step < 8; step++) {
          if (ctx.signal.aborted || !birthsHigh) break;
          if (step >= 2 && birthsSw.input.disabled) {
            birthsSw.input.disabled = false;
            drawLevers();
            ctx.say.bottom('c2_levers_wait');
          }
          await ctx.wait(1400);
          if (ctx.signal.aborted || !birthsHigh) break;
          gapGens++;
          pop = ctx.kernel.transitionStep(pop, 'high', 'low');
          ctx.recordKernel('transitionStep', Math.round(pop));
          drawVillageGroup(ctx, Math.round(pop));
          readout.textContent = formatWord('c2_levers_growing', { pop: Math.round(pop) });
          ctx.sfx.play('tick', 0.9 + step * 0.04);
        }
        if (!ctx.signal.aborted && birthsHigh) {
          birthsHigh = false;
          birthsSw.setChecked(true, true);
          drawLevers();
          finish(true);
        }
      };

      const deathsSw = ctx.ui.toggle({
        name: 'deaths',
        label: words.c2_levers_label_deaths,
        floor: 2,
        onChange: (down) => {
          if (down) pullDeaths();
        },
      });

      const birthsSw = ctx.ui.toggle({
        name: 'births',
        label: words.c2_levers_label_births,
        floor: 2,
        onChange: (down) => {
          if (down) pullBirths();
        },
      });
      birthsSw.input.disabled = true;
      drawLevers();
    },
  },
  {
    id: 'c2_bomb',
    chapter: 2,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c2_bomb_q');

      drawVillageGroup(ctx, 180);
      const curve = svgEl('g', { transform: 'translate(220 40)' });
      curve.appendChild(
        sketch((seed, mult) => [
          ctx.rc.line(0, 140, 360, 140, { seed, strokeWidth: 2 * mult, stroke: SOFT_INK }),
          ctx.rc.path('M 10 135 Q 240 132 340 18', { seed: seed + 1, strokeWidth: 3 * mult, stroke: FLOOR_COLOURS[2] }),
        ]),
      );
      ctx.stage.add('bomb_curve', curve, 'props');

      const bet = ctx.ui.bet({
        betId: 'c2_bomb',
        scored: true,
        options: [
          { id: 'yes', labelId: 'c2_bomb_o_yes' },
          { id: 'no', labelId: 'c2_bomb_o_no' },
        ],
        onChoose: async (opt) => {
          bet.setReaction(formatWord(`c2_bomb_r_${opt}` as keyof typeof words));
          bet.reveal();
          ctx.say.after('c2_bomb_after');
          ctx.say.afterAppend('c2_bomb_after2');
          ctx.ui.next('c2_bomb_btn');
        },
      });
    },
  },
  {
    id: 'c2_wrap',
    chapter: 2,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c2_wrap_top');
      ctx.say.bottom('c2_wrap_bottom');

      const lone = createPeep(ctx.rc, {
        x: 310,
        y: 340,
        state: 'sad',
        onTap: () => lone.react('shake'),
      });
      ctx.stage.addPeep('lone', lone);

      const pile = svgEl('g', { transform: 'translate(445 340)' });
      for (let i = 0; i < 6; i++) {
        const s = propSack(ctx.rc, FLOOR_COLOURS[1], 0.85);
        s.setAttribute('transform', `translate(${(i % 3) * 28} ${-Math.floor(i / 3) * 24})`);
        pile.appendChild(s);
      }
      ctx.stage.add('c2_pile', pile, 'props');

      await ctx.ui.placeFloor(2, 'c2_wrap_btn');
      void INK;
    },
  },
];
