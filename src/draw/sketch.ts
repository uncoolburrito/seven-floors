/** rough.js SVG helpers, solid-under-hachure layering, and 3-seed 140ms line boil. */
import rough from 'roughjs';
import type { Options } from 'roughjs/bin/core';
import type { RoughSVG } from 'roughjs/bin/svg';
import { INK, PAPER, SOFT_INK } from '../config';
import { isReducedMotion } from '../engine/tween';

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  ...kids: Element[]
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  for (const k of kids) el.appendChild(k);
  return el;
}

export function isPhoneWidth(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 600;
}

export function strokeScale(scaleOverride?: number): number {
  if (typeof scaleOverride === 'number') return scaleOverride;
  return isPhoneWidth() ? 1.4 : 1;
}

export const ROUGH_STYLE = {
  peep: { roughness: 1.2, bowing: 1, strokeWidth: 2.5, stroke: INK },
  prop: { roughness: 1.2, bowing: 1, strokeWidth: 2.5, stroke: INK },
  line: { roughness: 1.5, bowing: 2, strokeWidth: 1.5, stroke: SOFT_INK },
  button: { roughness: 1.0, bowing: 0.8, strokeWidth: 2, stroke: INK },
  chart: { roughness: 0.8, bowing: 0.5, strokeWidth: 2.5, stroke: INK },
} as const;

export function hachureOpts(colour: string, extra: Options = {}): Options {
  return {
    roughness: 1.2,
    bowing: 1,
    strokeWidth: 2.5 * strokeScale(),
    stroke: INK,
    fill: colour,
    fillStyle: 'hachure',
    hachureGap: 5,
    fillWeight: 2,
    ...extra,
  };
}

export function getRough(svg: SVGSVGElement): RoughSVG {
  return rough.svg(svg);
}

interface BoilEntry {
  variants: SVGGElement[];
  host: SVGGElement;
}

const activeBoils = new Set<BoilEntry>();
let boilFrame = 0;
let boilTimer: number | null = null;

function tickBoil(): void {
  if (typeof document !== 'undefined' && document.hidden) return;
  if (isReducedMotion()) return;
  boilFrame = (boilFrame + 1) % 3;
  for (const entry of activeBoils) {
    if (!entry.host.isConnected) {
      activeBoils.delete(entry);
      continue;
    }
    entry.variants.forEach((v, idx) => {
      v.style.display = idx === boilFrame ? '' : 'none';
    });
  }
  if (activeBoils.size === 0 && boilTimer !== null) {
    window.clearInterval(boilTimer);
    boilTimer = null;
  }
}

function ensureBoilTimer(): void {
  if (typeof window === 'undefined' || boilTimer !== null) return;
  boilTimer = window.setInterval(tickBoil, 140);
}

/**
 * Draws a shape with 3 fixed-seed variants and swaps visibility every 140ms.
 * When prefers-reduced-motion or ?reduce-motion is on, draws only one still variant.
 */
export function sketch(
  draw: (seed: number, strokeMult: number) => Element | Element[],
  opts: { seeds?: [number, number, number]; boil?: boolean; strokeMult?: number } = {},
): SVGGElement {
  const mult = strokeScale(opts.strokeMult);
  const seeds = opts.seeds ?? [1, 2, 3];
  const host = svgEl('g', { class: 'boil-host' });

  const shouldBoil = (opts.boil ?? true) && !isReducedMotion();
  if (!shouldBoil) {
    const g = svgEl('g');
    const out = draw(seeds[0], mult);
    const items = Array.isArray(out) ? out : [out];
    items.forEach((n) => g.appendChild(n));
    host.appendChild(g);
    return host;
  }

  const variants: SVGGElement[] = seeds.map((s, idx) => {
    const g = svgEl('g');
    if (idx !== boilFrame) g.style.display = 'none';
    const out = draw(s, mult);
    const items = Array.isArray(out) ? out : [out];
    items.forEach((n) => g.appendChild(n));
    host.appendChild(g);
    return g;
  });

  activeBoils.add({ host, variants });
  ensureBoilTimer();
  return host;
}

/**
 * Draws a solid-paper fill copy underneath and a hachured floor-colour shape on top
 * so underlying shapes don't bleed through the hatch lines.
 */
export function coloured(
  rc: RoughSVG,
  makeShape: (opts: Options) => SVGGElement,
  colour: string,
  extra: Options = {},
): SVGGElement {
  const g = svgEl('g');
  const mult = strokeScale();
  const base = makeShape({
    roughness: 1.2,
    bowing: 1,
    strokeWidth: 0,
    stroke: 'none',
    fill: PAPER,
    fillStyle: 'solid',
    ...extra,
  });
  const top = makeShape({
    roughness: 1.2,
    bowing: 1,
    strokeWidth: 2.5 * mult,
    stroke: INK,
    fill: colour,
    fillStyle: 'hachure',
    hachureGap: 5,
    fillWeight: 2,
    ...extra,
  });
  // keep parameter usage clean
  void rc;
  g.appendChild(base);
  g.appendChild(top);
  return g;
}

export function clearBoils(): void {
  activeBoils.clear();
  if (boilTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(boilTimer);
    boilTimer = null;
  }
}

export interface InteractiveStageOptions {
  ariaLabel: string;
  testId?: string;
  onActivate: () => void;
  signal?: AbortSignal;
}

/**
 * Makes an SVG stage prop directly clickable, keyboard-focusable (Tab + Enter/Space),
 * and visually reactive on hover/focus without disturbing parent translate() transforms.
 */
export function makeInteractive(el: SVGElement, opts: InteractiveStageOptions): SVGElement {
  el.classList.add('stage-interactive');
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', opts.ariaLabel);
  if (opts.testId) el.setAttribute('data-testid', opts.testId);

  if (!el.querySelector(':scope > .stage-interactive-inner')) {
    const inner = svgEl('g', { class: 'stage-interactive-inner' });
    while (el.firstChild) inner.appendChild(el.firstChild);
    el.appendChild(inner);
  }

  el.addEventListener('click', opts.onActivate, { signal: opts.signal });
  el.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        opts.onActivate();
      }
    },
    { signal: opts.signal },
  );
  return el;
}

export function disableInteractive(el: SVGElement | undefined): void {
  if (!el) return;
  el.classList.remove('stage-interactive');
  el.removeAttribute('tabindex');
  el.removeAttribute('role');
}
