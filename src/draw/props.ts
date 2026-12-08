/** All hand-drawn SVG stage props using rough.js + 3-seed boil. */
import type { RoughSVG } from 'roughjs/bin/svg';
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK, type FloorNum } from '../config';
import { coloured, sketch, strokeScale, svgEl } from './sketch';

export function propField(rc: RoughSVG, w = 220, h = 95, colour: string = FLOOR_COLOURS[1]): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, roughness: 1.2, bowing: 1, strokeWidth: 2.5 * mult, stroke: INK };
    const out: Element[] = [
      coloured(rc, (op) => rc.rectangle(0, 0, w, h, { ...op, seed }), colour),
    ];
    for (let i = 1; i < 10; i++) {
      const y = (h / 10) * i;
      out.push(rc.line(8, y, w - 8, y, { ...o, strokeWidth: 1.4 * mult, stroke: INK }));
    }
    return out;
  });
}

export function propSack(rc: RoughSVG, colour: string = FLOOR_COLOURS[1], scale = 1): SVGGElement {
  const g = sketch((seed, mult) => [
    coloured(rc, (op) => rc.ellipse(0, -14, 24, 28, { ...op, seed }), colour),
    rc.path('M -7 -26 L -10 -34 L 10 -34 L 7 -26', { seed, strokeWidth: 2 * mult, stroke: INK, fill: colour, fillStyle: 'solid' }),
  ]);
  if (scale !== 1) g.setAttribute('transform', `scale(${scale})`);
  return g;
}

export function propWorks(rc: RoughSVG, labelText = 'gas', half = false): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, roughness: 1.2, bowing: 1, strokeWidth: 2.4 * mult, stroke: INK };
    const items: Element[] = [
      coloured(rc, (op) => rc.rectangle(-50, -68, 86, 68, { ...op, seed }), FLOOR_COLOURS[1]),
    ];
    if (!half) {
      items.push(
        rc.rectangle(-38, -104, 18, 36, { ...o, fill: PAPER, fillStyle: 'solid' }),
        rc.rectangle(-8, -94, 18, 26, { ...o, fill: PAPER, fillStyle: 'solid' }),
        rc.path('M 36 -26 L 86 -26 L 86 -6', { ...o, strokeWidth: 4 * mult }),
      );
      const lbl = svgEl('text', { x: 64, y: -38, 'font-size': 24, 'font-weight': 700, fill: INK });
      lbl.textContent = labelText;
      items.push(lbl);
    } else {
      items.push(
        rc.line(-50, -68, 36, -68, { ...o, strokeLineDash: [6, 5] }),
        rc.rectangle(-30, -86, 16, 18, { ...o, strokeLineDash: [5, 4] }),
      );
    }
    return items;
  });
}

export function propValve(rc: RoughSVG): { g: SVGGElement; wheel: SVGGElement } {
  const g = sketch((seed, mult) =>
    rc.line(0, 0, 0, 26, { seed, strokeWidth: 4 * mult, stroke: INK }),
  );
  const wheel = sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    return [
      coloured(rc, (op) => rc.circle(0, 0, 56, { ...op, seed }), FLOOR_COLOURS[1]),
      rc.line(-24, 0, 24, 0, o),
      rc.line(0, -24, 0, 24, o),
    ];
  });
  g.appendChild(wheel);
  return { g, wheel };
}

export function propCrank(rc: RoughSVG): { g: SVGGElement; arm: SVGGElement } {
  const g = sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    return [
      coloured(rc, (op) => rc.rectangle(-36, -24, 72, 48, { ...op, seed }), FLOOR_COLOURS[1]),
      rc.circle(0, 0, 14, { ...o, fill: PAPER, fillStyle: 'solid' }),
    ];
  });
  const arm = sketch((seed, mult) => {
    const o = { seed, strokeWidth: 3 * mult, stroke: INK };
    return [
      rc.line(0, 0, 48, 0, o),
      rc.circle(52, 0, 14, { ...o, fill: FLOOR_COLOURS[1], fillStyle: 'solid' }),
    ];
  });
  g.appendChild(arm);
  return { g, arm };
}

export function propToaster(rc: RoughSVG, options: { melted?: boolean; glow?: boolean; colour?: string } = {}): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, roughness: 1.2, bowing: 1, strokeWidth: 2.5 * mult, stroke: INK };
    if (options.melted) {
      const fill = options.glow ? FLOOR_COLOURS[2] : SOFT_INK;
      return [
        coloured(rc, (op) => rc.path('M -38 0 C -44 -28 -22 -44 0 -40 C 26 -38 44 -22 38 0 Z', { ...op, seed }), fill),
        rc.path('M 38 -8 Q 62 0 70 18', { ...o, strokeWidth: 2 * mult }),
        rc.rectangle(68, 16, 12, 10, { ...o, fill: PAPER, fillStyle: 'solid' }),
      ];
    }
    const c = options.colour ?? FLOOR_COLOURS[4];
    return [
      coloured(rc, (op) => rc.path('M -36 0 L -32 -44 Q 0 -50 32 -44 L 36 0 Z', { ...op, seed }), c),
      rc.line(-18, -44, -4, -44, { ...o, strokeWidth: 3 * mult }),
      rc.line(4, -44, 18, -44, { ...o, strokeWidth: 3 * mult }),
      rc.line(34, -22, 44, -22, { ...o, strokeWidth: 3 * mult }),
      rc.circle(44, -22, 7, { ...o, fill: PAPER, fillStyle: 'solid' }),
    ];
  });
}

export function propExplodedPart(rc: RoughSVG, kind: number, colour: string): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, roughness: 1.2, strokeWidth: 1.8 * mult, stroke: INK };
    const k = kind % 4;
    if (k === 0) return rc.circle(0, 0, 8, { ...o, fill: colour, fillStyle: 'solid' });
    if (k === 1) return rc.line(-7, -3, 7, 3, o);
    if (k === 2) return rc.path('M -8 0 Q -4 -6 0 0 T 8 0', o);
    return rc.rectangle(-5, -4, 10, 8, { ...o, fill: colour, fillStyle: 'hachure', hachureGap: 3 });
  }, { boil: false });
}

export function propPlate(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => [
    rc.ellipse(0, 0, 84, 34, { seed, strokeWidth: 2.4 * mult, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
    rc.ellipse(0, 0, 56, 20, { seed: seed + 5, strokeWidth: 1.5 * mult, stroke: SOFT_INK }),
  ]);
}

export function propLever(rc: RoughSVG, label: string, high: boolean, colour: string): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    const yTip = high ? -52 : 38;
    const out: Element[] = [
      rc.rectangle(-16, -42, 32, 84, { ...o, fill: PAPER, fillStyle: 'solid' }),
      rc.line(0, 0, 26, yTip, { ...o, strokeWidth: 4 * mult }),
      coloured(rc, (op) => rc.circle(26, yTip, 18, { ...op, seed }), colour),
    ];
    const lbl = svgEl('text', { x: 0, y: 74, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, fill: INK });
    lbl.textContent = label;
    out.push(lbl);
    return out;
  });
}

export function propLightbulb(rc: RoughSVG, lit = true): SVGGElement {
  return sketch((seed, mult) => [
    coloured(rc, (op) => rc.circle(0, -14, 24, { ...op, seed }), lit ? FLOOR_COLOURS[3] : PAPER),
    rc.rectangle(-6, -2, 12, 10, { seed, strokeWidth: 2 * mult, stroke: INK, fill: SOFT_INK, fillStyle: 'solid' }),
  ]);
}

export function propHoe(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => [
    rc.line(-24, 20, 20, -24, { seed, strokeWidth: 3 * mult, stroke: INK }),
    coloured(rc, (op) => rc.path('M 14 -28 L 30 -18 L 24 -8 L 10 -20 Z', { ...op, seed }), FLOOR_COLOURS[1]),
  ]);
}

export function propPin(rc: RoughSVG, step = 18): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    const items: Element[] = [rc.line(-26, 0, 26, 0, o)];
    if (step >= 6) {
      items.push(rc.circle(-28, 0, 12, { ...o, fill: FLOOR_COLOURS[4], fillStyle: 'solid' }));
    }
    return items;
  });
}

export function propCoin(rc: RoughSVG, colour: string = FLOOR_COLOURS[5]): SVGGElement {
  return sketch((seed, mult) => [
    coloured(rc, (op) => rc.circle(0, 0, 28, { ...op, seed }), colour),
    rc.circle(0, 0, 14, { seed, strokeWidth: 1.5 * mult, stroke: INK }),
  ]);
}

export function propSlip(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => [
    rc.rectangle(-14, -10, 28, 20, { seed, strokeWidth: 2 * mult, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
    rc.line(-8, -3, 8, -3, { seed, strokeWidth: 1.5 * mult, stroke: SOFT_INK }),
    rc.line(-8, 3, 4, 3, { seed, strokeWidth: 1.5 * mult, stroke: SOFT_INK }),
  ]);
}

export function propBank(rc: RoughSVG, closed = false): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    const items: Element[] = [
      coloured(rc, (op) => rc.rectangle(-58, -64, 116, 64, { ...op, seed }), FLOOR_COLOURS[5]),
      rc.polygon([[-66, -64], [0, -98], [66, -64]], { ...o, fill: PAPER, fillStyle: 'solid' }),
      rc.circle(0, -32, 34, { ...o, fill: PAPER, fillStyle: 'solid' }),
      rc.line(-8, -32, 8, -32, o),
      rc.line(0, -40, 0, -24, o),
    ];
    if (closed) {
      items.push(
        rc.line(-52, -58, 52, -6, { ...o, strokeWidth: 4 * mult, stroke: FLOOR_COLOURS[6] }),
        rc.line(52, -58, -52, -6, { ...o, strokeWidth: 4 * mult, stroke: FLOOR_COLOURS[6] }),
      );
    }
    return items;
  });
}

export function propGranary(rc: RoughSVG, full = true): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    return [
      coloured(rc, (op) => rc.rectangle(-36, -66, 72, 66, { ...op, seed }), full ? FLOOR_COLOURS[1] : PAPER),
      rc.polygon([[-42, -66], [0, -96], [42, -66]], { ...o, fill: PAPER, fillStyle: 'solid' }),
      rc.rectangle(-14, -30, 28, 30, { ...o, fill: PAPER, fillStyle: 'solid' }),
    ];
  });
}

export function propPond(rc: RoughSVG, alive = true): SVGGElement {
  return sketch((seed, mult) => [
    coloured(rc, (op) => rc.ellipse(0, 0, 310, 145, { ...op, seed }), alive ? FLOOR_COLOURS[4] : SOFT_INK),
    rc.ellipse(0, 0, 290, 128, { seed: seed + 1, strokeWidth: 1.5 * mult, stroke: INK, strokeLineDash: [6, 5] }),
  ]);
}

export function propBoat(rc: RoughSVG, colour: string = FLOOR_COLOURS[4]): SVGGElement {
  return sketch((seed, mult) => [
    coloured(rc, (op) => rc.path('M -20 0 Q 0 12 20 0 L 14 -8 L -14 -8 Z', { ...op, seed }), colour),
    rc.line(0, -8, 0, -26, { seed, strokeWidth: 2 * mult, stroke: INK }),
    rc.polygon([[0, -26], [12, -16], [0, -12]], { seed, strokeWidth: 1.8 * mult, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
  ]);
}

export function propFish(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => [
    rc.ellipse(0, 0, 18, 9, { seed, strokeWidth: 1.8 * mult, stroke: INK, fill: FLOOR_COLOURS[4], fillStyle: 'hachure', hachureGap: 3 }),
    rc.polygon([[-9, 0], [-16, -5], [-16, 5]], { seed, strokeWidth: 1.8 * mult, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
  ], { boil: false });
}

export function propClock(rc: RoughSVG): { g: SVGGElement; hand: SVGGElement } {
  const g = sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    const out: Element[] = [
      coloured(rc, (op) => rc.circle(0, 0, 130, { ...op, seed }), FLOOR_COLOURS[7]),
      rc.circle(0, 0, 114, { ...o, fill: PAPER, fillStyle: 'solid' }),
    ];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      out.push(rc.line(Math.sin(a) * 46, -Math.cos(a) * 46, Math.sin(a) * 53, -Math.cos(a) * 53, o));
    }
    const twelve = svgEl('text', { x: 0, y: -24, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, fill: INK });
    twelve.textContent = '12';
    out.push(twelve);
    return out;
  });
  const hand = svgEl('g');
  hand.appendChild(
    sketch((seed, mult) => [
      rc.line(0, 4, 0, -40, { seed, strokeWidth: 3.5 * mult, stroke: INK }),
      rc.circle(0, 0, 10, { seed, fill: INK, fillStyle: 'solid', stroke: INK }),
    ]),
  );
  g.appendChild(hand);
  return { g, hand };
}

export function propBanknote(rc: RoughSVG, valid = true): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.2 * mult, stroke: INK };
    const items: Element[] = [
      coloured(rc, (op) => rc.rectangle(-88, -42, 176, 84, { ...op, seed }), valid ? FLOOR_COLOURS[7] : SOFT_INK),
      rc.circle(0, 0, 44, { ...o, fill: PAPER, fillStyle: 'solid' }),
    ];
    const lbl = svgEl('text', { x: 0, y: 9, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, fill: INK });
    lbl.textContent = '₹1,000';
    items.push(lbl);
    if (!valid) {
      items.push(rc.line(-78, -32, 78, 32, { ...o, strokeWidth: 5 * mult, stroke: FLOOR_COLOURS[6] }));
    }
    return items;
  });
}

export function propToast(rc: RoughSVG, browning = 7): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.5 * mult, stroke: INK };
    const out: Element[] = [
      rc.path('M -28 24 L -26 -8 C -34 -24 -16 -34 0 -30 C 16 -34 34 -24 26 -8 L 28 24 Z', {
        ...o,
        fill: PAPER,
        fillStyle: 'solid',
      }),
    ];
    if (browning > 0) {
      const gap = Math.max(3, 12 - browning * 1.2);
      out.push(
        rc.path('M -22 18 L -20 -6 C -26 -18 -12 -26 0 -23 C 12 -26 26 -18 20 -6 L 22 18 Z', {
          seed,
          strokeWidth: 0,
          stroke: 'none',
          fill: SOFT_INK,
          fillStyle: 'cross-hatch',
          hachureGap: gap,
          fillWeight: 1.5,
        }),
      );
    }
    return out;
  });
}

export function propEmptyLot(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2.2 * mult, stroke: SOFT_INK, strokeLineDash: [6, 5] };
    return [
      rc.rectangle(-120, -24, 240, 48, o),
      rc.line(-130, 24, 130, 24, { seed, strokeWidth: 2 * mult, stroke: INK }),
    ];
  });
}

export function propFloorBlock(rc: RoughSVG, floor: FloorNum, label: string): SVGGElement {
  return sketch((seed) => {
    const out: Element[] = [
      coloured(rc, (op) => rc.rectangle(-155, -30, 310, 60, { ...op, seed }), FLOOR_COLOURS[floor]),
    ];
    const txt = svgEl('text', {
      x: 0,
      y: 9,
      'text-anchor': 'middle',
      'font-size': 26,
      'font-weight': 700,
      fill: INK,
    });
    txt.textContent = label;
    out.push(txt);
    return out;
  });
}

export function propFern(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => {
    const o = { seed, strokeWidth: 2 * mult, stroke: INK };
    return [
      rc.path('M 0 0 Q -6 -24 -18 -40', o),
      rc.path('M 0 0 Q 2 -26 8 -46', o),
      rc.ellipse(-10, -24, 14, 6, { ...o, fill: FLOOR_COLOURS[5], fillStyle: 'hachure', hachureGap: 3 }),
      rc.ellipse(6, -30, 14, 6, { ...o, fill: FLOOR_COLOURS[5], fillStyle: 'hachure', hachureGap: 3 }),
    ];
  });
}

export function propSpoon(rc: RoughSVG): SVGGElement {
  return sketch((seed, mult) => [
    rc.line(-24, 4, 8, -2, { seed, strokeWidth: 2.5 * mult, stroke: INK }),
    rc.ellipse(16, -4, 18, 11, { seed, strokeWidth: 2.2 * mult, stroke: INK, fill: INK, fillStyle: 'hachure', hachureGap: 3 }),
  ]);
}

export function propMark(rc: RoughSVG, ok: boolean): SVGGElement {
  return sketch((seed) => {
    const mult = strokeScale();
    const o = { seed, strokeWidth: 2.6 * mult, stroke: INK };
    if (ok) return rc.path('M -7 0 L -2 6 L 9 -6', o);
    return [rc.line(-6, -6, 6, 6, o), rc.line(6, -6, -6, 6, o)];
  }, { boil: false });
}
