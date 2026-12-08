/** Discrete drawn slider backed by <input type="range"> for keyboard & screen readers. */
import rough from 'roughjs';
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK, type FloorNum } from '../config';
import { sfx } from '../engine/sfx';
import { svgEl } from '../draw/sketch';

export interface DialStop<T = number> {
  value: T;
  label: string;
}

export interface DialOptions<T = number> {
  name: string;
  labelText: string;
  stops: DialStop<T>[];
  initialIndex?: number;
  floor?: FloorNum;
  onChange: (stop: DialStop<T>, index: number, visitedAllLast: boolean) => void;
}

export interface DialHandle<T = number> {
  el: HTMLDivElement;
  setLabel(text: string): void;
  setIndex(index: number, silent?: boolean): void;
  getIndex(): number;
  getStop(): DialStop<T>;
}

export function createDial<T = number>(opts: DialOptions<T>): DialHandle<T> {
  const wrap = document.createElement('div');
  wrap.className = 'dial-control';

  const header = document.createElement('div');
  header.className = 'dial-header';
  const labelEl = document.createElement('label');
  labelEl.textContent = opts.labelText;
  const readoutEl = document.createElement('span');
  readoutEl.className = 'readout';
  header.append(labelEl, readoutEl);

  const trackWrap = document.createElement('div');
  trackWrap.className = 'dial-track-wrap';
  const trackSvg = svgEl('svg', { class: 'dial-track-svg', 'aria-hidden': 'true' });

  const input = document.createElement('input');
  input.type = 'range';
  input.className = 'dial-input';
  input.dataset.testid = `dial-${opts.name}`;
  input.min = '0';
  input.max = String(Math.max(0, opts.stops.length - 1));
  input.step = '1';
  const initIdx = Math.min(Math.max(0, opts.initialIndex ?? 0), opts.stops.length - 1);
  input.value = String(initIdx);
  labelEl.htmlFor = `dial-input-${opts.name}-${Math.random().toString(36).slice(2, 6)}`;
  input.id = labelEl.htmlFor;

  trackWrap.append(trackSvg, input);
  wrap.append(header, trackWrap);

  let curIndex = initIdx;
  const visited = new Set<number>([curIndex]);
  const accent = opts.floor ? FLOOR_COLOURS[opts.floor] : PAPER;

  const paintTrack = () => {
    const rect = trackWrap.getBoundingClientRect();
    const w = Math.max(180, Math.round(rect.width || 320));
    const h = 44;
    trackSvg.textContent = '';
    trackSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const rc = rough.svg(trackSvg);
    const pad = 18;
    const span = w - pad * 2;
    const maxIdx = Math.max(1, opts.stops.length - 1);

    trackSvg.appendChild(
      rc.line(pad, h / 2, w - pad, h / 2, { stroke: INK, strokeWidth: 3, roughness: 0.9, seed: 3 }),
    );
    opts.stops.forEach((_, idx) => {
      const x = pad + (span * idx) / maxIdx;
      trackSvg.appendChild(
        rc.line(x, h / 2 - 7, x, h / 2 + 7, { stroke: SOFT_INK, strokeWidth: 2, roughness: 0.6, seed: 10 + idx }),
      );
    });
    const knobX = pad + (span * curIndex) / maxIdx;
    trackSvg.appendChild(
      rc.circle(knobX, h / 2, 24, {
        stroke: INK,
        strokeWidth: 2.5,
        fill: accent,
        fillStyle: accent === PAPER ? 'solid' : 'hachure',
        hachureGap: 3,
        roughness: 1.1,
        seed: 7,
      }),
    );
  };

  const sync = (silent: boolean) => {
    const stop = opts.stops[curIndex]!;
    readoutEl.textContent = stop.label;
    input.setAttribute('aria-valuetext', stop.label);
    visited.add(curIndex);
    paintTrack();
    if (!silent) {
      sfx.play('tick', 0.9 + curIndex * 0.06);
      const visitedLast = curIndex === opts.stops.length - 1;
      opts.onChange(stop, curIndex, visitedLast);
    }
  };

  input.addEventListener('input', () => {
    curIndex = Number(input.value);
    sync(false);
  });

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(paintTrack);
    ro.observe(trackWrap);
  }
  sync(true);
  requestAnimationFrame(paintTrack);

  return {
    el: wrap,
    setLabel(text: string) {
      labelEl.textContent = text;
    },
    setIndex(index: number, silent = false) {
      curIndex = Math.min(Math.max(0, index), opts.stops.length - 1);
      input.value = String(curIndex);
      sync(silent);
    },
    getIndex: () => curIndex,
    getStop: () => opts.stops[curIndex]!,
  };
}
