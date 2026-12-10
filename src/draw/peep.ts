/** Peep drawing, cast props, crowd blobs, blink, idle breathing, lookAt, and reactions. */
import type { RoughSVG } from 'roughjs/bin/svg';
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK, type CastKey } from '../config';
import { isReducedMotion, scaleMs } from '../engine/tween';
import { coloured, sketch, strokeScale, svgEl } from './sketch';

export type PeepState =
  | 'idle'
  | 'acting'
  | 'happy'
  | 'sad'
  | 'hungry'
  | 'gone'
  | 'lit'
  | 'crossed';

export type PeepProp = CastKey | null;

export interface PeepOptions {
  x: number;
  y: number;
  prop?: PeepProp;
  scale?: number;
  widthBias?: number;
  heightBias?: number;
  state?: PeepState;
  boil?: boolean;
  onTap?: () => void;
}

export interface PeepHandle {
  g: SVGGElement;
  getXY(): { x: number; y: number };
  setXY(x: number, y: number): void;
  walkBob(phase: number): void;
  lookAt(stageX: number, stageY: number): void;
  setState(next: PeepState): void;
  setProp(next: PeepProp): void;
  react(kind?: 'hop' | 'wave' | 'shake' | 'blink'): void;
}

const EGG = 'M -14 0 C -17 -16 -13 -38 0 -40 C 13 -38 17 -16 14 0 Z';

function drawProp(rc: RoughSVG, prop: CastKey, mult: number, seed: number): SVGGElement {
  const g = svgEl('g', { class: `cast-prop prop-${prop}` });
  const sw = 2 * mult;
  const o = { seed, roughness: 1.1, bowing: 0.9, strokeWidth: sw, stroke: INK };

  if (prop === 'farmer') {
    const c = FLOOR_COLOURS[1];
    g.appendChild(coloured(rc, (op) => rc.ellipse(0, -39, 36, 9, { ...op, seed }), c));
    g.appendChild(rc.path('M -9 -40 L -6 -50 L 6 -50 L 9 -40 Z', { ...o, fill: c, fillStyle: 'hachure', hachureGap: 4 }));
  } else if (prop === 'midwife') {
    const c = FLOOR_COLOURS[2];
    g.appendChild(coloured(rc, (op) => rc.path('M -12 -32 Q 0 -46 12 -32 L 10 -24 Q 0 -30 -10 -24 Z', { ...op, seed }), c));
    g.appendChild(rc.rectangle(13, -15, 11, 12, { ...o, fill: c, fillStyle: 'hachure', hachureGap: 4 }));
    g.appendChild(rc.path('M 14 -15 Q 18 -23 23 -15', o));
  } else if (prop === 'tinkerer') {
    const c = FLOOR_COLOURS[3];
    g.appendChild(rc.circle(-5, -36, 9, { ...o, fill: c, fillStyle: 'solid' }));
    g.appendChild(rc.circle(5, -36, 9, { ...o, fill: c, fillStyle: 'solid' }));
    g.appendChild(rc.line(-1, -36, 1, -36, o));
    g.appendChild(rc.circle(0, -54, 9, { ...o, fill: c, fillStyle: 'hachure', hachureGap: 3 }));
    g.appendChild(rc.line(0, -49, 0, -44, o));
  } else if (prop === 'pinmaker') {
    const c = FLOOR_COLOURS[4];
    g.appendChild(coloured(rc, (op) => rc.path('M -9 -20 L 9 -20 L 11 -1 L -11 -1 Z', { ...op, seed }), c));
    g.appendChild(rc.line(15, -36, 15, 4, { ...o, strokeWidth: 2.5 * mult }));
    g.appendChild(rc.circle(15, -39, 6, { ...o, fill: c, fillStyle: 'solid' }));
  } else if (prop === 'trader') {
    const c = FLOOR_COLOURS[5];
    g.appendChild(coloured(rc, (op) => rc.path('M -11 -35 Q 0 -43 11 -35 L 15 -31 L -12 -31 Z', { ...op, seed }), c));
    g.appendChild(rc.circle(18, -14, 10, { ...o, fill: c, fillStyle: 'hachure', hachureGap: 3 }));
  } else if (prop === 'bandit') {
    const c = FLOOR_COLOURS[6];
    g.appendChild(rc.rectangle(-12, -30, 24, 9, { ...o, fill: INK, fillStyle: 'solid' }));
    g.appendChild(rc.path('M 14 -6 L 23 -32 L 27 -30 L 17 -5 Z', { ...o, fill: c, fillStyle: 'hachure', hachureGap: 4 }));
  } else if (prop === 'sheriff') {
    const c = FLOOR_COLOURS[6];
    g.appendChild(coloured(rc, (op) => rc.ellipse(0, -39, 32, 7, { ...op, seed }), c));
    g.appendChild(rc.path('M -8 -40 L -5 -49 L 5 -49 L 8 -40 Z', { ...o, fill: c, fillStyle: 'hachure', hachureGap: 4 }));
    g.appendChild(rc.polygon([[6, -15], [8, -10], [13, -10], [9, -7], [10, -2], [6, -5], [2, -2], [3, -7], [-1, -10], [4, -10]], {
      ...o, fill: FLOOR_COLOURS[3], fillStyle: 'solid',
    }));
  } else if (prop === 'storyteller') {
    const c = FLOOR_COLOURS[7];
    g.appendChild(coloured(rc, (op) => rc.path('M -15 -14 C -16 -36 -9 -44 0 -45 C 9 -44 16 -36 15 -14 Q 0 -30 -15 -14 Z', { ...op, seed }), c));
    g.appendChild(rc.rectangle(13, -24, 9, 14, { ...o, fill: PAPER, fillStyle: 'solid' }));
    g.appendChild(rc.line(15, -20, 20, -20, { ...o, strokeWidth: 1.5 }));
    g.appendChild(rc.line(15, -16, 20, -16, { ...o, strokeWidth: 1.5 }));
  }
  return g;
}

export function createPeep(rc: RoughSVG, opts: PeepOptions): PeepHandle {
  const isBigCast = opts.prop === 'bandit' || opts.prop === 'sheriff';
  const baseScale = (opts.scale ?? 1.75) * (isBigCast && !opts.scale ? 1.4 : 1);
  const wBias = opts.widthBias ?? 1;
  const hBias = opts.heightBias ?? 1;

  let curX = opts.x;
  let curY = opts.y;
  let curBob = 0;
  let curState: PeepState = opts.state ?? 'idle';
  let curProp: PeepProp = opts.prop ?? null;
  let eyeDx = 0;
  let eyeDy = 0;
  let blinking = false;

  const g = svgEl('g', {
    class: 'peep',
    transform: `translate(${curX} ${curY}) scale(${baseScale})`,
  });
  const inner = svgEl('g', {
    class: 'peep-inner',
    transform: `scale(${wBias} ${hBias})`,
  });
  const breathHost = svgEl('g', { class: 'peep-breath' });
  inner.appendChild(breathHost);
  g.appendChild(inner);

  if (opts.onTap) {
    g.style.cursor = 'pointer';
    g.appendChild(
      svgEl('rect', {
        x: -24,
        y: -42,
        width: 48,
        height: 58,
        fill: 'transparent',
        'pointer-events': 'all',
      }),
    );
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      opts.onTap?.();
    });
  }

  const bodyHost = svgEl('g');
  const faceHost = svgEl('g');
  const propHost = svgEl('g');
  const extraHost = svgEl('g');
  breathHost.append(bodyHost, faceHost, propHost, extraHost);

  const leftEye = svgEl('ellipse', { cx: -5, cy: -26, rx: 2.5, ry: 2.5, fill: INK });
  const rightEye = svgEl('ellipse', { cx: 5, cy: -26, rx: 2.5, ry: 2.5, fill: INK });
  const mouthEl = svgEl('path', {
    d: 'M -4 -14 L 4 -14',
    fill: 'none',
    stroke: INK,
    'stroke-width': 2.2,
    'stroke-linecap': 'round',
  });
  const shockEl = svgEl('circle', {
    cx: 0,
    cy: -14,
    r: 2.6,
    fill: 'none',
    stroke: INK,
    'stroke-width': 2.2,
    style: 'display:none',
  });
  faceHost.append(leftEye, rightEye, mouthEl, shockEl);

  const updateTransform = () => {
    g.setAttribute('transform', `translate(${curX} ${curY + curBob}) scale(${baseScale})`);
    const sx = curState === 'hungry' ? wBias * 0.82 : wBias;
    const sy = curState === 'sad' ? hBias * 0.94 : hBias;
    inner.setAttribute('transform', `scale(${sx} ${sy})`);
  };

  const updateFace = () => {
    const showEyes = curState !== 'gone' && curState !== 'crossed';
    const eyeBaseY = curState === 'sad' ? -23 : -26;
    leftEye.style.display = showEyes ? '' : 'none';
    rightEye.style.display = showEyes ? '' : 'none';
    leftEye.setAttribute('cx', String(-5 + eyeDx));
    leftEye.setAttribute('cy', String(eyeBaseY + eyeDy));
    rightEye.setAttribute('cx', String(5 + eyeDx));
    rightEye.setAttribute('cy', String(eyeBaseY + eyeDy));
    leftEye.setAttribute('ry', blinking ? '0.4' : '2.5');
    rightEye.setAttribute('ry', blinking ? '0.4' : '2.5');

    if (curState === 'gone' || curState === 'crossed') {
      mouthEl.style.display = 'none';
      shockEl.style.display = 'none';
    } else if (curState === 'acting') {
      mouthEl.style.display = 'none';
      shockEl.style.display = '';
    } else {
      shockEl.style.display = 'none';
      mouthEl.style.display = '';
      if (curState === 'happy' || curState === 'lit') {
        mouthEl.setAttribute('d', 'M -5 -15 Q 0 -10 5 -15');
      } else if (curState === 'sad' || curState === 'hungry') {
        mouthEl.setAttribute('d', 'M -5 -12 Q 0 -16 5 -12');
      } else {
        mouthEl.setAttribute('d', 'M -4 -14 L 4 -14');
      }
    }
  };

  const rebuildBodyAndProp = () => {
    bodyHost.textContent = '';
    propHost.textContent = '';
    extraHost.textContent = '';

    const outlineStroke = curState === 'hungry' || curState === 'gone' ? SOFT_INK : INK;
    const bodySketch = sketch(
      (seed, mult) => {
        const bodyOpts = {
          seed,
          roughness: 1.2,
          bowing: 1,
          strokeWidth: 2.5 * mult,
          stroke: outlineStroke,
          fill: PAPER,
          fillStyle: 'solid' as const,
          strokeLineDash: curState === 'gone' ? [4, 4] : undefined,
        };
        const items: Element[] = [
          rc.path(EGG, bodyOpts),
          rc.line(-6, 0, -6, 6, { seed, strokeWidth: 2.2 * mult, stroke: outlineStroke }),
          rc.line(6, 0, 6, 6, { seed, strokeWidth: 2.2 * mult, stroke: outlineStroke }),
        ];
        if (curState === 'crossed') {
          items.push(rc.line(-11, -17, 11, -15, { seed, strokeWidth: 2.5 * mult, stroke: INK }));
        }
        return items;
      },
      { boil: opts.boil ?? curState !== 'gone' },
    );
    bodyHost.appendChild(bodySketch);

    if (curProp) {
      propHost.appendChild(
        sketch((seed, mult) => drawProp(rc, curProp as CastKey, mult, seed), {
          boil: opts.boil ?? true,
        }),
      );
    }

    if (curState === 'lit') {
      extraHost.appendChild(
        sketch((seed, mult) => [
          rc.circle(0, -54, 12, {
            seed,
            roughness: 1,
            strokeWidth: 2 * mult,
            stroke: INK,
            fill: FLOOR_COLOURS[3],
            fillStyle: 'hachure',
            hachureGap: 3,
          }),
          rc.line(0, -47, 0, -42, { seed, strokeWidth: 2 * mult, stroke: INK }),
        ]),
      );
    }
    updateTransform();
    updateFace();
  };

  rebuildBodyAndProp();

  // Ambient blink & idle micro-fidget while connected
  if (!isReducedMotion() && typeof window !== 'undefined') {
    const scheduleBlink = () => {
      const delay = 3000 + Math.random() * 3000;
      window.setTimeout(() => {
        if (!g.isConnected) return;
        blinking = true;
        updateFace();
        window.setTimeout(() => {
          blinking = false;
          updateFace();
          scheduleBlink();
        }, 90);
      }, delay);
    };
    scheduleBlink();

    const breathDelay = Math.random() * 1400;
    window.setTimeout(() => {
      if (!g.isConnected || isReducedMotion() || typeof breathHost.animate !== 'function') return;
      breathHost.animate(
        [
          { transform: 'scale(1, 1)' },
          { transform: 'scale(0.99, 1.032)', offset: 0.5 },
          { transform: 'scale(1, 1)' },
        ],
        { duration: 2000, iterations: Infinity, easing: 'ease-in-out' },
      );
    }, breathDelay);
  }

  const doReact = (kind: 'hop' | 'wave' | 'shake' | 'blink' = 'hop') => {
    if (kind === 'blink') {
      blinking = true;
      updateFace();
      window.setTimeout(() => {
        blinking = false;
        updateFace();
      }, 90);
      return;
    }
    if (isReducedMotion() || typeof inner.animate !== 'function') return;
    if (kind === 'hop') {
      doReact('blink');
      inner.animate(
        [
          { transform: `scale(${wBias}, ${hBias}) translateY(0px)` },
          { transform: `scale(${wBias * 1.08}, ${hBias * 0.9}) translateY(2px)`, offset: 0.2 },
          { transform: `scale(${wBias * 0.95}, ${hBias * 1.07}) translateY(-10px)`, offset: 0.55 },
          { transform: `scale(${wBias}, ${hBias}) translateY(0px)` },
        ],
        { duration: scaleMs(240), easing: 'ease-out' },
      );
    } else if (kind === 'wave') {
      inner.animate(
        [
          { transform: `scale(${wBias}, ${hBias}) rotate(0deg)` },
          { transform: `scale(${wBias}, ${hBias}) rotate(-7deg)`, offset: 0.3 },
          { transform: `scale(${wBias}, ${hBias}) rotate(7deg)`, offset: 0.65 },
          { transform: `scale(${wBias}, ${hBias}) rotate(0deg)` },
        ],
        { duration: scaleMs(320), easing: 'ease-in-out' },
      );
    } else if (kind === 'shake') {
      inner.animate(
        [
          { transform: `scale(${wBias}, ${hBias}) translateX(0px)` },
          { transform: `scale(${wBias}, ${hBias}) translateX(-5px)`, offset: 0.25 },
          { transform: `scale(${wBias}, ${hBias}) translateX(5px)`, offset: 0.65 },
          { transform: `scale(${wBias}, ${hBias}) translateX(0px)` },
        ],
        { duration: scaleMs(220), easing: 'ease-in-out' },
      );
    }
  };

  return {
    g,
    getXY: () => ({ x: curX, y: curY }),
    setXY: (x, y) => {
      curX = x;
      curY = y;
      updateTransform();
    },
    walkBob: (phase) => {
      curBob = isReducedMotion() ? 0 : -Math.abs(Math.sin(phase)) * 3;
      updateTransform();
    },
    lookAt: (stageX, stageY) => {
      const dx = stageX - curX;
      const dy = stageY - (curY - 26 * baseScale);
      const dist = Math.hypot(dx, dy) || 1;
      eyeDx = (dx / dist) * 2.2;
      eyeDy = (dy / dist) * 1.8;
      updateFace();
    },
    setState: (next) => {
      if (curState === next) return;
      curState = next;
      rebuildBodyAndProp();
    },
    setProp: (next) => {
      if (curProp === next) return;
      curProp = next;
      rebuildBodyAndProp();
    },
    react: doReact,
  };
}

/** Crowd fallback (>60 peeps: 10-unit blob + 2 dots, no boil; >200: drop eyes). */
export function miniPeep(
  rc: RoughSVG,
  x: number,
  y: number,
  colour: string = PAPER,
  withEyes = true,
): SVGGElement {
  const g = svgEl('g', { transform: `translate(${x} ${y})` });
  const mult = strokeScale();
  g.appendChild(
    rc.path('M -5 0 C -6 -6 -4 -12 0 -13 C 4 -12 6 -6 5 0 Z', {
      roughness: 0.9,
      strokeWidth: 1.5 * mult,
      stroke: INK,
      fill: colour,
      fillStyle: colour === PAPER ? 'solid' : 'hachure',
      hachureGap: 3,
      seed: Math.round(x + y) % 97 + 1,
    }),
  );
  if (withEyes) {
    g.appendChild(svgEl('circle', { cx: -2, cy: -8, r: 1, fill: INK }));
    g.appendChild(svgEl('circle', { cx: 2, cy: -8, r: 1, fill: INK }));
  }
  return g;
}
