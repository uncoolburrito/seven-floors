/**
 * V1 skeleton beats: tap, bet (borrowing f1_gas from kernel), and hold.
 * Uses only real WordIds from src/v2/content/words.en.ts. Every beat visibly changes the drawing.
 * Removed in V2 when real f0/f1 beats replace the skeleton; loadWorld discards unknown saved beats.
 */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../../config';
import { sketch, svgEl } from '../../draw/sketch';
import { fieldLimit, GAS_STOPS, HAMLET, plate, SLICE_BET_OPTIONS, sliceBetAnswer } from '../../sim/kernel';
import type { Beat } from '../beat';
import type { Scene } from '../scene';
import type { World } from '../types';
import { sayV2 } from '../words';

const PILE = { x: 1470, base: 396, cols: 2, sackW: 46, rowH: 10, perSack: 5 };
const POST_X = 1578;
const yAt = (sacks: number) => PILE.base - sacks * PILE.perSack;

function drawSackPile(scene: Scene, count: number, limit: number): void {
  const g = svgEl('g');
  for (let i = 0; i < count; i++) {
    const col = i % PILE.cols;
    const row = Math.floor(i / PILE.cols);
    const cx = PILE.x + col * PILE.sackW + PILE.sackW / 2 + (row % 2 ? 2 : -1);
    const cy = PILE.base - row * PILE.rowH - PILE.rowH / 2;
    g.appendChild(
      sketch((seed) => [
        scene.rc.ellipse(cx, cy, PILE.sackW - 3, PILE.rowH - 0.5, { seed, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
        scene.rc.ellipse(cx, cy, PILE.sackW - 3, PILE.rowH - 0.5, {
          seed: seed + 1,
          strokeWidth: 1.8,
          stroke: INK,
          fill: FLOOR_COLOURS[1],
          fillStyle: 'hachure',
          hachureGap: 4,
          fillWeight: 2,
          hachureAngle: -41,
        }),
      ]),
    );
  }
  scene.add('skel_sacks', g, 'mid');

  const capY = yAt(limit) - 3;
  const cap = sketch((seed) => [
    scene.rc.line(PILE.x - 8, capY, POST_X + 12, capY, { seed, strokeWidth: 3.5, stroke: INK }),
    scene.rc.line(PILE.x - 8, capY, PILE.x - 8, capY + 9, { seed: seed + 1, strokeWidth: 3, stroke: INK }),
  ]);
  scene.add('skel_cap', cap, 'near');
}

export function syncSkeletonScene(scene: Scene, world: World): void {
  // Lot plot: foundation + floor 1 block
  const lotGround = sketch((seed) => scene.rc.line(220, 420, 780, 420, { seed, strokeWidth: 2, stroke: SOFT_INK }));
  scene.add('skel_lot_ground', lotGround, 'far');

  const placed = world.floors.includes(1);
  const blockG = sketch((seed) =>
    placed
      ? [
          scene.rc.rectangle(360, 290, 280, 130, { seed, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
          scene.rc.rectangle(360, 290, 280, 130, {
            seed: seed + 1,
            strokeWidth: 3,
            stroke: INK,
            fill: FLOOR_COLOURS[1],
            fillStyle: 'hachure',
            hachureGap: 5,
            fillWeight: 2.5,
          }),
        ]
      : [
          scene.rc.rectangle(360, 290, 280, 130, {
            seed,
            strokeWidth: 2,
            stroke: SOFT_INK,
            strokeLineDash: [8, 7],
          }),
          scene.rc.rectangle(410, 120, 180, 88, { seed: seed + 2, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
          scene.rc.rectangle(410, 120, 180, 88, {
            seed: seed + 3,
            strokeWidth: 2.6,
            stroke: INK,
            fill: FLOOR_COLOURS[1],
            fillStyle: 'hachure',
            hachureGap: 5,
            fillWeight: 2.5,
          }),
        ],
  );
  scene.add('skel_lot_block', blockG, 'mid');

  // Field plot: field + post + pile
  const fieldDraw = sketch((seed) => {
    const out: Element[] = [
      scene.rc.line(1040, 456, 1960, 456, { seed, strokeWidth: 1.5, stroke: SOFT_INK }),
      scene.rc.rectangle(1306, 250, 150, 146, { seed: seed + 1, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
      scene.rc.rectangle(1306, 250, 150, 146, {
        seed: seed + 2,
        strokeWidth: 2.5,
        stroke: INK,
        fill: FLOOR_COLOURS[1],
        fillStyle: 'hachure',
        hachureGap: 5,
        fillWeight: 2,
        hachureAngle: -41,
      }),
      scene.rc.line(POST_X, PILE.base, POST_X, yAt(40) - 14, { seed: seed + 3, strokeWidth: 3, stroke: INK }),
    ];
    for (let r = 0; r < 10; r++) {
      out.push(scene.rc.line(1310, 257 + r * 14.6, 1452, 257 + r * 14.6, { seed: seed + 10 + r, strokeWidth: 1.3, stroke: SOFT_INK }));
    }
    for (const n of [0, 10, 20, 30, 40]) {
      out.push(scene.rc.line(POST_X - 7, yAt(n), POST_X + 7, yAt(n), { seed: seed + 30 + n, strokeWidth: 2, stroke: INK }));
    }
    return out;
  });
  scene.add('skel_field_base', fieldDraw, 'far');
  drawSackPile(scene, world.field.sacks, fieldLimit(world.field.recipe, world.field.gas));
}

export const s1_tap: Beat = {
  id: 's1_tap',
  floor: 1,
  shot: { plot: 'lot', x: 500 },
  btn: 'f1_field_btn',
  async run(b) {
    b.caption('f1_field_top');
    const blockTarget = b.live.createTarget(
      { id: 's1_block', x: 500, y: 164, size: 110 },
      sayV2('place_floor'),
      's1_block',
      'tap',
    );
    const lbl = b.label('place', 'place_floor', 500, 96, {}, { align: 'center', valign: 'bottom' });
    await b.act(blockTarget, 'tap');
    lbl.remove();
    blockTarget.remove();
    b.sfx.play('thud');

    // Fill the foundation heavily so the drawing changes clearly (>1%)
    const landed = sketch((seed) => [
      b.scene.rc.rectangle(360, 290, 280, 130, { seed, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
      b.scene.rc.rectangle(360, 290, 280, 130, {
        seed: seed + 1,
        strokeWidth: 3,
        stroke: INK,
        fill: FLOOR_COLOURS[1],
        fillStyle: 'hachure',
        hachureGap: 4.5,
        fillWeight: 2.5,
      }),
    ]);
    b.scene.add('skel_lot_block', landed, 'mid');
    b.rail.setBuilding([1], 1);
    b.caption('f1_field_after');
  },
  settle: (w) => ({
    ...w,
    floors: w.floors.includes(1) ? w.floors : [1, ...w.floors],
    field: { recipe: true, gas: 1, sacks: fieldLimit(true, GAS_STOPS[0]) },
  }),
};

export const s2_bet: Beat = {
  id: 's2_bet',
  floor: 1,
  shot: { plot: 'field', x: 500 },
  btn: 'f1_gas_btn',
  async run(b) {
    const startLim = fieldLimit(true, GAS_STOPS[0]);
    const shutLim = fieldLimit(true, GAS_STOPS[GAS_STOPS.length - 1]);
    drawSackPile(b.scene, startLim, startLim);
    b.rail.setPlate(plate({ villagers: HAMLET, sacks: startLim }));
    b.caption('f1_gas_top');

    const countLbl = b.label('count', 'f1_field_count', PILE.x - 6, yAt(startLim) - 8, { sacks: startLim, limit: startLim }, { align: 'left', valign: 'bottom' });

    const optionValues = [...SLICE_BET_OPTIONS.f1_gas];
    const flagGs: SVGGElement[] = [];
    const options = optionValues.map((val) => {
      const n = Number(val);
      const fy = yAt(n);
      const fg = sketch((seed) => [
        b.scene.rc.line(POST_X + 2, fy, POST_X + 20, fy, { seed, strokeWidth: 2, stroke: INK }),
        b.scene.rc.polygon(
          [
            [POST_X + 18, fy - 13],
            [POST_X + 46, fy - 4],
            [POST_X + 18, fy + 5],
          ],
          { seed: seed + 1, strokeWidth: 2, stroke: INK, fill: PAPER, fillStyle: 'solid' },
        ),
      ]);
      b.scene.layers.mid.appendChild(fg);
      flagGs.push(fg);
      const handle = b.live.createTarget(
        { id: `flag_${val}`, x: POST_X + 48, y: fy - 4, size: 46 },
        `${val} sacks`,
        'bet',
        'tap',
        val,
      );
      const txt = document.createElement('span');
      txt.className = 'flag-label';
      txt.dataset.label = `flag-${val}`;
      txt.textContent = val;
      handle.el.appendChild(txt);
      return handle;
    });

    const guess = await b.bet(
      'f1_gas',
      options,
      { key: 'q', id: 'f1_gas_q', wx: 1690, wy: 24, opts: { align: 'right' } },
      { name: 'bet', x: POST_X + 8, y: yAt(20) - 36, w: 84, h: yAt(0) - yAt(20) + 56 },
    );
    b.recordKernel('sliceBetAnswer(f1_gas)', sliceBetAnswer('f1_gas'));

    options.forEach((o, i) => {
      if (o.optionValue !== guess) {
        flagGs[i]!.style.opacity = '0';
        o.el.style.opacity = '0';
      }
    });

    // World answers: pile drops from 40 to 10 sacks
    drawSackPile(b.scene, shutLim, shutLim);
    countLbl.set('f1_field_count', { sacks: shutLim, limit: shutLim });
    countLbl.move(PILE.x - 6, yAt(shutLim) - 8);
    b.rail.setPlate(plate({ villagers: HAMLET, sacks: shutLim }));
    b.sfx.play('crumble');

    const guessNum = Number(guess);
    const topY = Math.min(yAt(guessNum), yAt(shutLim));
    const svgElRef = b.scene.layers.mid.ownerSVGElement!;
    const curScale = (svgElRef.getBoundingClientRect().height || 500) / (svgElRef.viewBox.baseVal.height || 500);
    const lift = Math.max(30, 34 / Math.max(0.2, curScale));
    if (guessNum !== shutLim) {
      const bracket = sketch((seed) => [
        b.scene.rc.line(POST_X + 80, yAt(guessNum), POST_X + 80, yAt(shutLim), { seed, strokeWidth: 2, stroke: INK }),
        b.scene.rc.line(POST_X + 73, yAt(guessNum), POST_X + 87, yAt(guessNum), { seed: seed + 1, strokeWidth: 2, stroke: INK }),
        b.scene.rc.line(POST_X + 73, yAt(shutLim), POST_X + 87, yAt(shutLim), { seed: seed + 2, strokeWidth: 2, stroke: INK }),
      ]);
      b.scene.add('skel_gap', bracket, 'near');
    }
    b.verdict('f1_gas', POST_X + 14, topY - lift, { align: 'left', valign: 'bottom' });
    b.caption('f1_gas_after');
    await b.wait(120);
    flagGs.forEach((fg) => fg.remove());
  },
  settle: (w) => ({
    ...w,
    field: { recipe: true, gas: 0, sacks: fieldLimit(true, GAS_STOPS[GAS_STOPS.length - 1]) },
  }),
};

export const s3_hold: Beat = {
  id: 's3_hold',
  floor: 1,
  shot: { plot: 'field', x: 500 },
  btn: 'f1_recipe_btn',
  async run(b) {
    const startSacks = fieldLimit(true, GAS_STOPS[GAS_STOPS.length - 1]);
    const richLim = fieldLimit(true, GAS_STOPS[0]);
    b.scene.remove('skel_gap');
    drawSackPile(b.scene, startSacks, richLim);
    b.rail.setPlate(plate({ villagers: HAMLET, sacks: startSacks }));
    b.caption('f1_recipe_top');

    const countLbl = b.label('count', 'f1_field_count', PILE.x - 6, yAt(startSacks) - 8, { sacks: startSacks, limit: richLim }, { align: 'left', valign: 'bottom' });
    const holdLbl = b.label('hold', 'f1_recipe_hold', 1381, 238, {}, { align: 'center', valign: 'bottom' });
    const fieldTarget = b.live.createTarget(
      { id: 's3_field', x: 1381, y: 323, size: 120 },
      sayV2('f1_recipe_hold'),
      's3_field',
      'hold',
    );

    let lastDrawn = startSacks;
    await b.act(fieldTarget, 'hold', {
      hold: {
        durationMs: 900,
        onProgress: (p) => {
          const cur = Math.round(startSacks + (richLim - startSacks) * p);
          if (cur !== lastDrawn) {
            lastDrawn = cur;
            drawSackPile(b.scene, cur, richLim);
            countLbl.set('f1_field_count', { sacks: cur, limit: richLim });
            countLbl.move(PILE.x - 6, yAt(cur) - 8);
            b.rail.setPlate(plate({ villagers: HAMLET, sacks: cur }));
          }
        },
      },
    });
    holdLbl.remove();
    fieldTarget.remove();
    b.sfx.play('ding');
    b.caption('f1_recipe_after');
  },
  settle: (w) => ({
    ...w,
    field: { recipe: true, gas: 1, sacks: fieldLimit(true, GAS_STOPS[0]) },
  }),
};

export const skeletonBeats: readonly Beat[] = [s1_tap, s2_bet, s3_hold];
