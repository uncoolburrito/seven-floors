/** Sketched HTML button with a hand-drawn rough.js rectangle frame behind the label. */
import rough from 'roughjs';
import { INK, PAPER } from '../config';
import { sfx } from '../engine/sfx';
import { svgEl } from '../draw/sketch';

export interface SketchButtonOptions {
  label: string;
  testId?: string;
  className?: string;
  fill?: string;
  circled?: boolean;
  onClick?: () => void;
}

export function paintButtonFrame(
  svg: SVGSVGElement,
  w: number,
  h: number,
  fill: string,
  circled = false,
): void {
  svg.textContent = '';
  const width = Math.max(44, Math.round(w));
  const height = Math.max(44, Math.round(h));
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const rc = rough.svg(svg);
  svg.appendChild(
    rc.rectangle(3, 3, width - 6, height - 6, {
      roughness: 1.0,
      bowing: 0.8,
      strokeWidth: 2,
      stroke: INK,
      fill,
      fillStyle: 'solid',
      seed: 11,
    }),
  );
  if (circled) {
    svg.appendChild(
      rc.ellipse(width / 2, height / 2, width - 2, height + 2, {
        roughness: 1.3,
        bowing: 1.1,
        strokeWidth: 2.2,
        stroke: INK,
        seed: 29,
      }),
    );
  }
}

export function createSketchButton(opts: SketchButtonOptions): {
  el: HTMLButtonElement;
  setLabel(text: string): void;
  setCircled(on: boolean): void;
} {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `sketch-btn${opts.className ? ` ${opts.className}` : ''}`;
  if (opts.testId) btn.dataset.testid = opts.testId;

  const frame = svgEl('svg', { class: 'btn-frame', 'aria-hidden': 'true' });
  const span = document.createElement('span');
  span.textContent = opts.label;
  btn.append(frame, span);

  let isCircled = Boolean(opts.circled);
  const fill = opts.fill ?? PAPER;

  const redraw = () => {
    const rect = btn.getBoundingClientRect();
    paintButtonFrame(frame, rect.width || 160, rect.height || 46, fill, isCircled);
  };

  requestAnimationFrame(redraw);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(redraw);
    ro.observe(btn);
  }

  btn.addEventListener('click', () => {
    sfx.play('tap');
    opts.onClick?.();
  });

  return {
    el: btn,
    setLabel(text: string) {
      span.textContent = text;
      requestAnimationFrame(redraw);
    },
    setCircled(on: boolean) {
      isCircled = on;
      redraw();
    },
  };
}
