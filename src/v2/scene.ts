/** Persistent single-SVG world scene with plot coordinates and eased camera viewBox pans (HANDOFF-v2 §3.2, §4.2). */
import { getRough, svgEl } from '../draw/sketch';
import type { RoughSVG } from 'roughjs/bin/svg';
import { V2_TIMINGS, v2Tween } from './config';
import type { FrameView, ViewState } from './frame';
import type { PlotId, Point, Shot } from './types';

export const PLOT_ORIGIN: Record<PlotId, Point> = {
  lot: { x: 0, y: 0 },
  field: { x: 1000, y: 0 },
  green: { x: 1000, y: 500 },
  market: { x: 2000, y: 500 },
};

export type SceneLayer = 'far' | 'mid' | 'near' | 'fx';

export class Scene {
  readonly rc: RoughSVG;
  readonly layers: Record<SceneLayer, SVGGElement>;
  private named = new Map<string, SVGElement>();
  private currentShot: Shot = { plot: 'lot', x: 500 };
  private viewListeners = new Set<(view: ViewState) => void>();

  constructor(private frame: FrameView) {
    this.rc = getRough(frame.stageSvg);
    this.layers = {
      far: svgEl('g', { 'data-layer': 'far' }),
      mid: svgEl('g', { 'data-layer': 'mid' }),
      near: svgEl('g', { 'data-layer': 'near' }),
      fx: svgEl('g', { 'data-layer': 'fx' }),
    };
    frame.stageSvg.append(this.layers.far, this.layers.mid, this.layers.near, this.layers.fx);
    frame.onLayout(() => this.applyShotImmediate(this.currentShot));
    this.applyShotImmediate(this.currentShot);
  }

  onViewChange(fn: (view: ViewState) => void): () => void {
    this.viewListeners.add(fn);
    return () => this.viewListeners.delete(fn);
  }

  plotWorld(plot: PlotId, localX: number, localY: number): Point {
    const o = PLOT_ORIGIN[plot];
    return { x: o.x + localX, y: o.y + localY };
  }

  add(name: string, el: SVGElement, layer: SceneLayer = 'mid'): void {
    this.remove(name);
    el.dataset.obj = name;
    this.layers[layer].appendChild(el);
    this.named.set(name, el);
  }

  get(name: string): SVGElement | undefined {
    return this.named.get(name);
  }

  remove(name: string): void {
    const old = this.named.get(name);
    if (old) {
      old.remove();
      this.named.delete(name);
    }
  }

  setAriaLabel(label: string): void {
    this.frame.stageSvg.setAttribute('aria-label', label);
  }

  private computeView(shot: Shot): ViewState {
    const { w, h } = this.frame.getStageSize();
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    const zoom = shot.zoom ?? 1;
    const vh = 500 * zoom;
    const vw = vh * (safeW / safeH);
    const origin = PLOT_ORIGIN[shot.plot];
    const focusX = origin.x + shot.x;
    const focusY = origin.y + (shot.y ?? 250);
    return {
      x0: focusX - vw / 2,
      y0: focusY - vh / 2,
      w: vw,
      h: vh,
      scale: safeH / vh,
    };
  }

  private pushView(view: ViewState): void {
    this.frame.setView(view);
    for (const fn of this.viewListeners) fn(view);
  }

  applyShotImmediate(shot: Shot): void {
    this.currentShot = shot;
    this.pushView(this.computeView(shot));
  }

  async moveTo(shot: Shot, animate = true, signal?: AbortSignal): Promise<void> {
    const from = this.frame.getView();
    this.currentShot = shot;
    const to = this.computeView(shot);
    if (
      !animate ||
      (Math.abs(from.x0 - to.x0) < 0.5 &&
        Math.abs(from.y0 - to.y0) < 0.5 &&
        Math.abs(from.w - to.w) < 0.5)
    ) {
      this.pushView(to);
      return;
    }
    await v2Tween(
      V2_TIMINGS.cameraMs,
      (t) => {
        this.pushView({
          x0: from.x0 + (to.x0 - from.x0) * t,
          y0: from.y0 + (to.y0 - from.y0) * t,
          w: from.w + (to.w - from.w) * t,
          h: from.h + (to.h - from.h) * t,
          scale: from.scale + (to.scale - from.scale) * t,
        });
      },
      { signal },
    );
  }
}
