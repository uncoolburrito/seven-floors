/** SVG stage root, layers, named objects, peep tracking, and coordinate scaling. */
import rough from 'roughjs';
import type { RoughSVG } from 'roughjs/bin/svg';
import type { CastKey } from '../config';
import { clearBoils, svgEl } from '../draw/sketch';
import type { PeepHandle } from '../draw/peep';

export class Stage {
  readonly svg: SVGSVGElement;
  readonly rc: RoughSVG;
  readonly linksLayer: SVGGElement;
  readonly propsLayer: SVGGElement;
  readonly peepsLayer: SVGGElement;
  readonly fxLayer: SVGGElement;

  private objects = new Map<string, Element>();
  private peeps = new Map<string, PeepHandle>();
  private castMap = new Map<CastKey, PeepHandle>();

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    this.svg.setAttribute('viewBox', '0 0 800 500');
    this.svg.dataset.testid = 'stage';
    this.svg.setAttribute('role', 'img');

    this.linksLayer = svgEl('g', { class: 'layer-links' });
    this.propsLayer = svgEl('g', { class: 'layer-props' });
    this.peepsLayer = svgEl('g', { class: 'layer-peeps' });
    this.fxLayer = svgEl('g', { class: 'layer-fx' });
    this.svg.append(this.linksLayer, this.propsLayer, this.peepsLayer, this.fxLayer);

    this.rc = rough.svg(this.svg);

    const handlePointer = (e: PointerEvent) => {
      const rect = this.svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const sx = ((e.clientX - rect.left) / rect.width) * 800;
      const sy = ((e.clientY - rect.top) / rect.height) * 500;
      for (const p of this.peeps.values()) p.lookAt(sx, sy);
    };

    this.svg.addEventListener('pointermove', handlePointer, { passive: true });
    this.svg.addEventListener('pointerdown', (e) => {
      handlePointer(e);
      const rect = this.svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const sx = ((e.clientX - rect.left) / rect.width) * 800;
      const sy = ((e.clientY - rect.top) / rect.height) * 500;
      // Find nearest peep within 40 stage units if event hit stage directly
      let best: PeepHandle | null = null;
      let bestDist = 40;
      for (const p of this.peeps.values()) {
        const pos = p.getXY();
        const d = Math.hypot(pos.x - sx, pos.y - 20 - sy);
        if (d <= bestDist) {
          bestDist = d;
          best = p;
        }
      }
      if (best && e.target === this.svg) best.react('hop');
    });
  }

  toStageCoords(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 400, y: 250 };
    return {
      x: ((clientX - rect.left) / rect.width) * 800,
      y: ((clientY - rect.top) / rect.height) * 500,
    };
  }

  setAriaLabel(text: string): void {
    this.svg.setAttribute('aria-label', text);
  }

  add(name: string, el: Element, layer: 'links' | 'props' | 'peeps' | 'fx' = 'props'): Element {
    this.remove(name);
    this.objects.set(name, el);
    const target =
      layer === 'links'
        ? this.linksLayer
        : layer === 'peeps'
          ? this.peepsLayer
          : layer === 'fx'
            ? this.fxLayer
            : this.propsLayer;
    target.appendChild(el);
    return el;
  }

  addPeep(name: string, peep: PeepHandle, castKey?: CastKey): PeepHandle {
    this.add(name, peep.g, 'peeps');
    this.peeps.set(name, peep);
    if (castKey) this.castMap.set(castKey, peep);
    return peep;
  }

  get(name: string): Element | undefined {
    return this.objects.get(name);
  }

  getPeep(name: string): PeepHandle | undefined {
    return this.peeps.get(name);
  }

  waveCast(castKey: CastKey): void {
    const p = this.castMap.get(castKey);
    p?.react('wave');
  }

  allPeeps(): PeepHandle[] {
    return [...this.peeps.values()];
  }

  remove(name: string): void {
    const existing = this.objects.get(name);
    if (existing) {
      existing.remove();
      this.objects.delete(name);
    }
    this.peeps.delete(name);
    for (const [k, p] of this.castMap) {
      if (!p.g.isConnected) this.castMap.delete(k);
    }
  }

  clear(): void {
    clearBoils();
    this.linksLayer.textContent = '';
    this.propsLayer.textContent = '';
    this.peepsLayer.textContent = '';
    this.fxLayer.textContent = '';
    this.objects.clear();
    this.peeps.clear();
    this.castMap.clear();
  }
}
