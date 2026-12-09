/** Reusable hand-drawn rough.js hockey-stick chart used in Chapters 3 and 8. */
import type { RoughSVG } from 'roughjs/bin/svg';
import { INK, SOFT_INK } from '../config';
import { sketch, svgEl } from '../draw/sketch';

export interface ChartPoint {
  x: number;
  y: number;
}

export interface HoldChartHandle {
  g: SVGGElement;
  setProgress(fraction: number): void;
}

export function createHoldChart(
  rc: RoughSVG,
  points: ChartPoint[],
  opts: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    yLabel?: string;
    colour?: string;
  } = {},
): HoldChartHandle {
  const x0 = opts.x ?? 110;
  const y0 = opts.y ?? 70;
  const w = opts.width ?? 580;
  const h = opts.height ?? 320;
  const g = svgEl('g');

  // Axes (static or faint boil)
  g.appendChild(
    sketch(
      (seed, mult) => [
        rc.line(x0, y0, x0, y0 + h, { seed, roughness: 0.8, bowing: 0.5, strokeWidth: 2.5 * mult, stroke: INK }),
        rc.line(x0, y0 + h, x0 + w, y0 + h, { seed: seed + 1, roughness: 0.8, bowing: 0.5, strokeWidth: 2.5 * mult, stroke: INK }),
      ],
      { boil: true },
    ),
  );

  if (opts.yLabel) {
    const labelX = x0 - 22;
    const labelY = y0 + h / 2;
    const lbl = svgEl('text', {
      x: labelX,
      y: labelY,
      'text-anchor': 'middle',
      transform: `rotate(-90 ${labelX} ${labelY})`,
      'font-size': 20,
      fill: SOFT_INK,
    });
    lbl.textContent = opts.yLabel;
    g.appendChild(lbl);
  }

  const maxX = Math.max(...points.map((p) => p.x), 1);
  const maxY = Math.max(...points.map((p) => p.y), 1);
  const minY = Math.min(...points.map((p) => p.y), 0);
  const spanY = Math.max(0.1, maxY - minY);

  const coords: Array<[number, number]> = points.map((p) => [
    x0 + (p.x / maxX) * w,
    y0 + h - ((p.y - minY) / spanY) * h,
  ]);

  const clipId = `chart-clip-${Math.random().toString(36).slice(2, 8)}`;
  const clipRect = svgEl('rect', { x: x0 - 4, y: y0 - 10, width: 0, height: h + 20 });
  const clipPath = svgEl('clipPath', { id: clipId }, clipRect);
  const defs = svgEl('defs', {}, clipPath);
  g.appendChild(defs);

  const lineLayer = svgEl('g', { 'clip-path': `url(#${clipId})` });
  // Sample points cleanly so rough linearPath draws smoothly
  const step = Math.max(1, Math.floor(coords.length / 80));
  const sampled: Array<[number, number]> = [];
  for (let i = 0; i < coords.length; i += step) sampled.push(coords[i]!);
  if (coords.length > 0 && sampled[sampled.length - 1] !== coords[coords.length - 1]) {
    sampled.push(coords[coords.length - 1]!);
  }

  lineLayer.appendChild(
    sketch(
      (seed, mult) =>
        rc.linearPath(sampled, {
          seed,
          roughness: 0.8,
          bowing: 0.5,
          strokeWidth: 3 * mult,
          stroke: opts.colour ?? INK,
        }),
      { boil: true },
    ),
  );
  g.appendChild(lineLayer);

  return {
    g,
    setProgress(fraction: number) {
      const clamped = Math.max(0, Math.min(1, fraction));
      clipRect.setAttribute('width', String((w + 12) * clamped));
    },
  };
}
