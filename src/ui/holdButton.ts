/** Hold-to-fill sketched button with pointer + keyboard hold support and pause on release. */
import { INK, PAPER } from '../config';
import { sfx } from '../engine/sfx';
import { scaleMs } from '../engine/tween';
import { svgEl } from '../draw/sketch';
import { paintButtonFrame } from './button';

export interface HoldButtonOptions {
  name: string;
  label: string;
  durationMs: number;
  onProgress: (p: number) => void;
  onDone: () => void;
}

export function createHoldButton(opts: HoldButtonOptions): {
  el: HTMLButtonElement;
  reset(): void;
  complete(): void;
} {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sketch-btn';
  btn.dataset.testid = `hold-${opts.name}`;

  const frame = svgEl('svg', { class: 'btn-frame', 'aria-hidden': 'true' });
  const bar = document.createElement('div');
  bar.className = 'hold-progress';
  const span = document.createElement('span');
  span.textContent = opts.label;
  btn.append(frame, bar, span);

  const redraw = () => {
    const r = btn.getBoundingClientRect();
    paintButtonFrame(frame, r.width || 220, r.height || 48, PAPER, false);
  };
  requestAnimationFrame(redraw);
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(redraw).observe(btn);
  }

  let progress = 0;
  let holding = false;
  let done = false;
  let rafId = 0;
  let lastT = 0;
  let holdStart = 0;

  const finish = () => {
    if (done) return;
    done = true;
    holding = false;
    progress = 1;
    bar.style.width = 'calc(100% - 8px)';
    opts.onProgress(1);
    sfx.play('ding');
    opts.onDone();
  };

  const tick = (now: number) => {
    if (!holding || done) return;
    const total = scaleMs(opts.durationMs);
    const dt = Math.max(0, now - lastT);
    lastT = now;
    progress = Math.max(0, Math.min(1, progress + dt / total));
    bar.style.width = `calc(${(progress * 100).toFixed(1)}% - 8px)`;
    opts.onProgress(progress);
    if (progress >= 1) {
      finish();
      return;
    }
    rafId = requestAnimationFrame(tick);
  };

  const startHold = () => {
    if (done || holding) return;
    holding = true;
    holdStart = performance.now();
    lastT = holdStart;
    sfx.play('tap');
    rafId = requestAnimationFrame(tick);
  };

  const stopHold = () => {
    if (!holding) return;
    holding = false;
    cancelAnimationFrame(rafId);
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      btn.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events without an active pointerId
    }
    startHold();
  });
  btn.addEventListener('pointerup', stopHold);
  btn.addEventListener('pointercancel', stopHold);
  window.addEventListener('pointerup', stopHold);
  window.addEventListener('pointercancel', stopHold);
  btn.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  });
  btn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') stopHold();
  });
  // Keep INK referenced for lint cleanliness
  void INK;

  return {
    el: btn,
    reset() {
      done = false;
      holding = false;
      cancelAnimationFrame(rafId);
      progress = 0;
      bar.style.width = '0%';
    },
    complete: finish,
  };
}
