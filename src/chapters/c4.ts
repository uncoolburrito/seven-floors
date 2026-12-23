/** Chapter 4: Work — one pin alone, ten-person line, market size, fragility, toaster web. */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { words, type WordId } from '../content/words.en';
import { drawLink, travelAlong } from '../draw/lines';
import { createPeep, type PeepHandle } from '../draw/peep';
import { propPin, propToaster } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Ctx, Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';

const STEP_WORD: Record<number, WordId> = {
  1: 'c4_step_1',
  2: 'c4_step_2',
  3: 'c4_step_3',
  4: 'c4_step_4',
  5: 'c4_step_5',
  6: 'c4_step_6',
  7: 'c4_step_6',
  8: 'c4_step_6',
  9: 'c4_step_9',
  17: 'c4_step_17',
  18: 'c4_step_18',
};

function drawBenchRow(ctx: Ctx, count: number, onTapPeep?: (idx: number) => void): PeepHandle[] {
  ctx.stage.remove('c4_stools');
  ctx.stage.remove('c4_bench');
  const bench = sketch((seed, mult) =>
    ctx.rc.rectangle(70, 290, 660, 18, {
      seed,
      stroke: INK,
      strokeWidth: 2.2 * mult,
      fill: PAPER,
      fillStyle: 'solid',
    }),
  );
  ctx.stage.add('c4_bench', bench, 'props');

  const peeps: PeepHandle[] = [];
  for (let i = 0; i < 10; i++) {
    ctx.stage.remove(`c4_worker_${i}`);
    const sx = 100 + i * 66;
    if (i < count) {
      const h = createPeep(ctx.rc, {
        x: sx,
        y: 288,
        scale: 1.05,
        prop: i === 0 ? 'pinmaker' : null,
      });
      if (onTapPeep) {
        makeInteractive(h.g, {
          ariaLabel: `${words.c4_break_pick} (${i + 1})`,
          testId: `c4-worker-${i}`,
          onActivate: () => onTapPeep(i),
          signal: ctx.signal,
        });
      }
      ctx.stage.addPeep(`c4_worker_${i}`, h, i === 0 ? 'pinmaker' : undefined);
      peeps.push(h);
    }
  }
  return peeps;
}

export const c4Slides: Slide[] = [
  {
    id: 'c4_alone',
    chapter: 4,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c4_alone_top');
      ctx.say.bottom('c4_alone_bottom');

      const workers = drawBenchRow(ctx, 1);
      const pinG = svgEl('g', { transform: 'translate(220 220)' }, propPin(ctx.rc, 1));
      ctx.stage.add('c4_pin', pinG, 'props');

      let step = 0;
      const total = ctx.kernel.PINS.steps;
      const drawNotches = () => {
        const g = svgEl('g', { transform: 'translate(130 130)' });
        for (let i = 0; i < total; i++) {
          g.appendChild(
            sketch(
              (seed, mult) =>
                ctx.rc.rectangle(i * 30, 0, 22, 18, {
                  seed: seed + i,
                  stroke: INK,
                  strokeWidth: 1.6 * mult,
                  fill: i < step ? FLOOR_COLOURS[4] : PAPER,
                  fillStyle: i < step ? 'hachure' : 'solid',
                  hachureGap: 3,
                }),
              { boil: false },
            ),
          );
        }
        ctx.stage.add('c4_notches', g, 'props');
      };
      drawNotches();

      const stepEl = ctx.ui.readout('', 'pin-step');
      const countEl = ctx.ui.readout(
        formatWord('c4_alone_count', { n: 0 }),
        'pin-count',
      );

      const stepBtn = ctx.ui.btn('c4_alone_do', () => {
        if (step >= total) return;
        step++;
        ctx.sfx.play('tick', 0.8 + step * 0.03);
        workers[0]?.react('hop');
        pinG.textContent = '';
        pinG.appendChild(propPin(ctx.rc, step));
        drawNotches();
        const named = STEP_WORD[step];
        const base = formatWord('c4_alone_step', { n: step });
        stepEl.textContent = named ? `${base} · ${words[named]}` : base;

        if (step >= total) {
          stepBtn.el.remove();
          const made = ctx.kernel.pinsPerDay(1, false);
          ctx.recordKernel('pinsPerDay', made);
          countEl.textContent = formatWord('c4_alone_count', { n: made });
          ctx.sfx.play('ding');
          ctx.say.clearBottom();
          ctx.say.after('c4_alone_after');
          ctx.ui.next('c4_alone_btn');
        }
      }, 'pin-step-btn');
    },
  },
  {
    id: 'c4_split',
    chapter: 4,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c4_split_q');
      drawBenchRow(ctx, 10);

      const countEl = ctx.ui.readout('', 'split-count');

      const bet = ctx.ui.bet({
        betId: 'c4_split',
        scored: true,
        options: [
          { id: '10', labelId: 'c4_split_o_10' },
          { id: '100', labelId: 'c4_split_o_100' },
          { id: '1000', labelId: 'c4_split_o_1000' },
          { id: '48000', labelId: 'c4_split_o_48000' },
        ],
        onChoose: async (opt) => {
          const target = ctx.kernel.pinsPerDay(10, true);
          ctx.recordKernel('pinsPerDay', target);

          for (let i = 0; i < 9; i++) {
            const x1 = 100 + i * 66;
            const x2 = x1 + 66;
            await travelAlong(ctx.stage.fxLayer, ctx.rc, x1, 250, x2, 250, 'pin', 240, ctx.signal);
            ctx.sfx.play('tick', 0.9 + i * 0.03);
            countEl.textContent = formatWord('c4_split_count', {
              n: ctx.formatWhole(Math.round((target * (i + 1)) / 9)),
            });
          }
          countEl.textContent = formatWord('c4_split_count', { n: ctx.formatWhole(target) });
          bet.setReaction(formatWord(`c4_split_r_${opt}` as keyof typeof words));
          bet.reveal();
          ctx.say.after('c4_split_after');
          ctx.ui.next('c4_split_btn');
        },
      });
    },
  },
  {
    id: 'c4_market',
    chapter: 4,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c4_market_top');
      drawBenchRow(ctx, 10);

      const stops = [100, 500, 1000, 5000, 10000, 25000, 48000, 100000];
      const busyEl = ctx.ui.readout('', 'market-busy');
      const noteEl = document.createElement('div');
      noteEl.className = 'small-print';

      let reachedFull = false;
      const updateForDemand = (n: number, notify: boolean) => {
        dial.setLabel(formatWord('c4_market_dial', { n: ctx.formatWhole(n) }));
        const pct = ctx.kernel.busyShare(n) * 100;
        ctx.recordKernel('busyShare', Number(pct.toFixed(2)));
        if (pct >= 100) {
          busyEl.textContent = words.c4_market_busy_full;
        } else {
          const pStr = pct < 10 ? pct.toFixed(1) : String(Math.round(pct));
          busyEl.textContent = formatWord('c4_market_busy', { p: pStr });
        }

        const bg = svgEl('g');
        if (n < 48000) {
          bg.appendChild(
            sketch((seed, mult) => [
              ctx.rc.rectangle(300, 80, 60, 44, { seed, stroke: SOFT_INK, strokeWidth: 1.5 * mult, fill: PAPER }),
              ctx.rc.polygon([[295, 80], [330, 55], [365, 80]], { seed, stroke: SOFT_INK, strokeWidth: 1.5 * mult }),
              ctx.rc.rectangle(390, 90, 55, 34, { seed: seed + 1, stroke: SOFT_INK, strokeWidth: 1.5 * mult, fill: PAPER }),
            ]),
          );
          noteEl.textContent = words.c4_market_village;
        } else {
          bg.appendChild(
            sketch((seed, mult) => [
              ctx.rc.path('M 140 120 Q 380 40 660 110', { seed, stroke: FLOOR_COLOURS[4], strokeWidth: 3 * mult }),
              ctx.rc.path('M 200 60 Q 400 140 600 65', { seed: seed + 2, stroke: SOFT_INK, strokeWidth: 2 * mult, strokeLineDash: [5, 4] }),
            ]),
          );
          noteEl.textContent = words.c4_market_nation;
        }
        ctx.stage.add('market_bg', bg, 'links');

        if (notify && n >= 48000 && !reachedFull) {
          reachedFull = true;
          ctx.say.after('c4_market_after');
          ctx.ui.next('c4_market_btn');
        }
      };

      const dial = ctx.ui.dial({
        name: 'market',
        labelText: formatWord('c4_market_dial', { n: '100' }),
        floor: 4,
        stops: stops.map((v) => ({ value: v, label: ctx.formatWhole(v) })),
        onChange: (stop) => updateForDemand(stop.value, true),
      });
      ctx.ui.add(noteEl);
      updateForDemand(stops[0]!, false);
    },
  },
  {
    id: 'c4_break',
    chapter: 4,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c4_break_top');

      const countEl = ctx.ui.readout(
        formatWord('c4_split_count', { n: ctx.formatWhole(ctx.kernel.pinsPerDay(10, true)) }),
        'break-count',
      );

      let broken = false;
      const sendHome = (idx: number) => {
        if (broken) return;
        broken = true;
        pickFallback.el.remove();
        for (let i = 0; i < 10; i++) {
          disableInteractive(ctx.stage.getPeep(`c4_worker_${i}`)?.g);
        }
        ctx.sfx.play('sad');
        const p = ctx.stage.getPeep(`c4_worker_${idx}`);
        p?.setState('gone');
        const stopped = ctx.kernel.pinsPerDay(9, true);
        ctx.recordKernel('pinsPerDay', stopped);
        countEl.textContent = words.c4_break_count;
        ctx.say.after('c4_break_after');
        ctx.say.afterAppend('c4_break_after2');
        ctx.ui.next('c4_break_btn');
      };

      drawBenchRow(ctx, 10, (idx) => sendHome(idx));
      const pickFallback = ctx.ui.btn('c4_break_pick', () => sendHome(4), 'send-home');
    },
    exit(ctx) {
      for (let i = 0; i < 10; i++) {
        disableInteractive(ctx.stage.getPeep(`c4_worker_${i}`)?.g);
      }
    },
  },
  {
    id: 'c4_web',
    chapter: 4,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c4_web_top');

      const toaster = svgEl('g', { transform: 'translate(400 250) scale(1.45)' }, propToaster(ctx.rc, { colour: FLOOR_COLOURS[4] }));
      ctx.stage.add('web_toaster', toaster, 'props');

      const linkG = svgEl('g');
      const nodesG = svgEl('g');
      const nodeCoords: Array<[number, number]> = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const dist = 125 + (i % 3) * 65;
        const x = 400 + Math.cos(a) * dist;
        const y = 240 + Math.sin(a) * dist * 0.68;
        nodeCoords.push([x, y]);
        linkG.appendChild(drawLink(ctx.rc, x, y, 400, 240, { boil: false, colour: SOFT_INK }));
        nodesG.appendChild(svgEl('circle', { cx: x, cy: y, r: 6, fill: FLOOR_COLOURS[((i % 4) + 1) as 1 | 2 | 3 | 4], stroke: INK, 'stroke-width': 1.5 }));
      }
      ctx.stage.add('web_links', linkG, 'links');
      ctx.stage.add('web_nodes', nodesG, 'peeps');
      ctx.stage.addPeep('web_maker', createPeep(ctx.rc, { x: 110, y: 385, prop: 'pinmaker', scale: 1.35 }));

      // Animate parts flying inward along lines to assemble the toaster
      void Promise.all(
        nodeCoords.filter((_, idx) => idx % 4 === 0).map(([x, y], idx) =>
          ctx.wait(idx * 120).then(() => travelAlong(ctx.stage.fxLayer, ctx.rc, x, y, 400, 240, 'pin', 500, ctx.signal)),
        ),
      );

      ctx.say.bottom('c4_web_bottom');
      await ctx.ui.placeFloor(4, 'c4_web_btn');
    },
  },
];
