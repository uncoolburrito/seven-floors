/** The rail: the plate (kernel.plate()) and the building miniature (HANDOFF-v2 §3.3, §3.4, §4.7). */
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK, type FloorNum } from '../config';
import { getRough, sketch, svgEl } from '../draw/sketch';
import { plate } from '../sim/kernel';
import { v2ReducedMotion } from './config';
import type { FrameView } from './frame';
import type { World } from './types';
import { sayV2 } from './words';

export class RailView {
  private plateSvg: SVGSVGElement;
  private plateHelpings: SVGGElement | null = null;
  private plateLabel: HTMLSpanElement;
  private towerSvg: SVGSVGElement;
  private dotsSvg: SVGSVGElement;
  private towerLayers: SVGGElement;
  private dotsLayers: SVGGElement;

  constructor(
    frame: FrameView,
    onBuildingClick: () => void,
  ) {
    // Plate
    this.plateSvg = svgEl('svg', { viewBox: '0 0 132 96', 'aria-hidden': 'true' });
    const prc = getRough(this.plateSvg);
    this.plateSvg.appendChild(
      sketch(
        (seed) =>
          prc.ellipse(66, 78, 118, 24, {
            seed,
            roughness: 1.2,
            bowing: 1,
            strokeWidth: 2.5,
            stroke: INK,
            fill: PAPER,
            fillStyle: 'solid',
          }),
        { boil: !v2ReducedMotion() },
      ),
    );
    this.plateLabel = document.createElement('span');
    frame.plateEl.append(this.plateSvg, this.plateLabel);

    // Building (desktop tower + phone 7-dot row matching docs/frame-reference.html: seven 12px blocks, 3px apart)
    this.towerSvg = svgEl('svg', {
      class: 'big',
      viewBox: '0 0 120 160',
      role: 'img',
      'aria-label': 'The building: no floor finished yet.',
    });
    this.dotsSvg = svgEl('svg', {
      class: 'dots',
      viewBox: '0 0 108 20',
      'aria-hidden': 'true',
    });

    const trc = getRough(this.towerSvg);
    this.towerSvg.appendChild(
      sketch(
        (seed) => [
          trc.line(6, 150, 114, 150, { seed, roughness: 1.0, bowing: 0.8, strokeWidth: 2, stroke: INK }),
          trc.path('M20,24 L60,6 L100,24', {
            seed: seed + 1,
            roughness: 1.0,
            bowing: 0.8,
            strokeWidth: 1.5,
            stroke: SOFT_INK,
            strokeLineDash: [5, 5],
          }),
        ],
        { boil: !v2ReducedMotion() },
      ),
    );
    this.towerLayers = svgEl('g');
    this.dotsLayers = svgEl('g');
    this.towerSvg.appendChild(this.towerLayers);
    this.dotsSvg.appendChild(this.dotsLayers);

    frame.buildingEl.tabIndex = 0;
    frame.buildingEl.setAttribute('role', 'button');
    frame.buildingEl.setAttribute('aria-label', 'The building menu');
    frame.buildingEl.addEventListener('click', onBuildingClick);
    frame.buildingEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onBuildingClick();
      }
    });
    frame.buildingEl.append(this.towerSvg, this.dotsSvg);
  }

  sync(world: World, activeFloor: number): void {
    const val = plate({
      villagers: world.village.size,
      sacks: world.field.sacks,
      money: world.money,
      bank: world.bank.state === 'open',
    });
    this.setPlate(val, world.money || world.bank.state === 'open');
    this.setBuilding(world.floors, activeFloor);
  }

  setPlate(helpings: number, generalLabel = false): void {
    if (this.plateHelpings) {
      this.plateHelpings.remove();
      this.plateHelpings = null;
    }
    const prc = getRough(this.plateSvg);
    const fullAndPart = Math.ceil(helpings - 0.001);
    const g = sketch(
      (seed) => {
        const out: Element[] = [];
        for (let i = 0; i < fullAndPart; i++) {
          const part = Math.min(1, helpings - i);
          const cy = 70 - i * 15;
          const w = 22 + 54 * part;
          out.push(
            prc.ellipse(66, cy, w, 17, {
              seed: seed + i * 3,
              stroke: 'none',
              fill: PAPER,
              fillStyle: 'solid',
            }),
            prc.ellipse(66, cy, w, 17, {
              seed: seed + i * 3 + 1,
              roughness: 1.2,
              bowing: 1,
              strokeWidth: 2.5,
              stroke: INK,
              fill: FLOOR_COLOURS[1],
              fillStyle: 'hachure',
              hachureGap: 5,
              fillWeight: 2,
              hachureAngle: -41,
            }),
          );
        }
        return out;
      },
      { boil: !v2ReducedMotion() },
    );
    this.plateSvg.appendChild(g);
    this.plateHelpings = g;
    const x = helpings.toFixed(1);
    this.plateLabel.textContent = sayV2(generalLabel ? 'plate_x' : 'plate_food', { x });
  }

  setBuilding(builtFloors: readonly number[], activeFloor: number): void {
    this.towerLayers.textContent = '';
    this.dotsLayers.textContent = '';
    const trc = getRough(this.towerSvg);
    const drc = getRough(this.dotsSvg);
    const built = new Set(builtFloors);

    for (let f = 1; f <= 7; f++) {
      const fl = f as FloorNum;
      const isBuilt = built.has(f);
      const isCurrent = !isBuilt && f === activeFloor;
      const y = 150 - f * 18;

      const tg = svgEl('g', isCurrent && !v2ReducedMotion() ? { class: 'wobble' } : {});
      tg.appendChild(
        sketch(
          (seed) => {
            if (isBuilt) {
              return [
                trc.rectangle(26, y, 68, 18, { seed, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
                trc.rectangle(26, y, 68, 18, {
                  seed: seed + 1,
                  roughness: 1.0,
                  bowing: 0.8,
                  strokeWidth: 2,
                  stroke: INK,
                  fill: FLOOR_COLOURS[fl],
                  fillStyle: 'hachure',
                  hachureGap: 4,
                }),
              ];
            }
            if (isCurrent) {
              return trc.rectangle(26, y, 68, 18, {
                seed,
                roughness: 1.0,
                bowing: 0.8,
                strokeWidth: 2,
                stroke: INK,
                fill: PAPER,
                fillStyle: 'solid',
              });
            }
            return trc.rectangle(26, y, 68, 18, {
              seed,
              roughness: 1.0,
              bowing: 0.8,
              strokeWidth: 1.5,
              stroke: SOFT_INK,
              strokeLineDash: [5, 5],
            });
          },
          { boil: !v2ReducedMotion() },
        ),
      );
      this.towerLayers.appendChild(tg);

      // Seven 12 px blocks, 3 px apart inside 108x20 viewBox (exact match to docs/frame-reference.html).
      const dx = 3 + (f - 1) * 15;
      this.dotsLayers.appendChild(
        sketch(
          (seed) => {
            if (isBuilt) {
              return drc.rectangle(dx, 4, 12, 12, {
                seed,
                roughness: 1.0,
                bowing: 0.8,
                strokeWidth: 1.8,
                stroke: INK,
                fill: FLOOR_COLOURS[fl],
                fillStyle: 'hachure',
                hachureGap: 3,
              });
            }
            if (isCurrent) {
              return drc.rectangle(dx, 4, 12, 12, {
                seed,
                roughness: 1.0,
                bowing: 0.8,
                strokeWidth: 1.8,
                stroke: INK,
                fill: PAPER,
                fillStyle: 'solid',
              });
            }
            return drc.rectangle(dx, 4, 12, 12, {
              seed,
              roughness: 1.0,
              bowing: 0.8,
              strokeWidth: 1.4,
              stroke: SOFT_INK,
              strokeLineDash: [3, 3],
            });
          },
          { boil: !v2ReducedMotion() },
        ),
      );
    }

    const doneText =
      builtFloors.length === 0
        ? 'no floor finished yet'
        : `${builtFloors.length} of 7 floors finished`;
    this.towerSvg.setAttribute(
      'aria-label',
      activeFloor >= 1 && activeFloor <= 7
        ? `The building: ${doneText}. Floor ${activeFloor} is in progress.`
        : `The building: ${doneText}.`,
    );
  }
}
