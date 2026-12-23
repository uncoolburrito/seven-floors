/** Chapter 3: Know-how — creek fern, hoe vs recipe, village size, hockey stick, losing lines. */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { words } from '../content/words.en';
import { drawLink, travelAlong } from '../draw/lines';
import { createPeep, type PeepHandle } from '../draw/peep';
import { propFern, propHoe, propLightbulb, propSack, propToaster } from '../draw/props';
import { disableInteractive, makeInteractive, sketch, svgEl } from '../draw/sketch';
import type { Slide } from '../engine/slideshow';
import { formatWord } from '../engine/words';
import { createHoldChart } from '../ui/chart';

export const c3Slides: Slide[] = [
  {
    id: 'c3_alone',
    chapter: 3,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c3_alone_top');
      ctx.say.bottom('c3_alone_bottom');

      // Creek, fern, sack, explorer + 3-notch strength bar
      const creek = svgEl('g', { transform: 'translate(100 350)' });
      creek.appendChild(
        sketch((seed, mult) =>
          ctx.rc.path('M 0 20 Q 150 -10 310 18 Q 470 40 620 12', {
            seed,
            stroke: FLOOR_COLOURS[4],
            strokeWidth: 8 * mult,
          }),
        ),
      );
      const fern = svgEl('g', { transform: 'translate(245 340)' }, propFern(ctx.rc));
      const sack = svgEl('g', { transform: 'translate(455 345)' }, propSack(ctx.rc, FLOOR_COLOURS[3]));
      ctx.stage.add('creek', creek, 'props');
      ctx.stage.add('fern', fern, 'props');
      ctx.stage.add('fern_sack', sack, 'props');

      const explorer = createPeep(ctx.rc, { x: 350, y: 335 });
      ctx.stage.addPeep('explorer', explorer);

      let strength = 3;
      const drawStrength = () => {
        const g = svgEl('g', { transform: 'translate(610 130)' });
        for (let i = 0; i < 3; i++) {
          g.appendChild(
            sketch((seed, mult) =>
              ctx.rc.rectangle(i * 34, 0, 26, 40, {
                seed: seed + i,
                stroke: INK,
                strokeWidth: 2 * mult,
                fill: i < strength ? FLOOR_COLOURS[3] : PAPER,
                fillStyle: i < strength ? 'hachure' : 'solid',
                hachureGap: 4,
              }),
            ),
          );
        }
        ctx.stage.add('strength_bar', g, 'props');
      };
      drawStrength();

      let tries = 0;
      const row = ctx.ui.addRow();
      let askAdded = false;

      const tryEat = () => {
        if (tries >= 3) return;
        tries++;
        strength = Math.max(0, 3 - tries);
        drawStrength();
        explorer.setState('sad');
        explorer.react('shake');
        ctx.sfx.play('sad');
        ctx.say.bottom(`c3_alone_r_${tries}` as keyof typeof words);
        if (tries >= 2 && !askAdded) {
          askAdded = true;
          const askBtn = ctx.ui.btn('c3_alone_o_ask', () => {
            row.remove();
            askBtn.el.remove();
            ctx.sfx.play('ding');
            const guide = createPeep(ctx.rc, {
              x: 525,
              y: 335,
              prop: 'storyteller',
              state: 'lit',
            });
            ctx.stage.addPeep('guide', guide);
            explorer.setState('happy');
            explorer.react('hop');
            strength = 3;
            drawStrength();
            ctx.say.clearBottom();
            ctx.say.after('c3_alone_r_ask');
            ctx.say.afterAppend('c3_alone_after');
            ctx.say.afterAppend('c3_alone_after2');
            ctx.ui.next('c3_alone_btn');
          }, 'creek-ask');
        }
      };

      const o1 = ctx.ui.btn('c3_alone_o_bake', () => { o1.el.disabled = true; tryEat(); }, 'creek-bake');
      const o2 = ctx.ui.btn('c3_alone_o_boil', () => { o2.el.disabled = true; tryEat(); }, 'creek-boil');
      const o3 = ctx.ui.btn('c3_alone_o_raw', () => { o3.el.disabled = true; tryEat(); }, 'creek-raw');
      row.append(o1.el, o2.el, o3.el);
    },
  },
  {
    id: 'c3_copy',
    chapter: 3,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c3_copy_top');
      ctx.say.bottom('c3_copy_bottom');

      const n = 12;
      const cx = 400;
      const cy = 260;
      const r = 155;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.85 };
      });

      const links = svgEl('g');
      for (let i = 0; i < n; i++) {
        const a = pts[i]!;
        const b = pts[(i + 1) % n]!;
        links.appendChild(drawLink(ctx.rc, a.x, a.y - 20, b.x, b.y - 20));
      }
      ctx.stage.add('ring_links', links, 'links');

      const known = new Set<number>([0]);
      const ringPeeps: PeepHandle[] = [];
      let phase: 'hoe' | 'copy' | 'done' = 'hoe';
      let copyCount = 0;
      const countEl = ctx.ui.readout('', 'copy-count');
      countEl.style.display = 'none';

      const handleShareTo = async (idx: number) => {
        if (phase !== 'copy' || idx === 0) return;
        const already = known.has(idx);
        known.add(idx);
        if (!already) {
          copyCount++;
          await travelAlong(ctx.stage.fxLayer, ctx.rc, pts[0]!.x, pts[0]!.y - 30, pts[idx]!.x, pts[idx]!.y - 30, 'bulb', 260, ctx.signal);
          ringPeeps[idx]?.setState('lit');
          ctx.sfx.play('plink', 0.9 + known.size * 0.04);
        }
        countEl.textContent = formatWord('c3_copy_count', { n: known.size });
        if (copyCount >= 3 && !spreadBtnShown) {
          spreadBtnShown = true;
          pickBtn.remove();
          const spread = ctx.ui.btn('c3_copy_spread', async () => {
            spread.el.remove();
            for (let i = 1; i < n; i++) {
              if (!known.has(i)) {
                known.add(i);
                ringPeeps[i]?.setState('lit');
                ctx.sfx.play('plink', 0.9 + i * 0.05);
                countEl.textContent = formatWord('c3_copy_count', { n: known.size });
                await ctx.wait(70);
              }
            }
            phase = 'done';
            ctx.say.clearBottom();
            ctx.say.after('c3_copy_after');
            ctx.ui.next('c3_copy_btn');
          }, 'spread-recipe');
        }
      };

      for (let i = 0; i < n; i++) {
        const pt = pts[i]!;
        const h = createPeep(ctx.rc, {
          x: pt.x,
          y: pt.y,
          scale: 1.15,
          prop: i === 0 ? 'tinkerer' : null,
          state: i === 0 ? 'lit' : 'idle',
          onTap: () => {
            if (phase === 'hoe' && i !== 0) handHoeTo(i);
            else if (phase === 'copy') void handleShareTo(i);
            else h.react('hop');
          },
        });
        ctx.stage.addPeep(`c3_ring_${i}`, h, i === 0 ? 'tinkerer' : undefined);
        ringPeeps.push(h);
      }

      const hoeG = svgEl('g', { transform: `translate(${pts[0]!.x + 34} ${pts[0]!.y - 16}) scale(0.75)` }, propHoe(ctx.rc));
      ctx.stage.add('hoe', hoeG, 'fx');

      let spreadBtnShown = false;
      let pickBtn: HTMLButtonElement;

      const handHoeTo = (targetIdx: number) => {
        if (phase !== 'hoe') return;
        phase = 'copy';
        disableInteractive(hoeG);
        const dest = pts[targetIdx]!;
        hoeG.setAttribute('transform', `translate(${dest.x + 28} ${dest.y - 16}) scale(0.75)`);
        ringPeeps[0]?.setState('sad');
        ctx.sfx.play('pop');
        ctx.say.top('c3_copy_hoe');
        ctx.say.bottom('c3_copy_bottom2');
        countEl.style.display = '';
        countEl.textContent = formatWord('c3_copy_count', { n: known.size });
        pickBtn = ctx.ui.pickForMe(() => {
          const next = ringPeeps.findIndex((_, i) => i > 0 && !known.has(i));
          void handleShareTo(next > 0 ? next : 1);
        });
      };

      let dragging = false;
      let didDrag = false;
      hoeG.addEventListener('pointerdown', () => { if (phase === 'hoe') { dragging = true; didDrag = false; } });
      window.addEventListener('pointermove', (e) => {
        if (!dragging || phase !== 'hoe') return;
        const p = ctx.stage.toStageCoords(e.clientX, e.clientY);
        if (Math.hypot(p.x - pts[0]!.x, p.y - pts[0]!.y) > 25) didDrag = true;
        hoeG.setAttribute('transform', `translate(${p.x} ${p.y}) scale(0.75)`);
      }, { signal: ctx.signal });
      window.addEventListener('pointerup', (e) => {
        if (!dragging || phase !== 'hoe') return;
        dragging = false;
        const p = ctx.stage.toStageCoords(e.clientX, e.clientY);
        if (!didDrag || Math.hypot(p.x - pts[0]!.x, p.y - pts[0]!.y) > 45) handHoeTo(1);
        else hoeG.setAttribute('transform', `translate(${pts[0]!.x + 34} ${pts[0]!.y - 16}) scale(0.75)`);
      }, { signal: ctx.signal });

      makeInteractive(hoeG, {
        ariaLabel: words.c3_copy_bottom,
        testId: 'hand-hoe',
        onActivate: () => handHoeTo(1),
        signal: ctx.signal,
      });
    },
  },
  {
    id: 'c3_size',
    chapter: 3,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c3_size_q');

      const sizes = [10, 100, 1000] as const;
      const counts = sizes.map((sz) => ctx.kernel.recipesAfter(sz, 50));
      ctx.recordKernel('recipesAfter', counts);

      sizes.forEach((sz, idx) => {
        const px = 70 + idx * 240;
        const panel = sketch((seed, mult) =>
          ctx.rc.rectangle(px, 90, 190, 270, { seed, stroke: INK, strokeWidth: 2 * mult, fill: PAPER, fillStyle: 'solid' }),
        );
        ctx.stage.add(`size_panel_${idx}`, panel, 'props');
        const dotTotal = Math.min(sz, 160);
        const cols = idx === 0 ? 5 : idx === 1 ? 10 : 16;
        for (let d = 0; d < dotTotal; d++) {
          ctx.stage.add(
            `sd_${idx}_${d}`,
            svgEl('circle', {
              cx: px + 22 + (d % cols) * (150 / cols),
              cy: 120 + Math.floor(d / cols) * 18,
              r: idx === 2 ? 2.5 : 4,
              fill: SOFT_INK,
            }),
            'peeps',
          );
        }
        const lbl = svgEl('text', { x: px + 95, y: 398, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, fill: INK });
        lbl.textContent = ctx.formatWhole(sz);
        ctx.stage.add(`size_lbl_${idx}`, lbl, 'props');
      });

      const resEl = ctx.ui.readout('', 'size-result');

      const bet = ctx.ui.bet({
        betId: 'c3_size',
        scored: true,
        options: [
          { id: 'small', labelId: 'c3_size_o_small' },
          { id: 'big', labelId: 'c3_size_o_big' },
          { id: 'same', labelId: 'c3_size_o_same' },
        ],
        onChoose: async (opt) => {
          // "Each person's luck is the same. But watch." asks the player to watch, so it has to come
          // before the run. The other two are verdicts and come after it.
          const cueBeforeRun = opt === 'same';
          if (cueBeforeRun) bet.setReaction(formatWord('c3_size_r_same'));
          for (let step = 1; step <= 10; step++) {
            await ctx.wait(220);
            if (ctx.signal.aborted) return;
            const cNow = sizes.map((sz) => ctx.kernel.recipesAfter(sz, step * 5));
            resEl.textContent = formatWord('c3_size_result', { a: cNow[0]!, b: cNow[1]!, c: cNow[2]! });
            ctx.sfx.play('tick', 0.85 + step * 0.05);
          }
          if (!cueBeforeRun) bet.setReaction(formatWord(`c3_size_r_${opt}` as keyof typeof words));
          bet.reveal();
          ctx.say.after('c3_size_after');
          ctx.ui.next('c3_size_btn');
        },
      });
    },
  },
  {
    id: 'c3_stick',
    chapter: 3,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c3_stick_top');

      const run = ctx.kernel.engineRun();
      const bendSeason = ctx.kernel.takeoffSeason(run, 1.5);
      ctx.recordKernel('takeoffSeason', bendSeason);

      const chart = createHoldChart(
        ctx.rc,
        run.map((p) => ({ x: p.season, y: p.perHead })),
        { x: 110, y: 70, width: 580, height: 320, yLabel: words.c3_stick_axis, colour: FLOOR_COLOURS[3] },
      );
      chart.setProgress(0.02);
      ctx.stage.add('stick_chart', chart.g, 'props');

      const endSeason = run[run.length - 1]!.season;
      const bendFraction = bendSeason / endSeason;
      let shook = false;

      const holdBtn = ctx.ui.hold({
        name: 'stick',
        label: words.c3_stick_hold,
        durationMs: 3600,
        onProgress: (p) => {
          chart.setProgress(p);
          if (p < bendFraction && p > 0.1) {
            ctx.say.bottom('c3_stick_flat');
          } else if (p >= bendFraction && !shook) {
            shook = true;
            ctx.sfx.play('pop');
            ctx.say.bottom('c3_stick_flat');
          }
        },
        onDone: () => {
          holdBtn.el.disabled = true;
          ctx.say.clearBottom();
          ctx.say.after('c3_stick_after');
          ctx.ui.next('c3_stick_btn');
        },
      });
    },
  },
  {
    id: 'c3_loss',
    chapter: 3,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c3_loss_top');
      ctx.say.bottom('c3_loss_bottom');

      const ringN = 30;
      const pts = Array.from({ length: ringN }, (_, i) => {
        const a = (i / ringN) * Math.PI * 2 - Math.PI / 2;
        return { x: 400 + Math.cos(a) * 240, y: 255 + Math.sin(a) * 165 };
      });

      const readout = ctx.ui.readout('', 'loss-readout');
      let connectivity: number = ctx.kernel.KNOWLEDGE_LEVELS[0];
      let nextAdded = false;

      const renderNetwork = (conn: number, aliveCount?: number) => {
        const res = ctx.kernel.knowledgeRun({ connectivity: conn });
        ctx.recordKernel('knowledgeRun', { connectivity: conn, end: res.alive[res.alive.length - 1] });
        const linkG = svgEl('g');
        for (const [a, b] of res.links) {
          const pa = pts[a]!;
          const pb = pts[b]!;
          linkG.appendChild(
            svgEl('line', {
              x1: pa.x,
              y1: pa.y - 16,
              x2: pb.x,
              y2: pb.y - 16,
              stroke: SOFT_INK,
              'stroke-width': 1.4,
            }),
          );
        }
        ctx.stage.add('loss_links', linkG, 'links');
        const peepG = svgEl('g');
        const targetLit = typeof aliveCount === 'number' ? Math.round((aliveCount / 10) * res.knows.filter((k) => k.some(Boolean)).length) : -1;
        let litCount = 0;
        for (let i = 0; i < ringN; i++) {
          const pt = pts[i]!;
          const endKnows = res.knows[i]?.some(Boolean) ?? false;
          let st: 'lit' | 'idle' = endKnows ? 'lit' : 'idle';
          if (targetLit >= 0) {
            st = litCount < targetLit && (i % 3 === 0 || conn >= 0.5) ? 'lit' : 'idle';
            if (st === 'lit') litCount++;
          }
          const p = createPeep(ctx.rc, {
            x: pt.x,
            y: pt.y,
            scale: 0.65,
            boil: false,
            state: st,
          });
          peepG.appendChild(p.g);
        }
        ctx.stage.add('loss_peeps', peepG, 'peeps');
        if (typeof aliveCount === 'number') {
          readout.textContent = formatWord('c3_loss_readout', { n: aliveCount });
        }
        return res;
      };

      renderNetwork(connectivity);

      const dialHandle = ctx.ui.dial({
        name: 'lines',
        labelText: formatWord('c3_loss_dial', { n: Math.round(connectivity * 100) }),
        floor: 3,
        stops: ctx.kernel.KNOWLEDGE_LEVELS.map((c) => ({ value: c, label: `${Math.round(c * 100)}%` })),
        onChange: (stop) => {
          connectivity = stop.value;
          dialHandle.setLabel(formatWord('c3_loss_dial', { n: Math.round(connectivity * 100) }));
          renderNetwork(connectivity);
        },
      });

      ctx.ui.btn('c3_loss_run', async () => {
        const res = ctx.kernel.knowledgeRun({ connectivity });
        for (let s = 0; s < res.alive.length; s += 6) {
          renderNetwork(connectivity, res.alive[s]!);
          ctx.sfx.play('tick', 0.85 + (res.alive[s]! / 10) * 0.2);
          await ctx.wait(110);
        }
        const finalAlive = res.alive[res.alive.length - 1]!;
        renderNetwork(connectivity, finalAlive);
        if (finalAlive <= 6 && !nextAdded) {
          nextAdded = true;
          ctx.say.clearBottom();
          ctx.say.after('c3_loss_after');
          ctx.ui.next('c3_loss_btn');
        }
      }, 'run-60-seasons');
    },
  },
  {
    id: 'c3_wrap',
    chapter: 3,
    async enter(ctx) {
      ctx.stage.clear();
      ctx.say.top('c3_wrap_top');
      ctx.say.bottom('c3_wrap_bottom');

      const peep = createPeep(ctx.rc, { x: 240, y: 350, state: 'lit' });
      ctx.stage.addPeep('wrap_p3', peep);
      for (let i = 0; i < 5; i++) {
        const b = svgEl('g', { transform: `translate(${150 + i * 45} 180) scale(0.65)` }, propLightbulb(ctx.rc, true));
        ctx.stage.add(`slot_bulb_${i}`, b, 'props');
      }
      const toaster = svgEl('g', { transform: 'translate(545 320)' }, propToaster(ctx.rc, { colour: FLOOR_COLOURS[3] }));
      ctx.stage.add('wrap_toaster3', toaster, 'props');

      await ctx.ui.placeFloor(3, 'c3_wrap_btn');
    },
  },
];
