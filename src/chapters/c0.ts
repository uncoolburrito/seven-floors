/** Chapter 0: The question — toaster breakdown, homemade failure, empty lot. */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { words } from '../content/words.en';
import { drawLink } from '../draw/lines';
import { createPeep, type PeepHandle } from '../draw/peep';
import { propEmptyLot, propExplodedPart, propToaster, propToast } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Ctx, Slide } from '../engine/slideshow';
import { easeOutCubic, isReducedMotion, tweenNumber } from '../engine/tween';

export const c0Slides: Slide[] = [
  {
    id: 'c0_title',
    chapter: 0,
    async enter(ctx) {
      ctx.say.clearTop();
      const titleEl = document.createElement('h1');
      titleEl.className = 'title-heading';
      titleEl.textContent = words.c0_title;
      const subEl = document.createElement('div');
      subEl.className = 'words-bottom';
      subEl.textContent = words.c0_subtitle;
      const metaEl = document.createElement('div');
      metaEl.className = 'small-print';
      metaEl.textContent = words.c0_meta;
      ctx.say.topEl.append(titleEl, subEl, metaEl);

      // Build wandering village + blinking faint links + popping toaster
      const peeps: Array<{ h: PeepHandle; x: number; y: number; vx: number; vy: number }> = [];
      const linksGroup = svgEl('g');
      ctx.stage.add('title_links', linksGroup, 'links');

      const toasterG = svgEl('g', { transform: 'translate(400 280) scale(1.6)', style: 'cursor:pointer' });
      toasterG.appendChild(propToaster(ctx.rc));
      ctx.stage.add('title_toaster', toasterG, 'props');

      const popToastSlice = () => {
        ctx.sfx.play('pop');
        const slice = svgEl('g', { transform: 'translate(400 220) scale(0.85)' });
        slice.appendChild(propToast(ctx.rc, 2));
        ctx.stage.add('title_slice', slice, 'fx');
        void ctx.tween(650, (t) => {
          const y = 220 - Math.sin(t * Math.PI) * 85;
          slice.setAttribute('transform', `translate(400 ${y.toFixed(1)}) scale(0.85)`);
        }).then(() => slice.remove());
      };

      toasterG.addEventListener('click', popToastSlice);

      for (let i = 0; i < 12; i++) {
        const px = 110 + ((i * 97) % 580);
        const py = 125 + ((i * 131) % 295);
        const angle = i * 1.1;
        const h = createPeep(ctx.rc, {
          x: px,
          y: py,
          scale: 1.25,
          widthBias: 0.94 + (i % 3) * 0.05,
          heightBias: 0.95 + (i % 4) * 0.03,
          onTap: () => {
            ctx.sfx.play('pop');
            h.react('hop');
          },
        });
        ctx.stage.addPeep(`title_p_${i}`, h);
        peeps.push({
          h,
          x: px,
          y: py,
          vx: Math.cos(angle) * 0.45,
          vy: Math.sin(angle) * 0.35,
        });
      }

      if (!isReducedMotion()) {
        let stepCount = 0;
        const loop = () => {
          if (ctx.signal.aborted) return;
          stepCount++;
          for (const p of peeps) {
            if (Math.hypot(p.x - 400, p.y - 265) < 60) {
              p.vx = -p.vx;
              p.vy = -p.vy;
            }
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 70 || p.x > 730) p.vx = -p.vx;
            if (p.y < 100 || p.y > 440) p.vy = -p.vy;
            p.h.setXY(p.x, p.y);
            p.h.walkBob(stepCount * 0.25);
          }
          if (stepCount % 18 === 0) {
            linksGroup.textContent = '';
            for (let i = 0; i < peeps.length; i++) {
              for (let j = i + 1; j < peeps.length; j++) {
                const a = peeps[i]!;
                const b = peeps[j]!;
                if (Math.hypot(a.x - b.x, a.y - b.y) < 150) {
                  linksGroup.appendChild(
                    svgEl('line', {
                      x1: a.x,
                      y1: a.y - 20,
                      x2: b.x,
                      y2: b.y - 20,
                      stroke: SOFT_INK,
                      'stroke-width': 1.2,
                      'stroke-dasharray': '4 4',
                      opacity: 0.65,
                    }),
                  );
                }
              }
            }
          }
          if (stepCount % 160 === 0) popToastSlice();
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }

      if (ctx.store.hasProgress()) {
        const savedId = ctx.store.getCurrentSlideId();
        const contBtn = ctx.ui.btn(
          'c0_continue_btn',
          () => {
            if (savedId) ctx.jump(savedId);
          },
          'continue-game',
        );
        ctx.ui.add(contBtn.el);
      }
      ctx.ui.next('c0_title_btn');
    },
  },
  {
    id: 'c0_story',
    chapter: 0,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c0_story_top');
      ctx.say.bottom('c0_story_bottom');

      const toasterG = svgEl('g', { transform: 'translate(430 295) scale(1.85)' });
      toasterG.appendChild(propToaster(ctx.rc));
      ctx.stage.add('story_toaster', toasterG, 'props');
      const watcher = createPeep(ctx.rc, { x: 185, y: 315, onTap: () => watcher.react('hop') });
      ctx.stage.addPeep('story_watcher', watcher);

      const readout = ctx.ui.readout('', 'story-count');
      readout.style.display = 'none';

      let taps = 0;
      const doTap = async () => {
        if (taps >= 3) return;
        taps++;
        ctx.sfx.play('tap', 1 + taps * 0.1);
        await ctx.tween(160, (t) => {
          const s = 1.85 * (1 + Math.sin(t * Math.PI) * 0.08 * taps);
          toasterG.setAttribute('transform', `translate(430 295) scale(${s.toFixed(3)})`);
        });
        if (taps < 3) return;

        watcher.setState('acting');
        watcher.react('hop');
        ctx.sfx.play('crumble');
        disableInteractive(toasterG);
        toasterG.remove();
        readout.style.display = '';

        const colours = [FLOOR_COLOURS[1], FLOOR_COLOURS[4], FLOOR_COLOURS[6], SOFT_INK];
        const parts: Array<{ el: SVGGElement; tx: number; ty: number }> = [];
        for (let i = 0; i < 42; i++) {
          const a = (i / 42) * Math.PI * 2 + (i % 5) * 0.2;
          const dist = 60 + ((i * 53) % 180);
          const el = propExplodedPart(ctx.rc, i, colours[i % colours.length]!);
          el.setAttribute('transform', 'translate(400 265)');
          ctx.stage.add(`part_${i}`, el, 'props');
          parts.push({ el, tx: 400 + Math.cos(a) * dist, ty: 265 + Math.sin(a) * dist * 0.72 });
        }

        await Promise.all([
          ctx.tween(750, (t) => {
            for (const p of parts) {
              const x = 400 + (p.tx - 400) * t;
              const y = 265 + (p.ty - 265) * t;
              p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
            }
          }, { ease: easeOutCubic }),
          tweenNumber(0, 1, 750, (v) => {
            const pCount = Math.round(v * 400);
            const mCount = Math.round(v * 100);
            ctx.say.bottom('c0_story_count', { parts: pCount, materials: mCount });
            readout.textContent = `${pCount} / ${mCount}`;
          }, ctx.signal),
        ]);

        readout.style.display = 'none';
        ctx.say.clearBottom();
        ctx.say.after('c0_story_after');
        ctx.ui.next('c0_story_btn');
      };

      makeInteractive(toasterG, {
        ariaLabel: words.c0_story_bottom,
        testId: 'story-toaster',
        onActivate: () => void doTap(),
        signal: ctx.signal,
      });
    },
  },
  {
    id: 'c0_try',
    chapter: 0,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c0_try_top');
      ctx.say.bottom('c0_try_bottom');

      const melted = svgEl('g', { transform: 'translate(430 300) scale(1.85)' });
      melted.appendChild(propToaster(ctx.rc, { melted: true, glow: false }));
      ctx.stage.add('melted', melted, 'props');
      const maker = createPeep(ctx.rc, { x: 185, y: 315, onTap: () => maker.react('hop') });
      ctx.stage.addPeep('try_maker', maker);

      const countdownEl = ctx.ui.readout('', 'try-countdown');
      let started = false;
      const plugBtn = ctx.ui.btn('c0_try_do', async () => {
        if (started) return;
        started = true;
        plugBtn.el.disabled = true;
        ctx.sfx.play('tap');

        melted.textContent = '';
        melted.appendChild(propToaster(ctx.rc, { melted: true, glow: true }));
        for (let s = 5; s >= 1; s--) {
          if (ctx.signal.aborted) return;
          countdownEl.textContent = `${s}…`;
          ctx.sfx.play('tick');
          await ctx.wait(1000);
        }
        if (ctx.signal.aborted) return;
        countdownEl.textContent = '';
        ctx.sfx.play('crumble');
        maker.setState('sad');
        melted.textContent = '';
        melted.appendChild(propToaster(ctx.rc, { melted: true, glow: false }));
        await ctx.tween(240, (t) => {
          melted.setAttribute('transform', `translate(430 ${(300 + t * 14).toFixed(1)}) scale(${(1.85 * 1.06).toFixed(2)} ${(1.85 * 0.82).toFixed(2)})`);
        });
        plugBtn.el.remove();
        ctx.say.clearBottom();
        ctx.say.after('c0_try_after');
        ctx.ui.next('c0_try_btn');
      }, 'plug-in');
    },
  },
  {
    id: 'c0_q',
    chapter: 0,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c0_q_top');
      ctx.say.bottom('c0_q_do');

      const dead = svgEl('g', { transform: 'translate(130 400) scale(0.95)' });
      dead.appendChild(propToaster(ctx.rc, { melted: true, glow: false }));
      ctx.stage.add('dead_corner', dead, 'props');
      const curious = createPeep(ctx.rc, { x: 215, y: 405, onTap: () => curious.react('hop') });
      ctx.stage.addPeep('q_curious', curious);

      const lot = svgEl('g', { transform: 'translate(430 390) scale(1.15)' });
      lot.appendChild(propEmptyLot(ctx.rc));
      ctx.stage.add('empty_lot', lot, 'props');

      let tapped = false;
      const sketchBuilding = async () => {
        if (tapped) return;
        tapped = true;
        disableInteractive(lot);
        curious.setState('lit');
        for (let f = 1; f <= 7; f++) {
          if (ctx.signal.aborted) return;
          const y = 390 - f * 42;
          const floorBox = sketch(
            (seed, mult) =>
              ctx.rc.rectangle(-115, y, 230, 38, {
                seed: seed + f,
                stroke: SOFT_INK,
                strokeWidth: 2 * mult,
                strokeLineDash: [6, 5],
                fill: PAPER,
                fillStyle: 'solid',
              }),
            { boil: true },
          );
          const wrap = svgEl('g', { transform: 'translate(430 0)' }, floorBox);
          ctx.stage.add(`dashed_f_${f}`, wrap, 'props');
          ctx.sfx.play('plink', 0.85 + f * 0.05);
          await ctx.wait(160);
        }
        ctx.say.clearBottom();
        ctx.say.after('c0_q_mid');
        ctx.say.afterAppend('c0_q_bottom');
        ctx.ui.next('c0_q_btn');
      };

      makeInteractive(lot, {
        ariaLabel: words.c0_q_do,
        testId: 'tap-lot',
        onActivate: () => void sketchBuilding(),
        signal: ctx.signal,
      });
      void drawLink;
      void INK;
    },
  },
];

// Keep Ctx referenced cleanly if needed
export type { Ctx };
