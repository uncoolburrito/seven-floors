/** Live HTML targets, the ring (pulse/idle/group), nudge, and all five gestures (HANDOFF-v2 §4.3, §4.4). */
import { INK } from '../config';
import { getRough, sketch, svgEl } from '../draw/sketch';
import { getV2Flags, v2ReducedMotion } from './config';
import type { Gesture, LiveHandle, Point, Thing } from './types';

export interface OverlayHost {
  overlayEl: HTMLElement;
  worldToStage(wx: number, wy: number): { sx: number; sy: number };
  stageToWorld(clientX: number, clientY: number): { wx: number; wy: number };
  getScale(): number;
  getStageSize(): { w: number; h: number };
  onViewChange(fn: () => void): () => void;
}

interface PinEntry {
  node: HTMLElement;
  wx: number;
  wy: number;
  size?: number;
  box?: [number, number];
}

export interface DragOptions {
  to: Point;
  dropLabel: string;
  dropSize?: number;
  dropRadius?: number;
  onMove?(wx: number, wy: number): void;
  onSnap?(): void;
}

export interface TurnOptions {
  stops: number;
  initial?: number;
  valueText?(stop: number): string;
  onStop?(stop: number, dir: 1 | -1): void;
}

export interface CrankOptions {
  seconds: number;
  onProgress?(elapsed: number, angleDeg: number): void;
}

export interface HoldOptions {
  durationMs: number;
  onProgress?(progress: number): void;
}

function makeRingSvg(gesture: Gesture | 'group', w = 100, h = 100): SVGSVGElement {
  const svg = svgEl('svg', {
    class: 'ring',
    viewBox: `0 0 ${w} ${h}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const rc = getRough(svg);
  svg.appendChild(
    sketch(
      (seed) => {
        const items: Element[] = [
          gesture === 'group'
            ? rc.ellipse(w / 2, h / 2, w - 6, h - 4, {
                seed,
                roughness: 1.4,
                bowing: 1,
                strokeWidth: 2.6,
                stroke: INK,
                strokeLineDash: [9, 7],
              })
            : rc.circle(w / 2, h / 2, Math.min(w, h) - 8, {
                seed,
                roughness: 1.6,
                bowing: 1.2,
                strokeWidth: 3.2,
                stroke: INK,
                strokeLineDash: [9, 7],
              }),
        ];
        if (gesture === 'turn') {
          items.push(
            rc.path('M 76 18 A 38 38 0 0 1 88 52', { seed: seed + 2, roughness: 0.9, strokeWidth: 2.6, stroke: INK }),
            rc.line(88, 52, 81, 44, { seed: seed + 3, roughness: 0.8, strokeWidth: 2.6, stroke: INK }),
            rc.line(88, 52, 95, 45, { seed: seed + 4, roughness: 0.8, strokeWidth: 2.6, stroke: INK }),
          );
        } else if (gesture === 'crank') {
          items.push(
            rc.path('M 28 16 A 40 40 0 1 1 14 44', { seed: seed + 2, roughness: 0.9, strokeWidth: 2.5, stroke: INK }),
            rc.line(14, 44, 7, 36, { seed: seed + 3, roughness: 0.8, strokeWidth: 2.5, stroke: INK }),
            rc.line(14, 44, 23, 39, { seed: seed + 4, roughness: 0.8, strokeWidth: 2.5, stroke: INK }),
          );
        }
        return items;
      },
      { boil: !v2ReducedMotion() },
    ),
  );
  return svg;
}

export class LiveLayer {
  private pins = new Set<PinEntry>();
  private unsub: () => void;

  constructor(private host: OverlayHost) {
    this.unsub = host.onViewChange(() => this.placeAll());
  }

  private placeOne(p: PinEntry): void {
    const { sx, sy } = this.host.worldToStage(p.wx, p.wy);
    const scale = this.host.getScale();
    if (p.box) {
      p.node.style.left = `${sx}px`;
      p.node.style.top = `${sy}px`;
      p.node.style.width = `${p.box[0] * scale}px`;
      p.node.style.height = `${p.box[1] * scale}px`;
      return;
    }
    const side = Math.max(44, (p.size ?? 48) * scale);
    p.node.style.width = `${side}px`;
    p.node.style.height = `${side}px`;
    p.node.style.left = `${sx - side / 2}px`;
    p.node.style.top = `${sy - side / 2}px`;
  }

  private placeAll(): void {
    for (const p of this.pins) this.placeOne(p);
  }

  createTarget(
    thing: Thing,
    ariaLabel: string,
    group: string,
    gesture: Gesture = 'tap',
    optionValue = thing.id,
  ): LiveHandle {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'live';
    b.setAttribute('aria-label', ariaLabel);
    b.dataset.ringGroup = group;
    b.tabIndex = -1;
    b.setAttribute('aria-disabled', 'true');
    b.appendChild(makeRingSvg(gesture));
    this.host.overlayEl.appendChild(b);

    const entry: PinEntry = { node: b, wx: thing.x, wy: thing.y, size: thing.size };
    this.pins.add(entry);
    this.placeOne(entry);

    return {
      id: thing.id,
      optionValue,
      el: b,
      thing,
      setMode(mode) {
        if (mode) {
          b.dataset.live = mode;
          b.tabIndex = 0;
          b.removeAttribute('aria-disabled');
        } else {
          delete b.dataset.live;
          b.tabIndex = -1;
          b.setAttribute('aria-disabled', 'true');
        }
      },
      move: (wx: number, wy: number) => {
        entry.wx = wx;
        entry.wy = wy;
        thing.x = wx;
        thing.y = wy;
        this.placeOne(entry);
      },
      remove: () => {
        this.pins.delete(entry);
        b.remove();
      },
    };
  }

  createGroupRing(name: string, wx: number, wy: number, ww: number, wh: number): {
    el: HTMLSpanElement;
    setPulse(on: boolean): void;
    remove(): void;
  } {
    const span = document.createElement('span');
    span.className = 'group-ring';
    span.dataset.ring = name;
    span.setAttribute('aria-hidden', 'true');
    span.appendChild(makeRingSvg('group'));
    this.host.overlayEl.appendChild(span);

    const entry: PinEntry = { node: span, wx, wy, box: [ww, wh] };
    this.pins.add(entry);
    this.placeOne(entry);

    return {
      el: span,
      setPulse(on: boolean) {
        if (on) span.dataset.on = 'pulse';
        else delete span.dataset.on;
      },
      remove: () => {
        this.pins.delete(entry);
        span.remove();
      },
    };
  }

  /** Draws a dashed world-pinned guide line between two points for drag gestures. */
  createDragGuide(from: Point, to: Point): { update(cur: Point): void; remove(): void } {
    const svg = svgEl('svg', { class: 'drag-guide', 'aria-hidden': 'true' });
    svg.style.left = '0';
    svg.style.top = '0';
    svg.style.width = '100%';
    svg.style.height = '100%';
    const line = svgEl('line', {
      stroke: INK,
      'stroke-width': 2.2,
      'stroke-dasharray': '7 6',
      'stroke-linecap': 'round',
    });
    svg.appendChild(line);
    this.host.overlayEl.appendChild(svg);

    const sync = (cur: Point) => {
      const a = this.host.worldToStage(cur.x, cur.y);
      const b = this.host.worldToStage(to.x, to.y);
      line.setAttribute('x1', String(a.sx));
      line.setAttribute('y1', String(a.sy));
      line.setAttribute('x2', String(b.sx));
      line.setAttribute('y2', String(b.sy));
    };
    sync(from);
    const unsub = this.host.onViewChange(() => sync(from));
    return {
      update: sync,
      remove: () => {
        unsub();
        svg.remove();
      },
    };
  }

  nudge(): void {
    const nodes = this.host.overlayEl.querySelectorAll<HTMLElement>(
      '.live[data-live="pulse"]:not(.grouped), .group-ring[data-on="pulse"]',
    );
    nodes.forEach((n) => {
      n.classList.remove('nudge');
      void n.offsetWidth;
      n.classList.add('nudge');
    });
  }

  /** Wait for a single tap gesture. */
  waitTap(handle: LiveHandle, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException('Beat aborted', 'AbortError'));
        return;
      }
      const finish = () => {
        cleanup();
        resolve();
      };
      const onKey = (ev: KeyboardEvent) => {
        if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) {
          ev.preventDefault();
          ev.stopPropagation();
          finish();
        }
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('Beat aborted', 'AbortError'));
      };
      const cleanup = () => {
        handle.el.removeEventListener('click', finish);
        handle.el.removeEventListener('keydown', onKey);
        signal.removeEventListener('abort', onAbort);
      };
      handle.el.addEventListener('click', finish);
      handle.el.addEventListener('keydown', onKey);
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  /** Wait for a hold gesture (pointer or Space/Enter), drawing a progress arc on the ring. */
  waitHold(handle: LiveHandle, opts: HoldOptions, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException('Beat aborted', 'AbortError'));
        return;
      }
      const arcSvg = svgEl('svg', { class: 'hold-arc-svg', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
      const r = 46;
      const circ = 2 * Math.PI * r;
      const arc = svgEl('circle', {
        cx: 50,
        cy: 50,
        r,
        fill: 'none',
        stroke: INK,
        'stroke-width': 5,
        'stroke-dasharray': circ,
        'stroke-dashoffset': circ,
        'stroke-linecap': 'round',
        transform: 'rotate(-90 50 50)',
      });
      arcSvg.appendChild(arc);
      handle.el.appendChild(arcSvg);

      let progress = 0;
      let holding = false;
      let rafId = 0;
      let prev = 0;
      let finished = false;
      const total = getV2Flags().fast ? Math.max(80, opts.durationMs / 10) : opts.durationMs;

      const setP = (p: number) => {
        progress = Math.max(0, Math.min(1, p));
        arc.setAttribute('stroke-dashoffset', String(circ * (1 - progress)));
        opts.onProgress?.(progress);
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        setP(1);
        cleanup();
        resolve();
      };

      const tick = (now: number) => {
        if (!holding || finished) return;
        const dt = Math.min(120, Math.max(0, now - prev));
        prev = now;
        setP(progress + dt / total);
        if (progress >= 1) {
          finish();
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      const start = (ev?: Event) => {
        ev?.preventDefault();
        if (holding || finished) return;
        holding = true;
        prev = performance.now();
        rafId = requestAnimationFrame(tick);
      };
      const stop = () => {
        holding = false;
        cancelAnimationFrame(rafId);
      };
      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === ' ' || ev.key === 'Enter') {
          ev.preventDefault();
          ev.stopPropagation();
          if (!ev.repeat) start();
        }
      };
      const onKeyUp = (ev: KeyboardEvent) => {
        if (ev.key === ' ' || ev.key === 'Enter') {
          ev.preventDefault();
          ev.stopPropagation();
          stop();
        }
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('Beat aborted', 'AbortError'));
      };
      const cleanup = () => {
        stop();
        arcSvg.remove();
        handle.el.removeEventListener('pointerdown', start);
        window.removeEventListener('pointerup', stop);
        window.removeEventListener('pointercancel', stop);
        handle.el.removeEventListener('keydown', onKeyDown);
        handle.el.removeEventListener('keyup', onKeyUp);
        handle.el.removeEventListener('blur', stop);
        signal.removeEventListener('abort', onAbort);
      };

      handle.el.addEventListener('pointerdown', start);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
      handle.el.addEventListener('keydown', onKeyDown);
      handle.el.addEventListener('keyup', onKeyUp);
      handle.el.addEventListener('blur', stop);
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  /** Wait for a drag-to gesture (drag pointer, tap-then-tap, or Enter/Space straight there). */
  waitDrag(handle: LiveHandle, opts: DragOptions, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException('Beat aborted', 'AbortError'));
        return;
      }
      const startPt: Point = { x: handle.thing.x, y: handle.thing.y };
      const guide = this.createDragGuide(startPt, opts.to);
      const dropThing: Thing = { id: `${handle.id}_drop`, x: opts.to.x, y: opts.to.y, size: opts.dropSize ?? 48 };
      const dropHandle = this.createTarget(dropThing, opts.dropLabel, `${handle.id}_drop`, 'tap');
      dropHandle.setMode('idle');

      let dragging = false;
      let moved = false;
      let armed = false;
      let done = false;
      const radius = opts.dropRadius ?? 56;

      const complete = () => {
        if (done) return;
        done = true;
        handle.move(opts.to.x, opts.to.y);
        opts.onSnap?.();
        cleanup();
        resolve();
      };

      const onDown = (ev: PointerEvent) => {
        ev.preventDefault();
        dragging = true;
        moved = false;
        try {
          handle.el.setPointerCapture(ev.pointerId);
        } catch {
          // Ignore synthetic pointer ids
        }
      };
      const onMove = (ev: PointerEvent) => {
        if (!dragging) return;
        const { wx, wy } = this.host.stageToWorld(ev.clientX, ev.clientY);
        if (Math.hypot(wx - startPt.x, wy - startPt.y) > 8) moved = true;
        handle.move(wx, wy);
        guide.update({ x: wx, y: wy });
        opts.onMove?.(wx, wy);
      };
      const onUp = (ev: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        const { wx, wy } = this.host.stageToWorld(ev.clientX, ev.clientY);
        if (!moved) {
          // Tap-then-tap: arm the drop zone as the pulsing target.
          armed = true;
          handle.move(startPt.x, startPt.y);
          guide.update(startPt);
          dropHandle.setMode('pulse');
          return;
        }
        if (Math.hypot(wx - opts.to.x, wy - opts.to.y) <= radius) {
          complete();
        } else {
          handle.move(startPt.x, startPt.y);
          guide.update(startPt);
          opts.onMove?.(startPt.x, startPt.y);
        }
      };
      const onDropClick = () => {
        if (armed) complete();
      };
      const onKey = (ev: KeyboardEvent) => {
        if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) {
          ev.preventDefault();
          ev.stopPropagation();
          complete();
        }
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('Beat aborted', 'AbortError'));
      };
      const cleanup = () => {
        guide.remove();
        dropHandle.remove();
        handle.el.removeEventListener('pointerdown', onDown);
        handle.el.removeEventListener('pointermove', onMove);
        handle.el.removeEventListener('pointerup', onUp);
        handle.el.removeEventListener('pointercancel', onUp);
        handle.el.removeEventListener('keydown', onKey);
        dropHandle.el.removeEventListener('click', onDropClick);
        signal.removeEventListener('abort', onAbort);
      };

      handle.el.addEventListener('pointerdown', onDown);
      handle.el.addEventListener('pointermove', onMove);
      handle.el.addEventListener('pointerup', onUp);
      handle.el.addEventListener('pointercancel', onUp);
      handle.el.addEventListener('keydown', onKey);
      dropHandle.el.addEventListener('click', onDropClick);
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  /**
   * Bind a turn control (`role="slider"`): click for one stop, drag circularly, or arrow keys.
   * Returns a detach function so it can stay playable (`idle`) after a beat resolves.
   */
  bindTurn(handle: LiveHandle, opts: TurnOptions, onAdvance?: (stop: number) => void): {
    getStop(): number;
    setStop(stop: number): void;
    detach(): void;
  } {
    let stop = opts.initial ?? 0;
    let lastDir: 1 | -1 = 1;
    let drag: { angle: number; turned: boolean } | null = null;
    const maxStop = Math.max(1, opts.stops - 1);

    handle.el.setAttribute('role', 'slider');
    handle.el.setAttribute('aria-valuemin', '0');
    handle.el.setAttribute('aria-valuemax', String(maxStop));
    const syncAria = () => {
      handle.el.setAttribute('aria-valuenow', String(stop));
      if (opts.valueText) handle.el.setAttribute('aria-valuetext', opts.valueText(stop));
    };
    syncAria();

    const step = (dir: 1 | -1) => {
      const next = Math.min(maxStop, Math.max(0, stop + dir));
      if (next === stop) return;
      stop = next;
      lastDir = dir;
      syncAria();
      opts.onStop?.(stop, dir);
      onAdvance?.(stop);
    };

    const suggested = (): 1 | -1 => (stop === maxStop ? -1 : stop === 0 ? 1 : lastDir);
    const angleOf = (ev: PointerEvent): number => {
      const r = handle.el.getBoundingClientRect();
      return (Math.atan2(ev.clientY - (r.top + r.height / 2), ev.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    };

    const onDown = (ev: PointerEvent) => {
      if (!handle.el.dataset.live) return;
      ev.preventDefault();
      try {
        handle.el.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore synthetic ids
      }
      drag = { angle: angleOf(ev), turned: false };
    };
    const onMove = (ev: PointerEvent) => {
      if (!drag) return;
      let delta = angleOf(ev) - drag.angle;
      if (delta > 180) delta -= 360;
      else if (delta < -180) delta += 360;
      if (Math.abs(delta) < 40) return;
      drag.angle = angleOf(ev);
      drag.turned = true;
      step(delta > 0 ? 1 : -1);
    };
    const onUp = () => {
      if (drag && !drag.turned) step(suggested());
      drag = null;
    };
    const onKey = (ev: KeyboardEvent) => {
      if (!handle.el.dataset.live) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        ev.stopPropagation();
        step(1);
      } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        ev.stopPropagation();
        step(-1);
      } else if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) {
        ev.preventDefault();
        ev.stopPropagation();
        step(suggested());
      }
    };

    handle.el.addEventListener('pointerdown', onDown);
    handle.el.addEventListener('pointermove', onMove);
    handle.el.addEventListener('pointerup', onUp);
    handle.el.addEventListener('pointercancel', () => {
      drag = null;
    });
    handle.el.addEventListener('keydown', onKey);

    return {
      getStop: () => stop,
      setStop: (n: number) => {
        stop = Math.min(maxStop, Math.max(0, n));
        syncAria();
      },
      detach: () => {
        handle.el.removeEventListener('pointerdown', onDown);
        handle.el.removeEventListener('pointermove', onMove);
        handle.el.removeEventListener('pointerup', onUp);
        handle.el.removeEventListener('keydown', onKey);
      },
    };
  }

  /**
   * Bind a real-time crank: circling pointer OR holding Space/Enter/pointer counts real
   * elapsed seconds (x10 under ?fast). Idle time never counts.
   */
  bindCrank(handle: LiveHandle, opts: CrankOptions): {
    reset(): void;
    detach(): void;
  } {
    let elapsed = 0;
    let angleDeg = 0;
    let dragging = false;
    let lastAngle = 0;
    let lastMoveAt = 0;
    let holding = false;
    let rafId = 0;
    let prevTick = 0;

    const add = (dtSec: number, degDelta: number) => {
      const mult = getV2Flags().fast ? 10 : 1;
      elapsed += Math.max(0, dtSec) * mult;
      angleDeg = (angleDeg + degDelta) % 360;
      opts.onProgress?.(Math.min(opts.seconds, elapsed), angleDeg);
    };

    const angleOf = (ev: PointerEvent): number => {
      const r = handle.el.getBoundingClientRect();
      return Math.atan2(ev.clientY - (r.top + r.height / 2), ev.clientX - (r.left + r.width / 2));
    };

    const tick = (now: number) => {
      if (!holding) return;
      const dt = Math.min(0.15, Math.max(0, (now - prevTick) / 1000));
      prevTick = now;
      add(dt, dt * 360);
      rafId = requestAnimationFrame(tick);
    };

    const startHold = () => {
      if (holding) return;
      holding = true;
      prevTick = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    const stopHold = () => {
      holding = false;
      cancelAnimationFrame(rafId);
    };

    const onDown = (ev: PointerEvent) => {
      if (!handle.el.dataset.live) return;
      ev.preventDefault();
      try {
        handle.el.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore synthetic ids
      }
      dragging = true;
      lastAngle = angleOf(ev);
      lastMoveAt = performance.now();
    };
    const onMove = (ev: PointerEvent) => {
      if (!dragging) return;
      const cur = angleOf(ev);
      let diff = cur - lastAngle;
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      lastAngle = cur;
      const now = performance.now();
      const dt = Math.min(0.15, Math.max(0, (now - lastMoveAt) / 1000));
      lastMoveAt = now;
      if (Math.abs(diff) > 0.01) add(dt, (diff * 180) / Math.PI);
    };
    const onUp = () => {
      dragging = false;
      stopHold();
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (!handle.el.dataset.live) return;
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        if (!ev.repeat) startHold();
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        stopHold();
      }
    };

    handle.el.addEventListener('pointerdown', onDown);
    handle.el.addEventListener('pointermove', onMove);
    handle.el.addEventListener('pointerup', onUp);
    handle.el.addEventListener('pointercancel', onUp);
    handle.el.addEventListener('keydown', onKeyDown);
    handle.el.addEventListener('keyup', onKeyUp);
    handle.el.addEventListener('blur', stopHold);

    return {
      reset: () => {
        elapsed = 0;
        angleDeg = 0;
        opts.onProgress?.(0, 0);
      },
      detach: () => {
        stopHold();
        handle.el.removeEventListener('pointerdown', onDown);
        handle.el.removeEventListener('pointermove', onMove);
        handle.el.removeEventListener('pointerup', onUp);
        handle.el.removeEventListener('pointercancel', onUp);
        handle.el.removeEventListener('keydown', onKeyDown);
        handle.el.removeEventListener('keyup', onKeyUp);
        handle.el.removeEventListener('blur', stopHold);
      },
    };
  }

  /**
   * Wait for one option in a choice. Arrow keys move focus between options as well as Tab
   * (so Safari / WebKit keyboard users never get stuck).
   */
  waitChoice(options: readonly LiveHandle[], signal: AbortSignal): Promise<LiveHandle> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException('Beat aborted', 'AbortError'));
        return;
      }
      const cleanups: Array<() => void> = [];
      const done = (picked: LiveHandle) => {
        cleanups.forEach((fn) => fn());
        resolve(picked);
      };

      options.forEach((opt, idx) => {
        const onClick = () => done(opt);
        const onKey = (ev: KeyboardEvent) => {
          if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
            ev.preventDefault();
            ev.stopPropagation();
            const next = options[(idx + 1) % options.length]!;
            next.el.focus({ preventScroll: true });
          } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
            ev.preventDefault();
            ev.stopPropagation();
            const prev = options[(idx - 1 + options.length) % options.length]!;
            prev.el.focus({ preventScroll: true });
          } else if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) {
            ev.preventDefault();
            ev.stopPropagation();
            done(opt);
          }
        };
        opt.el.addEventListener('click', onClick);
        opt.el.addEventListener('keydown', onKey);
        cleanups.push(() => {
          opt.el.removeEventListener('click', onClick);
          opt.el.removeEventListener('keydown', onKey);
        });
      });

      const onAbort = () => {
        cleanups.forEach((fn) => fn());
        reject(new DOMException('Beat aborted', 'AbortError'));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      cleanups.push(() => signal.removeEventListener('abort', onAbort));
    });
  }

  destroy(): void {
    this.unsub();
  }
}
