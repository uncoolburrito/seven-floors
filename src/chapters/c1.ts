/** Chapter 1: Stuff — the field, nitrogen limit, gas valve, hand crank, stamps. */
import { FLOOR_COLOURS, INK, PAPER } from '../config';
import { words } from '../content/words.en';
import { createPeep } from '../draw/peep';
import { propCrank, propField, propSack, propSpoon, propToaster, propValve, propWorks } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Ctx, Slide } from '../engine/slideshow';
import { getFlags } from '../engine/tween';
import { formatWord, renderWords } from '../engine/words';

function drawLimitBar(ctx: Ctx, x: number, y: number, current: number, limit: number, maxScale = 40): void {
  const g = svgEl('g', { transform: `translate(${x} ${y})` });
  const totalH = 180;
  const barH = (limit / maxScale) * totalH;
  const fillH = (Math.min(current, limit) / maxScale) * totalH;

  g.appendChild(
    sketch((seed, mult) => [
      ctx.rc.rectangle(-16, totalH - barH, 32, barH, {
        seed,
        strokeWidth: 2 * mult,
        stroke: INK,
        fill: PAPER,
        fillStyle: 'solid',
      }),
      ...(fillH > 0
        ? [
            ctx.rc.rectangle(-14, totalH - fillH + 2, 28, Math.max(4, fillH - 4), {
              seed: seed + 1,
              strokeWidth: 0,
              stroke: 'none',
              fill: FLOOR_COLOURS[1],
              fillStyle: 'hachure',
              hachureGap: 4,
            }),
          ]
        : []),
    ]),
  );
  ctx.stage.add('limit_bar', g, 'props');
}

function ensureFieldScene(ctx: Ctx, limit: number, sacks: number, withWorks = false): void {
  if (!ctx.stage.getPeep('farmer')) {
    const farmer = createPeep(ctx.rc, {
      x: 130,
      y: 350,
      prop: 'farmer',
    });
    ctx.stage.addPeep('farmer', farmer, 'farmer');
  }
  if (!ctx.stage.get('field')) {
    const field = svgEl('g', { transform: 'translate(220 265)' });
    field.appendChild(propField(ctx.rc, 250, 105));
    ctx.stage.add('field', field, 'props');
  }
  if (withWorks && !ctx.stage.get('works')) {
    const works = svgEl('g', { transform: 'translate(585 350)' });
    works.appendChild(propWorks(ctx.rc, 'gas'));
    ctx.stage.add('works', works, 'props');
  }
  drawLimitBar(ctx, 515, 190, sacks, limit, 40);
}

export const c1Slides: Slide[] = [
  {
    id: 'c1_field',
    chapter: 1,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c1_field_top');
      ctx.say.bottom('c1_field_bottom');

      const baseLim = ctx.kernel.fieldLimit(false);
      ctx.recordKernel('fieldLimit', baseLim);
      let taps = 0;

      ensureFieldScene(ctx, baseLim, 0, false);
      const countEl = ctx.ui.readout(
        formatWord('c1_field_count', { sacks: 0, limit: baseLim }),
        'field-count',
      );

      const stacksG = svgEl('g');
      ctx.stage.add('sacks', stacksG, 'props');

      const doHarvest = () => {
        taps++;
        const s = ctx.kernel.harvest(taps, baseLim);
        ctx.recordKernel('harvest', s);
        drawLimitBar(ctx, 515, 190, s, baseLim, 40);
        countEl.textContent = formatWord('c1_field_count', { sacks: s, limit: baseLim });

        if (taps <= baseLim) {
          ctx.sfx.play('plink', 0.9 + s * 0.03);
          const sack = propSack(ctx.rc, FLOOR_COLOURS[1], 0.65);
          const sx = 240 + ((s - 1) % 5) * 32;
          const sy = 425 - Math.floor((s - 1) / 5) * 24;
          sack.setAttribute('transform', `translate(${sx} ${sy}) scale(0.65)`);
          stacksG.appendChild(sack);
          ctx.stage.getPeep('farmer')?.react('hop');
          if (s === baseLim) {
            disableInteractive(fieldEl);
            ctx.say.bottom('c1_field_limit');
            ctx.next();
          }
        } else {
          ctx.sfx.play('thud');
        }
      };

      const fieldEl = ctx.stage.get('field') as SVGElement;
      makeInteractive(fieldEl, {
        ariaLabel: formatWord('c1_field_bottom'),
        testId: 'wheat-field',
        onActivate: doHarvest,
        signal: ctx.signal,
      });
    },
    exit(ctx) {
      disableInteractive(ctx.stage.get('field') as SVGElement | undefined);
    },
  },
  {
    id: 'c1_work',
    chapter: 1,
    async enter(ctx) {
      const baseLim = ctx.kernel.fieldLimit(false);
      ensureFieldScene(ctx, baseLim, baseLim, false);
      ctx.say.top('c1_field_limit');
      ctx.say.bottom('c1_work_q');

      let wasted = 0;
      const wastedEl = ctx.ui.readout('', 'wasted-taps');
      wastedEl.style.display = 'none';

      let answered = false;
      const handleFieldTap = () => {
        if (!answered) return;
        wasted++;
        ctx.sfx.play('thud');
        ctx.stage.getPeep('farmer')?.react('shake');
        wastedEl.textContent = formatWord('c1_work_wasted', { n: wasted });
      };
      const fieldEl = ctx.stage.get('field') as SVGElement;
      disableInteractive(fieldEl);

      const bet = ctx.ui.bet({
        betId: 'c1_work',
        scored: true,
        options: [
          { id: 'twice', labelId: 'c1_work_o_twice' },
          { id: 'bit', labelId: 'c1_work_o_bit' },
          { id: 'none', labelId: 'c1_work_o_none' },
        ],
        onChoose: async (opt) => {
          answered = true;
          bet.setReaction(formatWord(`c1_work_r_${opt}` as keyof typeof words));
          bet.reveal();
          ctx.say.after('c1_work_after');
          wastedEl.style.display = '';
          wastedEl.textContent = formatWord('c1_work_wasted', { n: wasted });
          makeInteractive(fieldEl, {
            ariaLabel: formatWord('c1_field_bottom'),
            testId: 'wheat-field',
            onActivate: handleFieldTap,
            signal: ctx.signal,
          });
          ctx.ui.next('c1_work_btn');
        },
      });
    },
    exit(ctx) {
      disableInteractive(ctx.stage.get('field') as SVGElement | undefined);
    },
  },
  {
    id: 'c1_recipe',
    chapter: 1,
    async enter(ctx) {
      const baseLim = ctx.kernel.fieldLimit(false);
      const richLim = ctx.kernel.fieldLimit(true, 1);
      ctx.recordKernel('fieldLimit', richLim);
      ensureFieldScene(ctx, baseLim, baseLim, false);
      ctx.say.top('c1_recipe_top');
      ctx.say.bottom('c1_recipe_bottom');

      const countEl = ctx.ui.readout(
        formatWord('c1_field_count', { sacks: baseLim, limit: baseLim }),
        'recipe-count',
      );

      let currentSacks = baseLim;
      const useBtn = ctx.ui.btn('c1_recipe_do', () => {
        useBtn.el.remove();
        ctx.sfx.play('pop');
        ensureFieldScene(ctx, richLim, currentSacks, true);
        drawLimitBar(ctx, 515, 190, currentSacks, richLim, 40);
        countEl.textContent = formatWord('c1_field_count', { sacks: currentSacks, limit: richLim });

        const holdBtn = ctx.ui.hold({
          name: 'harvest',
          label: words.c1_recipe_hold,
          durationMs: 1200,
          onProgress: (p) => {
            currentSacks = ctx.kernel.harvest(baseLim + Math.round((richLim - baseLim) * p), richLim);
            drawLimitBar(ctx, 515, 190, currentSacks, richLim, 40);
            countEl.textContent = formatWord('c1_field_count', { sacks: currentSacks, limit: richLim });
          },
          onDone: () => {
            holdBtn.el.disabled = true;
            ctx.stage.getPeep('farmer')?.react('hop');
            ctx.say.clearBottom();
            ctx.say.after('c1_recipe_after');
            ctx.ui.next('c1_recipe_btn');
          },
        });
      }, 'use-recipe');
    },
  },
  {
    id: 'c1_valve',
    chapter: 1,
    async enter(ctx) {
      const richLim = ctx.kernel.fieldLimit(true, 1);
      ensureFieldScene(ctx, richLim, richLim, true);
      ctx.say.top('c1_valve_top');
      ctx.say.bottom('c1_valve_bottom');

      const valve = propValve(ctx.rc);
      const valveWrap = svgEl('g', { transform: 'translate(680 265)' }, valve.g);
      ctx.stage.add('valve', valveWrap, 'props');

      const stops = [1, 0.75, 0.5, 0.25, 0];
      const readout = ctx.ui.readout(
        formatWord('c1_valve_readout', { n: richLim }),
        'valve-readout',
      );

      let completed = false;
      ctx.ui.dial({
        name: 'gas',
        labelText: words.c1_valve_label,
        floor: 1,
        stops: stops.map((g) => ({ value: g, label: `${Math.round(g * 100)}%` })),
        initialIndex: 0,
        onChange: (stop) => {
          const lim = ctx.kernel.fieldLimit(true, stop.value);
          ctx.recordKernel('fieldLimit', lim);
          valve.wheel.setAttribute('transform', `rotate(${Math.round((1 - stop.value) * -180)})`);
          drawLimitBar(ctx, 515, 190, lim, lim, 40);
          readout.textContent = formatWord('c1_valve_readout', { n: lim });
          if (stop.value <= 0.25 && !completed) {
            completed = true;
            ctx.say.clearBottom();
            ctx.say.after('c1_valve_after');
            ctx.ui.next('c1_valve_btn');
          }
        },
      });
    },
  },
  {
    id: 'c1_crank',
    chapter: 1,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c1_crank_q');
      ctx.say.bottom('c1_crank_do');

      const cranker = createPeep(ctx.rc, { x: 135, y: 310, scale: 1.5 });
      ctx.stage.addPeep('crank_peep', cranker);

      let chosenOpt = '';
      const bet = ctx.ui.bet({
        betId: 'c1_crank',
        scored: true,
        options: [
          { id: '30s', labelId: 'c1_crank_o_30s' },
          { id: '3m', labelId: 'c1_crank_o_3m' },
          { id: '25m', labelId: 'c1_crank_o_25m' },
        ],
        onChoose: (opt) => {
          chosenOpt = opt;
          ctx.say.bottom('c1_crank_do');
          startCrankToy();
        },
      });

      const stageSvg = ctx.stage.svg;
      const stageWrap = stageSvg.parentElement;
      const prevSvgTouch = stageSvg.style.touchAction;
      const prevWrapTouch = stageWrap?.style.touchAction ?? '';
      stageSvg.style.touchAction = 'none';
      if (stageWrap) stageWrap.style.touchAction = 'none';
      // The picture refuses to scroll only while the ten seconds are being cranked. On a small phone
      // the diesel button and Continue are below the fold, and a swipe on the picture has to reach them.
      const letStageScroll = () => {
        stageSvg.style.touchAction = prevSvgTouch;
        if (stageWrap) stageWrap.style.touchAction = prevWrapTouch;
      };
      ctx.signal.addEventListener('abort', letStageScroll, { once: true });

      const startCrankToy = () => {
        const crank = propCrank(ctx.rc);
        const crankHit = svgEl('circle', { cx: 0, cy: 0, r: 72, fill: 'transparent', 'pointer-events': 'all', style: 'touch-action:none;' });
        const crankWrap = svgEl('g', { transform: 'translate(290 275) scale(1.35)', style: 'cursor:grab; touch-action:none; user-select:none; -webkit-user-select:none;' }, crankHit, crank.g);
        const toasterWrap = svgEl('g', { transform: 'translate(585 295) scale(1.45)' });
        toasterWrap.appendChild(propToaster(ctx.rc, { colour: FLOOR_COLOURS[1] }));
        const wire = svgEl('path', {
          d: 'M 338 275 C 410 275, 460 295, 535 295',
          fill: 'none',
          stroke: INK,
          'stroke-width': 3,
        });
        ctx.stage.add('crank_wire', wire, 'links');
        ctx.stage.add('crank', crankWrap, 'props');
        ctx.stage.add('crank_toaster', toasterWrap, 'props');

        const meter = ctx.ui.readout(
          formatWord('c1_crank_meter', { wh: '0.00' }),
          'crank-meter',
        );

        let crankSeconds = 0;
        let angleDeg = 0;
        let unlockedDiesel = false;
        let usedDiesel = false;
        let lastTickAt = 0;
        let holdRaf = 0;
        let holdingBtn = false;
        const speedMult = getFlags().fast ? 10 : 1;

        const addWork = (secs: number, degDelta: number) => {
          if (usedDiesel || secs <= 0) return;
          crankSeconds += secs;
          angleDeg = (angleDeg + degDelta) % 360;
          crank.arm.setAttribute('transform', `rotate(${angleDeg.toFixed(0)})`);
          const wh = ctx.kernel.crankWh(crankSeconds);
          ctx.recordKernel('crankWh', Number(wh.toFixed(2)));
          meter.textContent = formatWord('c1_crank_meter', { wh: wh.toFixed(2) });
          const now = performance.now();
          if (now - lastTickAt > 180) {
            lastTickAt = now;
            ctx.sfx.play('tick', 0.85 + (angleDeg / 360) * 0.3);
          }

          if (crankSeconds >= 10 && !unlockedDiesel) {
            unlockedDiesel = true;
            letStageScroll();
            if (chosenOpt) {
              bet.setReaction(formatWord(`c1_crank_r_${chosenOpt}` as keyof typeof words));
            }
            bet.reveal();
            ctx.say.clearBottom();
            ctx.say.after('c1_crank_ten');
            const dieselBtn = ctx.ui.btn('c1_crank_diesel', () => {
              if (usedDiesel) return;
              usedDiesel = true;
              holdingBtn = false;
              cancelAnimationFrame(holdRaf);
              crankWrap.style.cursor = 'default';
              dieselBtn.el.remove();
              mashBtn.el.remove();
              ctx.sfx.play('ding');
              const spoon = svgEl('g', { transform: 'translate(430 190) scale(1.4)' }, propSpoon(ctx.rc));
              ctx.stage.add('diesel_spoon', spoon, 'fx');
              meter.textContent = formatWord('c1_crank_meter', { wh: String(ctx.kernel.CRANK.toastWh) });
              toasterWrap.textContent = '';
              toasterWrap.appendChild(propToaster(ctx.rc, { colour: FLOOR_COLOURS[2] }));
              ctx.say.after('c1_crank_after');
              ctx.ui.next('c1_crank_btn');
            }, 'burn-diesel');
          }
        };

        // The button runs one clock, whether it is held or mashed, and every path below goes through
        // it, so no stretch of time is counted twice. Held: each frame counts. Mashed: the time since
        // the last press counts too, up to MASH_GAP_S, so two presses a second or more take the same
        // ten seconds as holding. A real press lasts 60 to 100 ms. Counting only the time the button
        // was down made mashing take 27 seconds at six presses a second, and 80 at two.
        const MASH_GAP_S = 0.6;
        let lastActiveAt = 0; // the last moment the button's clock was read
        let lastReleaseAt = 0;
        const creditSince = (capS: number) => {
          const now = performance.now();
          const gap = lastActiveAt > 0 ? Math.min(capS, Math.max(0, (now - lastActiveAt) / 1000)) : 0;
          lastActiveAt = now;
          addWork(gap * speedMult, gap * 360);
        };
        const mashBtn = ctx.ui.btn('c1_crank_mash', () => {
          // A click that ends a press: the press has been counted already.
          if (performance.now() - lastReleaseAt < 80) return;
          // A click with no press behind it (a screen reader, or a script) counts as a press.
          creditSince(MASH_GAP_S);
        }, 'crank-mash');
        mashBtn.el.style.touchAction = 'none';
        mashBtn.el.style.userSelect = 'none';
        mashBtn.el.style.webkitUserSelect = 'none';
        const startHold = () => {
          if (holdingBtn || usedDiesel) return;
          holdingBtn = true;
          creditSince(MASH_GAP_S); // the time the button was up since the last press
          const tick = () => {
            if (!holdingBtn || usedDiesel || ctx.signal.aborted) {
              holdingBtn = false;
              return;
            }
            creditSince(0.15); // one frame; the cap covers a tab that was in the background
            holdRaf = requestAnimationFrame(tick);
          };
          holdRaf = requestAnimationFrame(tick);
        };
        const stopHold = () => {
          if (!holdingBtn) return;
          holdingBtn = false;
          cancelAnimationFrame(holdRaf);
          lastReleaseAt = performance.now();
          if (!ctx.signal.aborted) creditSince(0.15); // the part of a frame before the release
        };
        mashBtn.el.addEventListener('pointerdown', () => {
          startHold();
        }, { signal: ctx.signal });
        window.addEventListener('pointerup', stopHold, { signal: ctx.signal });
        window.addEventListener('pointercancel', stopHold, { signal: ctx.signal });
        mashBtn.el.addEventListener('keydown', (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (!e.repeat) {
              startHold();
            }
          }
        }, { signal: ctx.signal });
        mashBtn.el.addEventListener('keyup', (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            stopHold();
          }
        }, { signal: ctx.signal });
        mashBtn.el.addEventListener('blur', () => {
          stopHold();
        }, { signal: ctx.signal });
        ctx.signal.addEventListener('abort', stopHold, { once: true });

        let dragging = false;
        let lastAngle = 0;
        let lastMoveAt = 0;
        crankWrap.addEventListener('touchstart', (e) => {
          if (!usedDiesel) e.preventDefault();
        }, { passive: false, signal: ctx.signal });
        crankWrap.addEventListener('touchmove', (e) => {
          if (!usedDiesel) e.preventDefault();
        }, { passive: false, signal: ctx.signal });
        crankWrap.addEventListener('pointerdown', (e) => {
          if (usedDiesel) return;
          e.preventDefault();
          dragging = true;
          if (typeof crankWrap.setPointerCapture === 'function') {
            try { crankWrap.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          }
          const p = ctx.stage.toStageCoords(e.clientX, e.clientY);
          lastAngle = Math.atan2(p.y - 275, p.x - 290);
          lastMoveAt = performance.now();
        });
        crankWrap.addEventListener('pointercancel', () => { dragging = false; }, { signal: ctx.signal });
        window.addEventListener(
          'pointermove',
          (e) => {
            if (!dragging || usedDiesel) return;
            const p = ctx.stage.toStageCoords(e.clientX, e.clientY);
            const cur = Math.atan2(p.y - 275, p.x - 290);
            let diff = cur - lastAngle;
            if (diff > Math.PI) diff -= Math.PI * 2;
            if (diff < -Math.PI) diff += Math.PI * 2;
            lastAngle = cur;
            const now = performance.now();
            const dt = Math.min(0.15, Math.max(0, (now - lastMoveAt) / 1000));
            lastMoveAt = now;
            if (Math.abs(diff) > 0.01) {
              addWork(dt * speedMult, (diff * 180) / Math.PI);
            }
          },
          { signal: ctx.signal },
        );
        window.addEventListener(
          'pointerup',
          () => {
            dragging = false;
          },
          { signal: ctx.signal },
        );
      };
    },
  },
  {
    id: 'c1_wrap',
    chapter: 1,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c1_wrap_top');
      ctx.say.bottom('ui_stamp');

      const farmer = createPeep(ctx.rc, { x: 200, y: 260, prop: 'farmer' });
      ctx.stage.addPeep('wrap1_farmer', farmer, 'farmer');

      // Rubber stamp & pad
      const pad = svgEl('g', { transform: 'translate(425 220) scale(1.4)' });
      pad.appendChild(
        sketch((seed, mult) => [
          ctx.rc.rectangle(-64, -22, 128, 34, { seed, strokeWidth: 2.2 * mult, stroke: INK, fill: FLOOR_COLOURS[1], fillStyle: 'hachure', hachureGap: 4 }),
          ctx.rc.rectangle(-42, -56, 84, 34, { seed, strokeWidth: 2.2 * mult, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
        ]),
      );
      ctx.stage.add('stamp_pad', pad, 'props');

      const linesList = document.createElement('div');
      linesList.className = 'controls-area';
      ctx.ui.add(linesList);

      const stampIds = ['c1_wrap_1', 'c1_wrap_2', 'c1_wrap_3'] as const;
      let count = 0;

      const stampNext = async () => {
        if (count >= 3) return;
        const id = stampIds[count]!;
        count++;
        ctx.sfx.play('stamp');
        const line = document.createElement('div');
        line.className = 'words-bottom';
        line.appendChild(renderWords(id));
        linesList.appendChild(line);

        if (count === 3) {
          disableInteractive(pad);
          ctx.say.clearBottom();
          ctx.say.after('c1_wrap_bottom');
          await ctx.ui.placeFloor(1, 'c1_wrap_btn');
        }
      };

      makeInteractive(pad, {
        ariaLabel: words.ui_stamp,
        testId: 'stamp-pad',
        onActivate: () => void stampNext(),
        signal: ctx.signal,
      });
    },
    exit(ctx) {
      disableInteractive(ctx.stage.get('stamp_pad') as SVGElement | undefined);
    },
  },
];
