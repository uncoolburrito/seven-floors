/** Chapter 8: Press play — the loop, Xiaogang rule switch, supply slack web, popping the toast. */
import { appPath, FLOOR_COLOURS, INK, PAPER, SOFT_INK, type CastKey, type FloorNum } from '../config';
import { words, type WordId } from '../content/words.en';
import { createPeep, type PeepHandle } from '../draw/peep';
import { propField, propToaster, propToast } from '../draw/props';
import { sketch, svgEl } from '../draw/sketch';
import type { Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';
import { createHoldChart } from '../ui/chart';

export const c8Slides: Slide[] = [
  {
    id: 'c8_loop',
    chapter: 8,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c8_loop_top');

      const loopIds: WordId[] = [
        'c8_loop_1', 'c8_loop_2', 'c8_loop_3',
        'c8_loop_4', 'c8_loop_5', 'c8_loop_6',
        'c8_loop_7', 'c8_loop_8', 'c8_loop_9',
      ];
      const lblEls: SVGTextElement[] = [];
      const cx = 225;
      const cy = 240;
      const ring = sketch((seed, mult) =>
        ctx.rc.ellipse(cx, cy, 146, 232, {
          seed,
          stroke: SOFT_INK,
          strokeWidth: 1.8 * mult,
          strokeLineDash: [6, 5],
        }),
      );
      ctx.stage.add('loop_ring', ring, 'links');

      loopIds.forEach((id, i) => {
        const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
        const x = i === 0 ? cx : cx + Math.cos(a) * 88;
        const y = i === 0 ? 84 : cy + Math.sin(a) * 148;
        const anchor = i === 0 ? 'middle' : i <= 4 ? 'start' : 'end';
        const txt = svgEl('text', {
          x: x.toFixed(1),
          y: y.toFixed(1),
          'text-anchor': anchor,
          'dominant-baseline': 'middle',
          'font-size': 19,
          'font-weight': 600,
          fill: SOFT_INK,
        });
        txt.textContent = words[id];
        ctx.stage.add(`loop_lbl_${i}`, txt, 'props');
        lblEls.push(txt);
      });

      const run = ctx.kernel.engineRun();
      ctx.recordKernel('engineRun', { points: run.length, lastLimit: Math.round(run[run.length - 1]!.limit) });
      const chart = createHoldChart(
        ctx.rc,
        run.map((p) => ({ x: p.season, y: p.limit })),
        { x: 525, y: 80, width: 245, height: 290, yLabel: words.c8_loop_axis, colour: INK },
      );
      chart.setProgress(0.02);
      ctx.stage.add('loop_chart', chart.g, 'props');

      const holdBtn = ctx.ui.hold({
        name: 'loop',
        label: words.c8_loop_hold,
        durationMs: 3600,
        onProgress: (p) => {
          chart.setProgress(p);
          const lit = Math.floor(p * 27) % 9;
          lblEls.forEach((el, idx) => {
            el.setAttribute('fill', idx === lit ? INK : SOFT_INK);
            el.setAttribute('font-weight', idx === lit ? '700' : '500');
          });
        },
        onDone: () => {
          holdBtn.el.disabled = true;
          lblEls.forEach((el) => {
            el.setAttribute('fill', INK);
            el.setAttribute('font-weight', '700');
          });
          ctx.say.after('c8_loop_after');
          ctx.ui.next('c8_loop_btn');
        },
      });
    },
  },
  {
    id: 'c8_switch',
    chapter: 8,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c8_switch_top');
      ctx.say.bottom('c8_switch_bottom');

      const field = svgEl('g', { transform: 'translate(220 210)' }, propField(ctx.rc, 260, 110));
      ctx.stage.add('sw_field', field, 'props');

      const farmers: PeepHandle[] = [];
      for (let i = 0; i < 18; i++) {
        const p = createPeep(ctx.rc, {
          x: 110 + (i % 9) * 68,
          y: 365 + Math.floor(i / 9) * 58,
          scale: 0.56,
          boil: false,
          state: 'hungry',
        });
        ctx.stage.addPeep(`xg_${i}`, p);
        farmers.push(p);
      }

      const hEl = ctx.ui.readout('', 'switch-harvest');
      let unlocked = false;

      const update = (familyPlots: boolean, notify: boolean) => {
        const mult = familyPlots ? ctx.kernel.RULE_SWITCH.familyPlots : ctx.kernel.RULE_SWITCH.collective;
        ctx.recordKernel('RULE_SWITCH', mult);
        hEl.textContent = formatWord('c8_switch_harvest', { n: mult });
        farmers.forEach((p) => p.setState(familyPlots ? 'happy' : 'hungry'));

        // Harvest bar
        const bar = sketch((seed, sMult) =>
          ctx.rc.rectangle(540, 320 - mult * 36, 56, mult * 36, {
            seed,
            stroke: INK,
            strokeWidth: 2 * sMult,
            fill: FLOOR_COLOURS[familyPlots ? 1 : 2],
            fillStyle: 'hachure',
            hachureGap: 4,
          }),
        );
        ctx.stage.add('sw_bar', bar, 'props');

        if (notify && familyPlots && !unlocked) {
          unlocked = true;
          ctx.say.clearBottom();
          ctx.say.after('c8_switch_after');
          ctx.ui.next('c8_switch_btn');
        }
      };

      ctx.ui.toggle({
        name: 'rule',
        label: `${words.c8_switch_a} → ${words.c8_switch_b}`,
        floor: 6,
        onChange: (on) => update(on, true),
      });
      update(false, false);
    },
  },
  {
    id: 'c8_slack',
    chapter: 8,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c8_slack_top');
      ctx.say.bottom('c8_slack_bottom');

      const n = ctx.kernel.WEB.suppliers;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return { x: 400 + Math.cos(a) * 195, y: 245 + Math.sin(a) * 165 };
      });

      const levelLabels: Record<(typeof ctx.kernel.SLACK_LEVELS)[number]['id'], string> = {
        fat: words.c8_slack_dial_fat,
        some: words.c8_slack_dial_some,
        thin: words.c8_slack_dial_thin,
        none: words.c8_slack_dial_none,
      };

      const priceEl = ctx.ui.readout('', 'slack-price');
      const countEl = ctx.ui.readout('', 'slack-count');

      let curSpare: number = ctx.kernel.SLACK_LEVELS[0].spare;
      let betStarted = false;
      let canRunFree = false;
      let sentFirstShock = false;

      const drawWeb = (spare: number, stoppedSet = new Set<number>()) => {
        const res = ctx.kernel.slackCascade(spare);
        const linkG = svgEl('g');
        res.suppliersOf.forEach((deps, i) => {
          const p1 = pts[i]!;
          for (const d of deps) {
            const p0 = pts[d]!;
            linkG.appendChild(
              svgEl('line', {
                x1: p0.x,
                y1: p0.y,
                x2: p1.x,
                y2: p1.y,
                stroke: SOFT_INK,
                'stroke-width': 1.2,
              }),
            );
          }
        });
        ctx.stage.add('web_links', linkG, 'links');

        const nodeG = svgEl('g');
        for (let i = 0; i < n; i++) {
          const pt = pts[i]!;
          const failed = stoppedSet.has(i);
          nodeG.appendChild(
            svgEl('circle', {
              cx: pt.x,
              cy: pt.y,
              r: 12,
              fill: failed ? SOFT_INK : res.hasSpare[i] ? FLOOR_COLOURS[5] : PAPER,
              stroke: INK,
              'stroke-width': 2.2,
            }),
          );
          if (res.hasSpare[i]) {
            nodeG.appendChild(
              svgEl('rect', {
                x: pt.x - 5,
                y: pt.y - 22,
                width: 10,
                height: 8,
                fill: FLOOR_COLOURS[1],
                stroke: INK,
                'stroke-width': 1.4,
              }),
            );
          }
        }
        ctx.stage.add('web_ring', nodeG, 'peeps');
      };

      const runShock = async () => {
        const res = ctx.kernel.slackCascade(curSpare);
        ctx.recordKernel('slackCascade', { spare: curSpare, failed: res.failed });
        const stopped = new Set<number>();
        for (let w = 0; w < res.waves.length; w++) {
          for (const v of res.waves[w]!) stopped.add(v);
          drawWeb(curSpare, stopped);
          countEl.textContent = formatWord('c8_slack_count', { n: stopped.size });
          ctx.sfx.play('tick', 0.8 + w * 0.05);
          await ctx.wait(110);
        }
        return res;
      };

      const dial = ctx.ui.dial({
        name: 'slack',
        labelText: levelLabels.fat,
        floor: 4,
        stops: ctx.kernel.SLACK_LEVELS.map((l) => ({ value: l, label: levelLabels[l.id] })),
        onChange: (stop) => {
          curSpare = stop.value.spare;
          dial.setLabel(stop.label);
          const p = ctx.kernel.toastPrice(curSpare);
          priceEl.textContent = formatWord('c8_slack_price', { p: p.toFixed(2) });
          drawWeb(curSpare);
          if (stop.value.id === 'none' && !betStarted) {
            betStarted = true;
            showBet();
          }
        },
      });

      const p0 = ctx.kernel.toastPrice(curSpare);
      priceEl.textContent = formatWord('c8_slack_price', { p: p0.toFixed(2) });
      drawWeb(curSpare);

      const showBet = () => {
        ctx.say.bottom('c8_slack_q');
        const bet = ctx.ui.bet({
          betId: 'c8_slack',
          scored: true,
          options: [
            { id: 'one', labelId: 'c8_slack_o_one' },
            { id: 'few', labelId: 'c8_slack_o_few' },
            { id: 'all', labelId: 'c8_slack_o_all' },
          ],
          onChoose: () => {
            bet.setReaction(formatWord(`c8_slack_r_${bet.getChoice()}` as keyof typeof words));
            if (!canRunFree) {
              canRunFree = true;
              ctx.ui.btn('c8_slack_do', async () => {
                await runShock();
                bet.reveal();
                if (!sentFirstShock) {
                  sentFirstShock = true;
                  ctx.say.after('c8_slack_after');
                  ctx.say.afterAppend('c8_slack_hint');
                  ctx.ui.next('c8_slack_btn');
                }
              }, 'send-shock');
            }
          },
        });
      };
    },
  },
  {
    id: 'c8_toast',
    chapter: 8,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c8_toast_top');
      ctx.say.bottom('c8_toast_bottom');

      const toaster = svgEl('g', { transform: 'translate(400 265) scale(1.45)' }, propToaster(ctx.rc, { colour: FLOOR_COLOURS[1] }));
      ctx.stage.add('final_toaster', toaster, 'props');

      const castOrder: CastKey[] = ['farmer', 'midwife', 'tinkerer', 'pinmaker', 'trader', 'sheriff', 'storyteller'];
      const castPeeps: PeepHandle[] = [];
      castOrder.forEach((ck, i) => {
        const px = 95 + i * 102;
        const h = createPeep(ctx.rc, {
          x: px,
          y: 380,
          prop: ck,
          scale: ck === 'sheriff' ? 1.65 : 1.35,
          onTap: () => h.react('hop'),
        });
        ctx.stage.addPeep(`cast_${ck}`, h, ck);
        castPeeps.push(h);
      });

      let popped = false;
      const pushBtn = ctx.ui.btn('c8_toast_do', async () => {
        if (popped) return;
        popped = true;
        pushBtn.el.remove();
        for (let i = 0; i < 3; i++) {
          ctx.sfx.play('tick', 0.9 + i * 0.1);
          await ctx.wait(320);
        }
        ctx.sfx.play('ding');
        ctx.sfx.play('yay');
        const slice = svgEl('g', { transform: 'translate(400 230) scale(0.95)' }, propToast(ctx.rc, 7));
        ctx.stage.add('popped_toast', slice, 'fx');
        for (let c = 0; c < 10; c++) {
          ctx.stage.add(
            `crumb_${c}`,
            svgEl('circle', { cx: 340 + c * 14, cy: 170 + (c % 3) * 18, r: 3, fill: FLOOR_COLOURS[(c % 7 + 1) as FloorNum] }),
            'fx',
          );
        }
        castPeeps.forEach((p) => {
          p.setState('happy');
          p.react('hop');
        });
        await ctx.tween(350, (t) => {
          const y = 230 - t * 65;
          slice.setAttribute('transform', `translate(400 ${y.toFixed(1)}) scale(0.95)`);
        });
        ctx.say.clearBottom();
        ctx.say.after('c8_toast_after');
        ctx.ui.next('c8_toast_btn');
      }, 'push-lever');
      void appPath;
    },
  },
];
