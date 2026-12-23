/** Chapter 6: Rules and power — raid, bandit take dial, sheriff badge, tied hands, pond commons. */
import { FLOOR_COLOURS, INK, PAPER } from '../config';
import { words } from '../content/words.en';
import { travelAlong } from '../draw/lines';
import { createPeep, miniPeep, type PeepHandle } from '../draw/peep';
import { propBoat, propFish, propGranary, propPond } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';

export const c6Slides: Slide[] = [
  {
    id: 'c6_raid',
    chapter: 6,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c6_raid_top');
      ctx.say.bottom('c6_raid_bottom');

      const granary = svgEl('g', { transform: 'translate(280 315)' }, propGranary(ctx.rc, true));
      const bandit = createPeep(ctx.rc, { x: 540, y: 315, prop: 'bandit' });
      const farmers: PeepHandle[] = [];
      for (let i = 0; i < 4; i++) {
        const p = createPeep(ctx.rc, { x: 110 + i * 48, y: 315, scale: 0.72 });
        ctx.stage.addPeep(`raid_v_${i}`, p);
        farmers.push(p);
      }
      ctx.stage.add('raid_granary', granary, 'props');
      ctx.stage.addPeep('bandit', bandit, 'bandit');

      let raided = false;
      const runRaid = async () => {
        if (raided) return;
        raided = true;
        disableInteractive(granary);
        const loot = ctx.kernel.rovingRaid();
        ctx.recordKernel('rovingRaid', loot);
        for (let i = 0; i < 6; i++) {
          await travelAlong(ctx.stage.fxLayer, ctx.rc, 280, 275, 535, 275, 'sack', 130, ctx.signal);
          ctx.sfx.play('pop');
        }
        granary.textContent = '';
        granary.appendChild(propGranary(ctx.rc, false));
        farmers.forEach((p) => p.setState('sad'));
        await ctx.tween(450, (t) => bandit.setXY(540 + t * 210, 315));
        ctx.say.clearBottom();
        ctx.say.after('c6_raid_after');
        ctx.ui.next('c6_raid_btn');
      };

      makeInteractive(granary, {
        ariaLabel: words.c6_raid_bottom,
        testId: 'raid-granary',
        onActivate: () => void runRaid(),
        signal: ctx.signal,
      });
    },
  },
  {
    id: 'c6_take',
    chapter: 6,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c6_take_q');

      const bandit = createPeep(ctx.rc, { x: 200, y: 325, prop: 'bandit' });
      const granary = svgEl('g', { transform: 'translate(335 325)' }, propGranary(ctx.rc, true));
      ctx.stage.addPeep('bandit', bandit, 'bandit');
      ctx.stage.add('take_granary', granary, 'props');

      const haulOut = ctx.ui.readout('', 'take-haul');
      const vilOut = ctx.ui.readout('', 'take-village');
      const hintEl = document.createElement('div');
      hintEl.className = 'small-print';

      const drawBars = (haul: number, worth: number) => {
        const g = svgEl('g', { transform: 'translate(480 350)' });
        const hH = Math.min(240, Math.round((haul / 720) * 240));
        const wH = Math.min(240, Math.round((worth / 720) * 240));
        g.appendChild(
          sketch((seed, mult) => [
            ctx.rc.rectangle(0, -hH, 64, Math.max(4, hH), { seed, stroke: INK, strokeWidth: 2 * mult, fill: FLOOR_COLOURS[6], fillStyle: 'hachure', hachureGap: 4 }),
            ctx.rc.rectangle(100, -wH, 64, Math.max(4, wH), { seed: seed + 1, stroke: INK, strokeWidth: 2 * mult, fill: FLOOR_COLOURS[1], fillStyle: 'hachure', hachureGap: 4 }),
          ]),
        );
        ctx.stage.add('take_bars', g, 'props');
      };

      let chosenOpt = '';
      let reactionShown = false;
      const bet = ctx.ui.bet({
        betId: 'c6_take',
        scored: true,
        options: [
          { id: 'all', labelId: 'c6_take_o_all' },
          { id: 'third', labelId: 'c6_take_o_third' },
          { id: 'tenth', labelId: 'c6_take_o_tenth' },
        ],
        onChoose: (opt) => {
          chosenOpt = opt;
          const startIdx = opt === 'all' ? 10 : opt === 'third' ? 3 : 1;
          showDial(startIdx);
        },
      });

      const showDial = (initIdx: number) => {
        let take = initIdx / 10;
        let runs = 0;
        let unlockedNext = false;

        const dial = ctx.ui.dial({
          name: 'take',
          labelText: formatWord('c6_take_dial', { n: initIdx * 10 }),
          floor: 6,
          initialIndex: initIdx,
          stops: Array.from({ length: 11 }, (_, i) => ({ value: i / 10, label: `${i * 10}%` })),
          onChange: (stop) => {
            take = stop.value;
            dial.setLabel(formatWord('c6_take_dial', { n: Math.round(take * 100) }));
          },
        });

        ctx.ui.btn('c6_take_run', async () => {
          const res = ctx.kernel.banditRun(take);
          ctx.recordKernel('banditRun', { take, haul: Math.round(res.haul), worth: Math.round(res.villageWealth) });
          for (let step = 4; step < res.haulByYear.length; step += 4) {
            drawBars(res.haulByYear[step]!, res.wealthByYear[step]!);
            ctx.sfx.play('tick', 0.9 + step * 0.02);
            await ctx.wait(140);
          }
          const hRound = Math.round(res.haul);
          const vRound = Math.round(res.villageWealth);
          drawBars(hRound, vRound);
          haulOut.textContent = formatWord('c6_take_haul', { n: hRound });
          vilOut.textContent = formatWord('c6_take_village', { n: vRound });
          if (!reactionShown && chosenOpt) {
            reactionShown = true;
            bet.setReaction(formatWord(`c6_take_r_${chosenOpt}` as keyof typeof words));
          }
          bet.reveal();
          runs++;
          if (runs === 1) {
            hintEl.textContent = words.c6_take_hint;
            ctx.ui.add(hintEl);
          }
          if ((runs >= 3 || Math.abs(take - 0.3) < 0.01 || Math.abs(take - 0.4) < 0.01) && !unlockedNext) {
            unlockedNext = true;
            ctx.say.after('c6_take_after');
            ctx.ui.next('c6_take_btn');
          }
        }, 'run-take');
      };
    },
  },
  {
    id: 'c6_sheriff',
    chapter: 6,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c6_sheriff_top');
      ctx.say.bottom('c6_sheriff_bottom');

      const hero = createPeep(ctx.rc, { x: 160, y: 295, prop: 'bandit' });
      ctx.stage.addPeep('sheriff', hero, 'sheriff');
      await ctx.wait(350);
      if (ctx.signal.aborted) return;
      hero.setProp('sheriff');
      hero.react('hop');

      const crowd = svgEl('g');
      for (let i = 0; i < 200; i++) {
        crowd.appendChild(miniPeep(ctx.rc, 280 + ((i * 37) % 430), 130 + ((i * 59) % 240), PAPER, true));
      }
      ctx.stage.add('sheriff_crowd', crowd, 'peeps');

      const resEl = ctx.ui.readout('', 'sheriff-result');
      const runBtn = ctx.ui.btn('c6_sheriff_run', async () => {
        runBtn.el.disabled = true;
        const series = ctx.kernel.cheatHaulBySeason(10000, true);
        const honestFinal = ctx.kernel.honestHaul();
        for (let s = 0; s < series.length; s++) {
          const cNow = Math.round(series[s]!);
          const hNow = (s + 1) * ctx.kernel.TRADE.honest;
          void travelAlong(ctx.stage.fxLayer, ctx.rc, 190, 255, 450, 235, 'fine', s < 2 ? 420 : 300, ctx.signal);
          ctx.sfx.play('stamp', 0.92 + s * 0.02);
          resEl.textContent = formatWord('c6_sheriff_result', { a: cNow, b: hNow });
          await ctx.wait(s < 2 ? 600 : 350);
          if (ctx.signal.aborted) return;
        }
        const cheat = Math.round(ctx.kernel.cheatHaul(10000, true));
        ctx.recordKernel('cheatHaul_sheriff', { cheat, honest: honestFinal });
        resEl.textContent = formatWord('c6_sheriff_result', { a: cheat, b: honestFinal });
        ctx.say.clearBottom();
        ctx.say.after('c6_sheriff_after');
        ctx.ui.next('c6_sheriff_btn');
      }, 'sheriff-run');
    },
  },
  {
    id: 'c6_hands',
    chapter: 6,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c6_hands_top');

      const sheriff = createPeep(ctx.rc, { x: 250, y: 310, prop: 'sheriff' });
      ctx.stage.addPeep('sheriff_h', sheriff, 'sheriff');

      const council = svgEl('g', { transform: 'translate(540 310)' });
      for (let i = 0; i < 3; i++) {
        council.appendChild(createPeep(ctx.rc, { x: (i - 1) * 44, y: 0, scale: 0.72 }).g);
      }
      council.style.opacity = '0.2';
      ctx.stage.add('hands_council', council, 'peeps');

      const readout = ctx.ui.readout('', 'hands-haul');
      let unlocked = false;

      const update = (tied: boolean, notify: boolean) => {
        const res = ctx.kernel.banditRun(0.3, tied);
        const h = Math.round(res.haul);
        ctx.recordKernel('banditRun_hands', { tied, haul: h });
        readout.textContent = formatWord('c6_hands_haul', { n: h });
        council.style.opacity = tied ? '1' : '0.2';
        if (notify && tied && !unlocked) {
          unlocked = true;
          ctx.say.after('c6_hands_after');
          ctx.ui.next('c6_hands_btn');
        }
      };

      ctx.ui.toggle({
        name: 'hands',
        label: `${words.c6_hands_word} / ${words.c6_hands_tied}`,
        floor: 6,
        onChange: (on) => update(on, true),
      });
      update(false, false);
    },
  },
  {
    id: 'c6_pond',
    chapter: 6,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c6_pond_top');
      ctx.say.bottom('c6_pond_bottom');

      const pondG = svgEl('g', { transform: 'translate(400 255)' }, propPond(ctx.rc, true));
      ctx.stage.add('pond', pondG, 'props');

      const boatPos = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        return { x: 400 + Math.cos(a) * 225, y: 255 + Math.sin(a) * 125 };
      });
      for (let i = 0; i < 10; i++) {
        const p = boatPos[i]!;
        const b = svgEl('g', { transform: `translate(${p.x} ${p.y})` }, propBoat(ctx.rc, i === 0 ? FLOOR_COLOURS[6] : FLOOR_COLOURS[4]));
        ctx.stage.add(`pond_boat_${i}`, b, 'peeps');
      }

      const seasonEl = ctx.ui.readout('', 'pond-season');
      const tallyEl = ctx.ui.readout('', 'pond-tally');
      const extraNote = document.createElement('div');
      extraNote.className = 'small-print';

      let rulesOn = false;
      let choices: number[] = [];
      let inPhase2 = false;

      const drawFishCount = (fish: number) => {
        const fG = svgEl('g');
        const show = Math.min(18, Math.ceil(fish / 6));
        for (let i = 0; i < show; i++) {
          const fg = svgEl('g', { transform: `translate(${310 + ((i * 53) % 180)} ${210 + ((i * 31) % 90)})` }, propFish(ctx.rc));
          fG.appendChild(fg);
        }
        ctx.stage.add('pond_fish', fG, 'fx');
      };
      drawFishCount(ctx.kernel.POND.capacity);

      const finishRun = () => {
        const run = ctx.kernel.pondRun(choices, rulesOn);
        const tally = ctx.kernel.pondTally(run);
        ctx.recordKernel('pondRun', { rulesOn, collapsedAt: run.collapsedAt, finalStock: Math.round(run.finalStock), tally });
        tallyEl.textContent = formatWord('c6_pond_tally', { a: tally.you, b: tally.others });

        if (!rulesOn) {
          pondG.textContent = '';
          pondG.appendChild(propPond(ctx.rc, false));
          drawFishCount(0);
          ctx.say.clearBottom();
          ctx.say.after('c6_pond_dead');
          ctx.say.afterAppend('c6_pond_after');
          enableRulesPhase();
        } else {
          const aliveFish = Math.round(run.finalStock);
          ctx.say.clearBottom();
          extraNote.textContent = '';
          ctx.say.after('c6_pond_alive', { fish: aliveFish });
          ctx.say.afterAppend('c6_pond_after2');
          ctx.say.afterAppend('c6_pond_after3');
          ctx.ui.next('c6_pond_btn');
        }
      };

      const pickCatch = (amt: number) => {
        choices.push(amt);
        const run = ctx.kernel.pondRun(choices, rulesOn);
        const sIdx = Math.min(choices.length - 1, run.seasons.length - 1);
        const sObj = run.seasons[sIdx];
        if (!sObj) return;
        const fishCount = Math.round(sObj.stock);
        drawFishCount(fishCount);
        seasonEl.textContent = formatWord('c6_pond_season', { n: choices.length, fish: fishCount });
        ctx.sfx.play('pop');

        if (!rulesOn && sIdx === ctx.kernel.POND.greedySeason) {
          ctx.say.bottom('c6_pond_copy');
        }
        if (rulesOn && sObj.penalty.length > 0) {
          const pen = sObj.penalty[0]!;
          const pWord = pen === 'warning' ? 'c6_pond_warning' : pen === 'fine' ? 'c6_pond_fine' : 'c6_pond_ban';
          extraNote.textContent = words[pWord];
        }

        const shouldEnd =
          (!rulesOn && (run.collapsedAt !== null && choices.length > run.collapsedAt)) ||
          (rulesOn && choices.length >= 6);
        if (shouldEnd) {
          pickRow.remove();
          finishRun();
        }
      };

      let pickRow = ctx.ui.addRow();
      const buildCatchButtons = () => {
        pickRow = ctx.ui.addRow();
        const b1 = ctx.ui.btn('c6_pond_o_1', () => pickCatch(1), 'pond-1');
        const b2 = ctx.ui.btn('c6_pond_o_2', () => pickCatch(2), 'pond-2');
        const b3 = ctx.ui.btn('c6_pond_o_3', () => pickCatch(3), 'pond-3');
        pickRow.append(b1.el, b2.el, b3.el);
      };
      buildCatchButtons();

      const enableRulesPhase = () => {
        if (inPhase2) return;
        inPhase2 = true;
        const sw = ctx.ui.toggle({
          name: 'pond-rules',
          label: words.c6_pond_rules,
          floor: 6,
          onChange: (on) => {
            rulesOn = on;
          },
        });
        const replay = ctx.ui.btn('c6_pond_replay', () => {
          rulesOn = sw.input.checked;
          if (!rulesOn) sw.setChecked(true, false);
          rulesOn = true;
          choices = [];
          ctx.say.clearAfter();
          pondG.textContent = '';
          pondG.appendChild(propPond(ctx.rc, true));
          drawFishCount(ctx.kernel.POND.capacity);
          tallyEl.textContent = '';
          ctx.ui.add(extraNote);
          replay.el.remove();
          sw.el.remove();
          buildCatchButtons();
        }, 'pond-replay');
      };
    },
  },
  {
    id: 'c6_wrap',
    chapter: 6,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c6_wrap_top');
      ctx.say.bottom('c6_wrap_bottom');

      const sheriff = createPeep(ctx.rc, { x: 140, y: 260, prop: 'sheriff' });
      ctx.stage.addPeep('wrap_sheriff', sheriff, 'sheriff');
      for (let i = 0; i < 30; i++) {
        ctx.stage.addPeep(`w6_${i}`, createPeep(ctx.rc, { x: 260 + (i % 6) * 76, y: 155 + Math.floor(i / 6) * 62, scale: 0.55, boil: false }));
      }
      const cone = svgEl('polygon', { points: '170,220 350,150 350,270', fill: FLOOR_COLOURS[6], opacity: 0.18 });
      ctx.stage.add('gaze_cone', cone, 'fx');

      await ctx.ui.placeFloor(6, 'c6_wrap_btn');
    },
  },
];
