/** Wobbly links between peeps and packets that travel along them. */
import type { RoughSVG } from 'roughjs/bin/svg';
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK } from '../config';
import { tween, linear, easeOutCubic } from '../engine/tween';
import { sketch, svgEl } from './sketch';

export function drawLink(
  rc: RoughSVG,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  opts: { colour?: string; dashed?: boolean; boil?: boolean; width?: number } = {},
): SVGGElement {
  return sketch(
    (seed, mult) =>
      rc.line(x1, y1, x2, y2, {
        seed,
        roughness: 1.5,
        bowing: 2,
        strokeWidth: (opts.width ?? 1.5) * mult,
        stroke: opts.colour ?? SOFT_INK,
        strokeLineDash: opts.dashed ? [5, 4] : undefined,
      }),
    { boil: opts.boil ?? true },
  );
}

export type PacketKind = 'sack' | 'bulb' | 'pin' | 'coin' | 'good' | 'fine' | 'shock' | 'rumour';

export function makePacket(rc: RoughSVG, kind: PacketKind): SVGGElement {
  const g = svgEl('g');
  const s = 1;
  if (kind === 'sack') {
    g.appendChild(rc.ellipse(0, 0, 14, 17, { fill: FLOOR_COLOURS[1], fillStyle: 'hachure', hachureGap: 3, stroke: INK, strokeWidth: 2, seed: s }));
  } else if (kind === 'bulb') {
    g.appendChild(rc.circle(0, -2, 12, { fill: FLOOR_COLOURS[3], fillStyle: 'solid', stroke: INK, strokeWidth: 2, seed: s }));
  } else if (kind === 'pin') {
    g.appendChild(rc.line(-8, 0, 8, 0, { stroke: INK, strokeWidth: 2.4, seed: s }));
    g.appendChild(rc.circle(-8, 0, 6, { fill: FLOOR_COLOURS[4], fillStyle: 'solid', stroke: INK, strokeWidth: 1.8, seed: s }));
  } else if (kind === 'coin') {
    g.appendChild(rc.circle(0, 0, 14, { fill: FLOOR_COLOURS[5], fillStyle: 'hachure', hachureGap: 3, stroke: INK, strokeWidth: 2, seed: s }));
  } else if (kind === 'good') {
    g.appendChild(rc.rectangle(-7, -7, 14, 14, { fill: PAPER, fillStyle: 'solid', stroke: INK, strokeWidth: 2, seed: s }));
  } else if (kind === 'fine') {
    g.appendChild(rc.circle(0, 0, 12, { fill: FLOOR_COLOURS[6], fillStyle: 'solid', stroke: INK, strokeWidth: 2, seed: s }));
  } else if (kind === 'shock') {
    g.appendChild(rc.line(-5, -5, 5, 5, { stroke: FLOOR_COLOURS[6], strokeWidth: 3, seed: s }));
    g.appendChild(rc.line(5, -5, -5, 5, { stroke: FLOOR_COLOURS[6], strokeWidth: 3, seed: s }));
  } else if (kind === 'rumour') {
    g.appendChild(rc.path('M -7 -5 L 7 -5 L 7 4 L 2 4 L -2 8 L -2 4 L -7 4 Z', { fill: PAPER, fillStyle: 'solid', stroke: INK, strokeWidth: 1.8, seed: s }));
  }
  return g;
}

export async function travelAlong(
  layer: SVGGElement,
  rc: RoughSVG,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: PacketKind,
  durationMs = 380,
  signal?: AbortSignal,
): Promise<void> {
  const pkt = makePacket(rc, kind);
  pkt.setAttribute('transform', `translate(${x1} ${y1})`);
  layer.appendChild(pkt);
  await tween(
    durationMs,
    (t) => {
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * 14;
      pkt.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    },
    { ease: kind === 'coin' ? easeOutCubic : linear, signal },
  );
  pkt.remove();
}
