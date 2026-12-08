/** Chapter 7: Belief — midnight banknote, rock vs Tuesday sort, threshold cascade, stuck twin, belief dial, wants. */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { words } from '../content/words.en';
import { createPeep, type PeepHandle } from '../draw/peep';
import { propBank, propBanknote, propClock, propField, propPin, propSack, propToast } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';
import { createCardSort } from '../ui/cardSort';

export const c7Slides: Slide[] = [
  {
    id: 'c7_clock',
    chapter: 7,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c7_clock_top');
      ctx.say.bottom('c7_clock_bottom');

      const clock = propClock(ctx.rc);
      const clockWrap = svgEl('g', { transform: 'translate(260 250)' }, clock.g);
      clock.hand.setAttribute('transform', 'rotate(-25)');
      const noteG = svgEl('g', { transform: 'translate(540 250)' }, propBanknote(ctx.rc, true));
      ctx.stage.add('clock', clockWrap, 'props');
      ctx.stage.add('banknote', noteG, 'props');

      let crossed = false;
      const crossMidnight = () => {
        if (crossed) return;
        crossed = true;
        disableInteractive(clockWrap);
        clock.hand.setAttribute('transform', 'rotate(20)');
        noteG.textContent = '';
        noteG.appendChild(propBanknote(ctx.rc, false));
        ctx.sfx.play('sad');
        ctx.say.clearBottom();
        ctx.say.after('c7_clock_after');
        ctx.ui.next('c7_clock_btn');
      };

      let draggingClock = false;
      clockWrap.addEventListener('pointerdown', () => {
        if (!crossed) draggingClock = true;
      });
      window.addEventListener('pointermove', (e) => {
        if (!draggingClock || crossed) return;
        const pt = ctx.stage.toStageCoords(e.clientX, e.clientY);
        const deg = (Math.atan2(pt.x - 260, -(pt.y - 250)) * 180) / Math.PI;
        clock.hand.setAttribute('transform', `rotate(${deg.toFixed(0)})`);
        if (deg >= 5 && deg < 120) {
          draggingClock = false;
          crossMidnight();
        }
      }, { signal: ctx.signal });
      window.addEventListener('pointerup', () => { draggingClock = false; }, { signal: ctx.signal });

      makeInteractive(clockWrap, {
        ariaLabel: words.c7_clock_bottom,
        testId: 'clock-cross',
        onActivate: crossMidnight,
        signal: ctx.signal,
      });
    },
  },
  {
    id: 'c7_sort',
    chapter: 7,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c7_sort_top');
      ctx.say.bottom('c7_sort_bottom');

      const st = createPeep(ctx.rc, { x: 400, y: 270, prop: 'storyteller', onTap: () => st.react('hop') });
      ctx.stage.addPeep('storyteller', st, 'storyteller');

      const sorter = createCardSort({
        bins: [
          { id: 'rock', label: words.c7_sort_bin_rock, floor: 1 },
          { id: 'tuesday', label: words.c7_sort_bin_tuesday, floor: 7 },
        ],
        cards: [
          { id: 'mountain', label: words.c7_sort_card_mountain, bin: 'rock' },
          { id: 'money', label: words.c7_sort_card_money, bin: 'tuesday' },
          { id: 'border', label: words.c7_sort_card_border, bin: 'tuesday' },
          { id: 'gravity', label: words.c7_sort_card_gravity, bin: 'rock' },
          { id: 'company', label: words.c7_sort_card_company, bin: 'tuesday' },
          { id: 'nitrogen', label: words.c7_sort_card_nitrogen, bin: 'rock' },
          { id: 'tuesday', label: words.c7_sort_card_tuesday, bin: 'tuesday' },
          { id: 'offside', label: words.c7_sort_card_offside, bin: 'tuesday' },
        ],
        onWrong: () => {
          ctx.say.bottom('c7_sort_wrong');
        },
        onRight: (card) => {
          if (card.id === 'border') ctx.say.bottom('c7_sort_border');
        },
        onDone: () => {
          st.react('hop');
          ctx.say.clearBottom();
          ctx.say.after('c7_sort_after');
          ctx.ui.next('c7_sort_btn');
        },
      });
      ctx.ui.add(sorter);
    },
  },
  {
    id: 'c7_ladder',
    chapter: 7,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c7_ladder_top');
      ctx.say.bottom('c7_ladder_q');

      const sheriff = createPeep(ctx.rc, { x: 115, y: 270, prop: 'sheriff' });
      ctx.stage.addPeep('sheriff_l', sheriff, 'sheriff');

      const countEl = ctx.ui.readout('', 'ladder-count');
      const peeps: PeepHandle[] = [];
      let betChosen = false;
      let tappedOnce = false;

      const triggerTap = async (tapped: number) => {
        if (!betChosen || tappedOnce) return;
        tappedOnce = true;
        pickBtn.remove();
        const numbers = ctx.kernel.privateNumbers(30, tapped, 'ladder');
        const casc = ctx.kernel.cascade(numbers, tapped);
        ctx.recordKernel('cascade_ladder', { total: casc.total, waves: casc.waves.length });

        peeps[tapped]?.setState('crossed');
        let stopped = 1;
        countEl.textContent = formatWord('c7_ladder_count', { n: stopped });
        ctx.sfx.play('tick', 0.8);

        for (let w = 0; w < casc.waves.length; w++) {
          const delay = Math.max(45, 360 - w * 14);
          await ctx.wait(delay);
          if (ctx.signal.aborted) return;
          for (const v of casc.waves[w]!) {
            peeps[v]?.setState('crossed');
            stopped++;
          }
          countEl.textContent = formatWord('c7_ladder_count', { n: stopped });
          ctx.sfx.play('tick', 0.85 + w * 0.03);
        }

        sheriff.setState('sad');
        sheriff.setProp(null);
        // Reveal numbers
        numbers.forEach((n, idx) => {
          const pos = peeps[idx]?.getXY();
          if (pos) {
            const t = svgEl('text', { x: pos.x, y: pos.y - 44, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: INK });
            t.textContent = String(n);
            ctx.stage.add(`num_${idx}`, t, 'fx');
          }
        });

        bet.reveal();
        hintEl?.remove();
        ctx.say.clearBottom();
        ctx.say.after('c7_ladder_result');
        ctx.say.afterAppend('c7_ladder_reveal');
        ctx.ui.next('c7_ladder_btn');
      };

      for (let i = 0; i < 30; i++) {
        const px = 225 + (i % 6) * 86;
        const py = 120 + Math.floor(i / 6) * 76;
        const p = createPeep(ctx.rc, {
          x: px,
          y: py,
          scale: 0.85,
          boil: false,
          onTap: () => { void triggerTap(i); },
        });
        ctx.stage.addPeep(`lad_${i}`, p);
        peeps.push(p);
      }

      let pickBtn: HTMLButtonElement;
      let hintEl: HTMLDivElement | null = null;
      const bet = ctx.ui.bet({
        betId: 'c7_ladder',
        scored: true,
        options: [
          { id: 'nothing', labelId: 'c7_ladder_o_nothing' },
          { id: 'few', labelId: 'c7_ladder_o_few' },
          { id: 'all', labelId: 'c7_ladder_o_all' },
        ],
        onChoose: (opt) => {
          betChosen = true;
          bet.setReaction(formatWord(`c7_ladder_r_${opt}` as keyof typeof words));
          hintEl = document.createElement('div');
          hintEl.className = 'small-print';
          hintEl.textContent = words.c7_ladder_do;
          ctx.ui.add(hintEl);
          pickBtn = ctx.ui.pickForMe(() => { void triggerTap(4); });
          pickBtn.textContent = words.c7_ladder_pick;
        },
      });
    },
  },
  {
    id: 'c7_stuck',
    chapter: 7,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c7_stuck_top');
      ctx.say.bottom('c7_stuck_q');

      const sheriff = createPeep(ctx.rc, { x: 115, y: 270, prop: 'sheriff' });
      ctx.stage.addPeep('sheriff_s', sheriff, 'sheriff');

      const peeps: PeepHandle[] = [];
      let betChosen = false;
      let tappedOnce = false;

      const triggerTap = async (tapped: number) => {
        if (!betChosen || tappedOnce) return;
        tappedOnce = true;
        pickBtn.remove();
        const numbers = ctx.kernel.privateNumbers(30, tapped, 'stuck');
        const casc = ctx.kernel.cascade(numbers, tapped);
        ctx.recordKernel('cascade_stuck', { total: casc.total });

        peeps[tapped]?.setState('crossed');
        ctx.sfx.play('tap');
        await ctx.wait(800);
        if (ctx.signal.aborted) return;
        peeps[tapped]?.react('shake');
        await ctx.wait(1000);
        if (ctx.signal.aborted) return;

        bet.reveal();
        hintEl?.remove();
        ctx.say.clearBottom();
        ctx.say.after('c7_stuck_result');
        ctx.say.afterAppend('c7_stuck_after');
        ctx.say.afterAppend('c7_stuck_after2');
        ctx.ui.next('c7_stuck_btn');
      };

      for (let i = 0; i < 30; i++) {
        const px = 225 + (i % 6) * 86;
        const py = 120 + Math.floor(i / 6) * 76;
        const p = createPeep(ctx.rc, {
          x: px,
          y: py,
          scale: 0.62,
          boil: false,
          onTap: () => { void triggerTap(i); },
        });
        ctx.stage.addPeep(`st_${i}`, p);
        peeps.push(p);
      }

      let pickBtn: HTMLButtonElement;
      let hintEl: HTMLDivElement | null = null;
      const bet = ctx.ui.bet({
        betId: 'c7_stuck',
        scored: true,
        options: [
          { id: 'nothing', labelId: 'c7_stuck_o_nothing' },
          { id: 'few', labelId: 'c7_stuck_o_few' },
          { id: 'all', labelId: 'c7_stuck_o_all' },
        ],
        onChoose: (opt) => {
          betChosen = true;
          bet.setReaction(formatWord(`c7_stuck_r_${opt}` as keyof typeof words));
          hintEl = document.createElement('div');
          hintEl.className = 'small-print';
          hintEl.textContent = words.c7_stuck_do;
          ctx.ui.add(hintEl);
          pickBtn = ctx.ui.pickForMe(() => { void triggerTap(4); });
        },
      });
    },
  },
  {
    id: 'c7_dial',
    chapter: 7,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c7_dial_top');

      // Real things (floors 1-3)
      const f = svgEl('g', { transform: 'translate(75 215) scale(0.7)' }, propField(ctx.rc, 180, 80));
      const s = svgEl('g', { transform: 'translate(160 365)' }, propSack(ctx.rc));
      const v = createPeep(ctx.rc, { x: 255, y: 350, state: 'lit' });
      const p4 = svgEl('g', { transform: 'translate(360 320)' }, propPin(ctx.rc, 18));
      ctx.stage.add('d_field', f, 'props');
      ctx.stage.add('d_sack', s, 'props');
      ctx.stage.addPeep('d_peep', v);
      ctx.stage.add('d_pin', p4, 'props');

      // Belief-made things (floors 5-6)
      const bank = svgEl('g', { transform: 'translate(555 245) scale(0.8)' }, propBank(ctx.rc, false));
      const note = svgEl('g', { transform: 'translate(555 370) scale(0.75)' }, propBanknote(ctx.rc, true));
      const fence = sketch((seed, mult) => ctx.rc.line(680, 140, 680, 410, { seed, stroke: FLOOR_COLOURS[6], strokeWidth: 3 * mult, strokeLineDash: [6, 4] }));
      ctx.stage.add('d_bank', bank, 'props');
      ctx.stage.add('d_note', note, 'props');
      ctx.stage.add('d_fence', fence, 'props');

      const noteEl = document.createElement('div');
      noteEl.className = 'small-print';

      let reachedZero = false;
      const update = (pct: number, notify: boolean) => {
        dial.setLabel(formatWord('c7_dial_label', { n: pct }));
        const op = Math.max(0.08, pct / 100);
        bank.setAttribute('opacity', String(op));
        note.setAttribute('opacity', String(op));
        fence.setAttribute('opacity', String(op));
        p4.setAttribute('opacity', pct < 50 ? '0.45' : '1');
        if (pct <= 25) noteEl.textContent = words.c7_dial_low;
        else noteEl.textContent = '';

        if (notify && pct === 0 && !reachedZero) {
          reachedZero = true;
          ctx.say.after('c7_dial_after');
          ctx.ui.next('c7_dial_btn');
        }
      };

      const dial = ctx.ui.dial({
        name: 'belief',
        labelText: formatWord('c7_dial_label', { n: 100 }),
        floor: 7,
        stops: [100, 75, 50, 25, 0].map((v2) => ({ value: v2, label: `${v2}%` })),
        onChange: (stop) => update(stop.value, true),
      });
      ctx.ui.add(noteEl);
      update(100, false);
    },
  },
  {
    id: 'c7_wants',
    chapter: 7,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c7_wants_top');
      ctx.say.bottom('c7_wants_q');

      const you = createPeep(ctx.rc, { x: 260, y: 310, state: 'lit' });
      const nb = createPeep(ctx.rc, { x: 520, y: 310 });
      const bubble = svgEl('g', { transform: 'translate(260 155) scale(0.7)' }, propToast(ctx.rc, 5));
      ctx.stage.addPeep('w_you', you);
      ctx.stage.addPeep('w_nb', nb);
      ctx.stage.add('w_bubble', bubble, 'fx');

      ctx.ui.bet({
        betId: 'c7_wants',
        scored: false,
        options: [
          { id: 'ahead', labelId: 'c7_wants_o_ahead' },
          { id: 'richer', labelId: 'c7_wants_o_richer' },
        ],
        onChoose: async () => {
          ctx.say.after('c7_wants_r');
          ctx.say.afterAppend('c7_wants_after');
          await ctx.ui.placeFloor(7, 'c7_wants_btn');
          void PAPER;
          void SOFT_INK;
        },
      });
    },
  },
];
