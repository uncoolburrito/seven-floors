/** Chapter 5: Coordination — stranger trade, gossip cheat, town dial, money ring, bank, bank run, patches. */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { words, type WordId } from '../content/words.en';
import { drawLink, travelAlong } from '../draw/lines';
import { createPeep, miniPeep, type PeepHandle } from '../draw/peep';
import { propBank, propCoin, propSack, propSlip, propToaster, propWorks } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';

export const c5Slides: Slide[] = [
  {
    id: 'c5_stranger',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_stranger_top');
      ctx.say.bottom('c5_stranger_q');

      const you = createPeep(ctx.rc, { x: 240, y: 310 });
      const stranger = createPeep(ctx.rc, { x: 560, y: 310 });
      const sack = svgEl('g', { transform: 'translate(278 295) scale(0.75)' }, propSack(ctx.rc, FLOOR_COLOURS[1]));
      const faintToaster = svgEl('g', { transform: 'translate(240 165) scale(0.7)', opacity: 0.45 }, propToaster(ctx.rc, { colour: FLOOR_COLOURS[5] }));
      ctx.stage.addPeep('stranger_you', you);
      ctx.stage.addPeep('stranger_other', stranger);
      ctx.stage.add('stranger_sack', sack, 'fx');
      ctx.stage.add('stranger_toaster', faintToaster, 'props');

      ctx.ui.bet({
        betId: 'c5_stranger',
        scored: false,
        options: [
          { id: 'trade', labelId: 'c5_stranger_o_trade' },
          { id: 'keep', labelId: 'c5_stranger_o_keep' },
        ],
        onChoose: async (opt) => {
          if (opt === 'trade') {
            await travelAlong(ctx.stage.fxLayer, ctx.rc, 278, 295, 540, 295, 'sack', 380, ctx.signal);
            sack.remove();
            stranger.setState('happy');
            you.setState('sad');
            await ctx.tween(420, (t) => stranger.setXY(560 + t * 180, 310));
            ctx.say.after('c5_stranger_r_trade');
          } else {
            faintToaster.setAttribute('opacity', '0.12');
            ctx.say.after('c5_stranger_r_keep');
          }
          ctx.say.afterAppend('c5_stranger_after');
          ctx.ui.next('c5_stranger_btn');
        },
      });
    },
  },
  {
    id: 'c5_cheat',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_cheat_q');

      const n = 30;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return { x: 400 + Math.cos(a) * 230, y: 255 + Math.sin(a) * 165 };
      });
      const peeps: PeepHandle[] = [];
      for (let i = 0; i < n; i++) {
        const pt = pts[i]!;
        const p = createPeep(ctx.rc, {
          x: pt.x,
          y: pt.y,
          scale: 0.45,
          boil: false,
          state: i === 0 ? 'acting' : 'idle',
        });
        ctx.stage.addPeep(`cheat_p_${i}`, p);
        peeps.push(p);
      }

      const seasonEl = ctx.ui.readout('', 'cheat-season');
      const resultEl = ctx.ui.readout('', 'cheat-result');

      const bet = ctx.ui.bet({
        betId: 'c5_cheat',
        scored: true,
        options: [
          { id: 'cheat', labelId: 'c5_cheat_o_cheat' },
          { id: 'honest', labelId: 'c5_cheat_o_honest' },
        ],
        onChoose: async (opt) => {
          bet.setReaction(formatWord(`c5_cheat_r_${opt}` as keyof typeof words));
          const cheatSeries = ctx.kernel.cheatHaulBySeason(30);
          const honestFinal = ctx.kernel.honestHaul();
          ctx.recordKernel('cheatHaulBySeason', cheatSeries);
          const waves = ctx.kernel.hopsFrom(n, ctx.kernel.ringLinks(n, 3), 1);

          for (let s = 0; s < cheatSeries.length; s++) {
            await ctx.wait(s < 2 ? 600 : 350);
            if (ctx.signal.aborted) return;
            const cVal = Math.round(cheatSeries[s]!);
            const hVal = (s + 1) * ctx.kernel.TRADE.honest;
            seasonEl.textContent = formatWord('c5_cheat_season', { n: s + 1 });
            resultEl.textContent = formatWord('c5_cheat_result', { a: cVal, b: hVal });
            ctx.sfx.play('tick', 0.9 + s * 0.03);
            if (s === 0) {
              // Gossip spreads hop by hop along the ring (350 ms per wave)
              for (const wave of waves) {
                if (ctx.signal.aborted) return;
                for (const idx of wave) {
                  if (idx !== 0) peeps[idx]?.setState('crossed');
                }
                ctx.sfx.play('pop');
                await ctx.wait(350);
              }
            }
          }
          resultEl.textContent = formatWord('c5_cheat_result', {
            a: Math.round(cheatSeries[cheatSeries.length - 1]!),
            b: honestFinal,
          });
          bet.reveal();
          ctx.say.after('c5_cheat_after');
          ctx.ui.next('c5_cheat_btn');
        },
      });
    },
  },
  {
    id: 'c5_town',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_town_top');
      ctx.say.bottom('c5_town_bottom');

      const sizes = [30, 150, 1000, 10000, 1000000];
      const barsEl = ctx.ui.readout('', 'town-bars');
      let finished = false;

      const drawTown = async (size: number, notify: boolean) => {
        dial.setLabel(formatWord('c5_town_dial', { n: ctx.formatWhole(size) }));
        const cHaul = Math.round(ctx.kernel.cheatHaul(size));
        const hHaul = ctx.kernel.honestHaul();
        ctx.recordKernel('cheatHaul', { size, cheat: cHaul, honest: hHaul });
        barsEl.textContent = formatWord('c5_town_bars', { a: cHaul, b: hHaul });

        const dotLayer = svgEl('g');
        const showCount = Math.min(size, 260);
        for (let i = 0; i < showCount; i++) {
          const x = 90 + ((i * 47) % 340);
          const y = 95 + ((i * 71) % 300);
          dotLayer.appendChild(miniPeep(ctx.rc, x, y, i < 20 ? FLOOR_COLOURS[5] : PAPER, showCount <= 180));
        }
        // Gossip circle around victim
        dotLayer.appendChild(
          sketch((seed, mult) => ctx.rc.circle(260, 240, 150, { seed, stroke: SOFT_INK, strokeWidth: 2 * mult, strokeLineDash: [6, 4] })),
        );
        // Two bars on the right
        dotLayer.appendChild(
          sketch((seed, mult) => [
            ctx.rc.rectangle(530, 380 - cHaul * 8, 56, Math.max(8, cHaul * 8), { seed, stroke: INK, strokeWidth: 2 * mult, fill: FLOOR_COLOURS[6], fillStyle: 'hachure', hachureGap: 4 }),
            ctx.rc.rectangle(620, 380 - hHaul * 8, 56, hHaul * 8, { seed: seed + 1, stroke: INK, strokeWidth: 2 * mult, fill: FLOOR_COLOURS[5], fillStyle: 'hachure', hachureGap: 4 }),
          ]),
        );
        ctx.stage.add('town_scene', dotLayer, 'props');

        if (notify && cHaul > hHaul && !finished) {
          finished = true;
          ctx.sfx.play('pop');
          ctx.say.clearBottom();
          ctx.say.after('c5_town_wins');
          await ctx.wait(1500);
          if (ctx.signal.aborted) return;
          ctx.say.afterAppend('c5_town_after');
          ctx.ui.next('c5_town_btn');
        }
      };

      const dial = ctx.ui.dial({
        name: 'town',
        labelText: formatWord('c5_town_dial', { n: '30' }),
        floor: 5,
        stops: sizes.map((v) => ({ value: v, label: ctx.formatWhole(v) })),
        onChange: (stop) => { void drawTown(stop.value, true); },
      });
      void drawTown(sizes[0]!, false);
    },
  },
  {
    id: 'c5_ring',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_ring_top');
      ctx.say.bottom('c5_ring_bottom');

      const ring = ctx.kernel.coinRing(6);
      ctx.recordKernel('coinRing', ring);
      const goodsIds: WordId[] = [
        'c5_ring_good_1',
        'c5_ring_good_2',
        'c5_ring_good_3',
        'c5_ring_good_4',
        'c5_ring_good_5',
        'c5_ring_good_6',
      ];
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        return { x: 400 + Math.cos(a) * 190, y: 265 + Math.sin(a) * 145 };
      });
      const peeps: PeepHandle[] = [];
      for (let i = 0; i < 6; i++) {
        const pt = pts[i]!;
        const p = createPeep(ctx.rc, {
          x: pt.x,
          y: pt.y,
          scale: 1.15,
          onTap: () => trySwap(i),
        });
        ctx.stage.addPeep(`ring_p_${i}`, p);
        peeps.push(p);
        const lbl = svgEl('text', { x: pt.x, y: pt.y + 34, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, fill: INK });
        lbl.textContent = words[goodsIds[i]!];
        ctx.stage.add(`ring_lbl_${i}`, lbl, 'props');
      }

      let failTries = 0;
      let betShown = false;

      const trySwap = (idx: number) => {
        if (betShown) return;
        failTries++;
        const nextIdx = (idx + 1) % 6;
        peeps[idx]?.react('shake');
        ctx.sfx.play('sad');
        ctx.say.bottom('c5_ring_fail', {
          have: words[goodsIds[idx]!],
          want: words[goodsIds[nextIdx]!],
        });
        if (failTries >= 2 && !betShown) {
          betShown = true;
          pickFallback.remove();
          showBet();
        }
      };

      const pickFallback = ctx.ui.pickForMe(() => trySwap(failTries % 6));

      const showBet = () => {
        ctx.say.top('c5_ring_q');
        ctx.say.clearBottom();
        const bet = ctx.ui.bet({
          betId: 'c5_ring',
          scored: true,
          options: [
            { id: '6', labelId: 'c5_ring_o_6' },
            { id: '3', labelId: 'c5_ring_o_3' },
            { id: '1', labelId: 'c5_ring_o_1' },
          ],
          onChoose: (opt) => {
            bet.setReaction(formatWord(`c5_ring_r_${opt}` as keyof typeof words));
            const dropBtn = ctx.ui.btn('c5_ring_do', async () => {
              dropBtn.el.remove();
              for (const t of ring.trades) {
                const a = pts[t.buyer]!;
                const b = pts[t.seller]!;
                await travelAlong(ctx.stage.fxLayer, ctx.rc, a.x, a.y - 25, b.x, b.y - 25, 'coin', 280, ctx.signal);
                peeps[t.buyer]?.setState('happy');
                peeps[t.buyer]?.react('hop');
                ctx.sfx.play('coin', 0.9 + t.buyer * 0.05);
              }
              bet.reveal();
              ctx.say.after('c5_ring_result');
              ctx.say.afterAppend('c5_ring_after');
              ctx.ui.next('c5_ring_btn');
            }, 'drop-coin');
          },
        });
      };
    },
  },
  {
    id: 'c5_bank',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_bank_top');

      const trader = createPeep(ctx.rc, { x: 180, y: 265, prop: 'trader' });
      const bank = svgEl('g', { transform: 'translate(310 265)' }, propBank(ctx.rc, false));
      const works = svgEl('g', { transform: 'translate(610 265)' }, propWorks(ctx.rc, 'toast', true));
      ctx.stage.addPeep('trader', trader, 'trader');
      ctx.stage.add('c5_bank', bank, 'props');
      ctx.stage.add('c5_works', works, 'props');

      const depositorsG = svgEl('g');
      for (let i = 0; i < 20; i++) {
        const px = 90 + (i % 10) * 38;
        const py = 360 + Math.floor(i / 10) * 55;
        const p = createPeep(ctx.rc, { x: px, y: py, scale: 0.55, boil: false });
        depositorsG.appendChild(p.g);
      }
      ctx.stage.add('c5_depositors', depositorsG, 'peeps');

      let step: 'deposit' | 'lend' | 'done' = 'deposit';
      const doLend = async () => {
        if (step !== 'lend') return;
        step = 'done';
        disableInteractive(bank);
        for (let i = 0; i < 6; i++) {
          await travelAlong(ctx.stage.fxLayer, ctx.rc, 310, 235, 610, 235, 'coin', 140, ctx.signal);
          ctx.sfx.play('pop');
        }
        works.textContent = '';
        works.appendChild(propWorks(ctx.rc, 'toast', false));
        ctx.say.clearBottom();
        ctx.say.after('c5_bank_bottom');
        ctx.ui.next('c5_bank_btn');
      };

      const doDeposit = async () => {
        if (step !== 'deposit') return;
        step = 'lend';
        disableInteractive(depositorsG);
        for (let i = 0; i < 5; i++) {
          await travelAlong(ctx.stage.fxLayer, ctx.rc, 120 + i * 50, 355, 310, 235, 'coin', 140, ctx.signal);
          ctx.sfx.play('coin');
        }
        ctx.say.bottom('c5_bank_lend');
        makeInteractive(bank, {
          ariaLabel: words.c5_bank_lend,
          testId: 'lend-vault',
          onActivate: () => void doLend(),
          signal: ctx.signal,
        });
      };

      makeInteractive(depositorsG, {
        ariaLabel: formatWord('c5_bank_top'),
        testId: 'deposit-all',
        onActivate: () => void doDeposit(),
        signal: ctx.signal,
      });
    },
  },
  {
    id: 'c5_run',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_run_top');
      ctx.say.bottom('c5_run_q');

      const bank = svgEl('g', { transform: 'translate(220 265)' }, propBank(ctx.rc, false));
      ctx.stage.add('run_bank', bank, 'props');

      const queuePeeps: PeepHandle[] = [];
      for (let i = 0; i < 12; i++) {
        const p = createPeep(ctx.rc, { x: 420 + (i % 6) * 52, y: 295 + Math.floor(i / 6) * 70, scale: 0.95, boil: false });
        ctx.stage.addPeep(`run_p_${i}`, p);
        queuePeeps.push(p);
      }

      const closedTxt = ctx.ui.readout('', 'run-closed');

      ctx.ui.bet({
        betId: 'c5_run',
        scored: false,
        options: [
          { id: 'line', labelId: 'c5_run_o_line' },
          { id: 'leave', labelId: 'c5_run_o_leave' },
        ],
        onChoose: async (opt) => {
          const playerJoins = opt === 'line';
          const res = ctx.kernel.bankRun({ playerJoins });
          ctx.recordKernel('bankRun', res);

          // Beat 5.6 timings: nervous villager at 0s (paid 1.6s), bubble at 2.4s, next at 3.2s,
          // then gap starts at 1000ms * 0.8 each down to 120ms; crowd rushes in 800ms after shutter.
          const nervous = queuePeeps[0];
          if (nervous) {
            nervous.setXY(335, 300);
            nervous.react('hop');
          }
          await ctx.wait(1600);
          if (ctx.signal.aborted) return;
          void travelAlong(ctx.stage.fxLayer, ctx.rc, 220, 240, 335, 280, 'coin', 320, ctx.signal);
          ctx.sfx.play('tick', 0.9);

          await ctx.wait(800);
          if (ctx.signal.aborted) return;
          ctx.say.bottom('c5_run_bubble');

          await ctx.wait(800);
          if (ctx.signal.aborted) return;
          const second = queuePeeps[1];
          if (second) {
            second.setXY(371, 300);
            second.react('hop');
            void travelAlong(ctx.stage.fxLayer, ctx.rc, 220, 240, 371, 280, 'coin', 320, ctx.signal);
          }
          ctx.sfx.play('tick', 0.94);

          let gap = 1000;
          await ctx.wait(gap);
          if (ctx.signal.aborted) return;
          const third = queuePeeps[2];
          if (third) {
            third.setXY(407, 300);
            third.react('hop');
          }
          ctx.sfx.play('tick', 0.98);

          bank.textContent = '';
          bank.appendChild(propBank(ctx.rc, true));
          closedTxt.textContent = words.c5_run_closed;
          ctx.sfx.play('thud');

          const rest = Math.min(res.queue.length, queuePeeps.length);
          for (let step = 3; step < rest; step++) {
            gap = Math.max(120, Math.round(gap * 0.8));
            await ctx.wait(Math.min(gap, 220));
            if (ctx.signal.aborted) return;
            const p = queuePeeps[step];
            if (p) {
              p.setXY(335 + Math.min(step, 5) * 36, 300 + (step >= 6 ? 48 : 0));
              p.setState('sad');
            }
            ctx.sfx.play('tick', 1.0 + Math.min(step, 6) * 0.03);
          }
          queuePeeps.slice(2).forEach((p) => p.setState('sad'));

          ctx.say.clearBottom();
          ctx.say.after(playerJoins ? 'c5_run_r_line' : 'c5_run_r_leave');
          ctx.say.afterAppend('c5_run_after');
          ctx.ui.next('c5_run_btn');
        },
      });
    },
  },
  {
    id: 'c5_patch',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_patch_top');

      const bank = svgEl('g', { transform: 'translate(320 265)' }, propBank(ctx.rc, false));
      ctx.stage.add('patch_bank', bank, 'props');

      let useLender = false;
      let useInsurance = false;
      let triedLender = false;
      let triedInsurance = false;
      let nextAdded = false;

      const lenderSw = ctx.ui.toggle({
        name: 'lender',
        label: words.c5_patch_lender,
        floor: 5,
        onChange: (on) => {
          useLender = on;
          if (on) {
            useInsurance = false;
            insSw.setChecked(false, true);
          }
        },
      });
      const insSw = ctx.ui.toggle({
        name: 'insurance',
        label: words.c5_patch_insurance,
        floor: 5,
        onChange: (on) => {
          useInsurance = on;
          if (on) {
            useLender = false;
            lenderSw.setChecked(false, true);
          }
        },
      });

      ctx.ui.btn('c5_patch_replay', () => {
        const res = ctx.kernel.bankRun({ playerJoins: false, lender: useLender, insurance: useInsurance });
        ctx.recordKernel('bankRun', res);
        ctx.sfx.play(res.failed ? 'sad' : 'ding');
        bank.textContent = '';
        bank.appendChild(propBank(ctx.rc, res.failed));
        if (useLender) {
          triedLender = true;
          ctx.say.after('c5_patch_r_lender');
        } else if (useInsurance) {
          triedInsurance = true;
          ctx.say.after('c5_patch_r_insurance');
        }
        if (triedLender && triedInsurance) {
          if (useLender || useInsurance) {
            ctx.say.afterAppend('c5_patch_after');
          } else {
            ctx.say.after('c5_patch_after');
          }
          if (!nextAdded) {
            nextAdded = true;
            ctx.ui.next('c5_patch_btn');
          }
        }
      }, 'replay-rumour');
    },
  },
  {
    id: 'c5_wrap',
    chapter: 5,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c5_wrap_top');
      ctx.say.bottom('c5_wrap_bottom');

      const items = [propCoin(ctx.rc), propSlip(ctx.rc), propWorks(ctx.rc, 'loan', true), propCoin(ctx.rc)];
      items.forEach((el, i) => {
        const x = 160 + i * 160;
        const g = svgEl('g', { transform: `translate(${x} 210) scale(0.85)` }, el);
        ctx.stage.add(`p5_item_${i}`, g, 'props');
        const p1 = createPeep(ctx.rc, { x: x - 42, y: 360, scale: 1.1, boil: false });
        const p2 = createPeep(ctx.rc, { x: x + 42, y: 360, scale: 1.1, boil: false });
        ctx.stage.add(`p5_link_${i}`, drawLink(ctx.rc, x - 42, 330, x + 42, 330, { colour: FLOOR_COLOURS[5] }), 'links');
        ctx.stage.addPeep(`p5_a_${i}`, p1);
        ctx.stage.addPeep(`p5_b_${i}`, p2);
      });

      await ctx.ui.placeFloor(5, 'c5_wrap_btn');
    },
  },
];
