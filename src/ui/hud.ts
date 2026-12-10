/** Top bar (links, toast meter, sound toggle) and Bottom building chapter HUD. */
import rough from 'roughjs';
import { appPath, FLOOR_COLOURS, INK, LONG_READ_URL, PAPER, SOFT_INK, type FloorNum } from '../config';
import { words, type WordId } from '../content/words.en';
import { sfx } from '../engine/sfx';
import { store } from '../engine/store';
import { formatWord } from '../engine/words';
import { isReducedMotion, scaleMs } from '../engine/tween';
import { svgEl } from '../draw/sketch';

const FLOOR_TITLES: WordId[] = [
  'hud_floor_0',
  'hud_floor_1',
  'hud_floor_2',
  'hud_floor_3',
  'hud_floor_4',
  'hud_floor_5',
  'hud_floor_6',
  'hud_floor_7',
  'hud_floor_8',
  'hud_floor_9',
];

export class HudView {
  readonly topBar: HTMLElement;
  readonly bottomHud: HTMLElement;
  private toastSvg: SVGSVGElement;
  private toastLabel: HTMLSpanElement;
  private steamGroup: SVGGElement;
  private soundBtn: HTMLButtonElement;
  private buildingSvg: SVGSVGElement;
  private dotsWrap: HTMLDivElement;
  private tooltip: HTMLDivElement;
  private caption: HTMLDivElement;
  private currentChapter = 0;
  private prevFloors = 0;
  private onJump: (chapter: number) => void;

  constructor(onJumpChapter: (chapter: number) => void) {
    this.onJump = onJumpChapter;

    this.topBar = document.createElement('header');
    this.topBar.className = 'top-bar';

    const left = document.createElement('div');
    left.className = 'top-links';
    const notesLink = document.createElement('a');
    notesLink.className = 'plain-link';
    notesLink.href = appPath('notes');
    notesLink.textContent = words.hud_notes;
    left.appendChild(notesLink);

    let confirmingRestart = false;
    let resetTimer = 0;
    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'plain-btn';
    restartBtn.dataset.testid = 'restart-btn';
    restartBtn.textContent = words.ui_restart;
    restartBtn.addEventListener('click', () => {
      if (!confirmingRestart) {
        confirmingRestart = true;
        restartBtn.textContent = `${words.ui_restart}?`;
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          confirmingRestart = false;
          restartBtn.textContent = words.ui_restart;
        }, 3000);
        return;
      }
      confirmingRestart = false;
      window.clearTimeout(resetTimer);
      restartBtn.textContent = words.ui_restart;
      store.reset();
      onJumpChapter(0);
    });
    left.appendChild(restartBtn);

    if (LONG_READ_URL) {
      const longLink = document.createElement('a');
      longLink.className = 'plain-link';
      longLink.href = LONG_READ_URL;
      longLink.target = '_blank';
      longLink.rel = 'noopener noreferrer';
      longLink.textContent = words.hud_long;
      left.appendChild(longLink);
    }

    const right = document.createElement('div');
    right.className = 'top-right';

    const toastWrap = document.createElement('div');
    toastWrap.className = 'toast-hud';
    this.toastSvg = svgEl('svg', { width: 34, height: 34, viewBox: '0 0 60 60', 'aria-hidden': 'true' });
    this.steamGroup = svgEl('g');
    this.toastLabel = document.createElement('span');
    this.toastLabel.dataset.testid = 'toast-meter';
    toastWrap.append(this.toastSvg, this.toastLabel);

    this.soundBtn = document.createElement('button');
    this.soundBtn.type = 'button';
    this.soundBtn.className = 'plain-btn';
    this.soundBtn.dataset.testid = 'sound-toggle';
    this.soundBtn.addEventListener('click', () => {
      sfx.unlock();
      store.toggleSound();
      if (store.isSoundEnabled()) sfx.play('tap');
      this.render();
    });

    right.append(toastWrap, this.soundBtn);
    this.topBar.append(left, right);

    // Bottom Building HUD
    this.bottomHud = document.createElement('nav');
    this.bottomHud.className = 'building-hud';
    this.bottomHud.setAttribute('aria-label', words.c0_title);

    this.tooltip = document.createElement('div');
    this.tooltip.className = 'hud-tooltip';
    this.tooltip.dataset.testid = 'hud-tooltip';
    this.tooltip.setAttribute('role', 'status');
    this.tooltip.setAttribute('aria-hidden', 'true');

    this.buildingSvg = svgEl('svg', { class: 'hud-building-svg', viewBox: '0 0 240 112' });
    this.dotsWrap = document.createElement('div');
    this.dotsWrap.className = 'hud-dots';
    this.caption = document.createElement('div');
    this.caption.className = 'building-caption';

    this.bottomHud.append(this.tooltip, this.buildingSvg, this.dotsWrap, this.caption);

    this.prevFloors = store.getPlacedFloors().length;
    store.subscribe(() => this.render());
    this.render();
  }

  setChapter(chapter: number): void {
    this.currentChapter = chapter;
    this.render();
  }

  swayBuilding(): void {
    if (isReducedMotion() || typeof this.buildingSvg.animate !== 'function') return;
    this.buildingSvg.animate(
      [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-2deg)', offset: 0.25 },
        { transform: 'rotate(1.6deg)', offset: 0.6 },
        { transform: 'rotate(0deg)' },
      ],
      { duration: scaleMs(320), easing: 'ease-out' },
    );
  }

  private puffSteam(): void {
    if (isReducedMotion() || typeof this.steamGroup.animate !== 'function') return;
    this.steamGroup.animate(
      [
        { opacity: 0, transform: 'translateY(4px)' },
        { opacity: 0.9, transform: 'translateY(-3px)', offset: 0.4 },
        { opacity: 0, transform: 'translateY(-10px)' },
      ],
      { duration: scaleMs(750), easing: 'ease-out' },
    );
  }

  private renderToast(floorsPlaced: number): void {
    this.toastSvg.textContent = '';
    const rc = rough.svg(this.toastSvg);
    this.toastSvg.appendChild(
      rc.path('M 14 48 L 16 26 C 10 15 20 8 30 11 C 40 8 50 15 44 26 L 46 48 Z', {
        stroke: INK,
        strokeWidth: 2.2,
        fill: PAPER,
        fillStyle: 'solid',
        roughness: 1.1,
        seed: 4,
      }),
    );
    if (floorsPlaced > 0) {
      const gap = Math.max(3, 12 - floorsPlaced * 1.3);
      this.toastSvg.appendChild(
        rc.path('M 18 44 L 19 27 C 14 19 22 14 30 16 C 38 14 46 19 41 27 L 42 44 Z', {
          stroke: 'none',
          strokeWidth: 0,
          fill: SOFT_INK,
          fillStyle: 'cross-hatch',
          hachureGap: gap,
          fillWeight: 1.4,
          seed: 5,
        }),
      );
    }
    this.steamGroup.textContent = '';
    this.steamGroup.style.opacity = '0';
    this.steamGroup.appendChild(rc.path('M 24 8 Q 20 3 25 0', { stroke: SOFT_INK, strokeWidth: 1.6, seed: 8 }));
    this.steamGroup.appendChild(rc.path('M 35 8 Q 39 3 34 0', { stroke: SOFT_INK, strokeWidth: 1.6, seed: 9 }));
    this.toastSvg.appendChild(this.steamGroup);
    this.toastLabel.textContent = formatWord('hud_toast', { n: floorsPlaced });
  }

  private formatFloorLabel(ch: number): string {
    const raw = words[FLOOR_TITLES[ch] ?? 'hud_floor_0'];
    if (ch >= 1 && ch <= 7) {
      return `Floor ${ch}: ${raw.replace(/^\d+\.\s*/, '')}`;
    }
    return raw;
  }

  private showTooltip(ch: number, svgY?: number): void {
    const label = this.formatFloorLabel(ch);
    this.tooltip.textContent = label;
    const accent =
      ch >= 1 && ch <= 7
        ? ch === 3
          ? '#c99a18'
          : FLOOR_COLOURS[ch as FloorNum]
        : ch === 9
          ? FLOOR_COLOURS[7]
          : INK;
    this.tooltip.style.setProperty('--tip-accent', accent);
    if (typeof svgY === 'number') {
      const pxTop = 6 + (svgY / 112) * 122;
      this.tooltip.style.top = `${Math.round(pxTop)}px`;
      this.tooltip.dataset.mode = 'side';
    } else {
      this.tooltip.style.top = '';
      this.tooltip.dataset.mode = 'top';
    }
    this.tooltip.classList.add('is-visible');
    this.tooltip.setAttribute('aria-hidden', 'false');
  }

  private hideTooltip(): void {
    this.tooltip.classList.remove('is-visible');
    this.tooltip.setAttribute('aria-hidden', 'true');
  }

  private renderBuilding(placed: number[], furthest: number): void {
    this.buildingSvg.textContent = '';
    this.dotsWrap.textContent = '';
    this.hideTooltip();
    const rc = rough.svg(this.buildingSvg);

    const floorW = 68;
    const floorH = 10;
    const bx = 86;
    const baseBottom = 104;

    const wireFloorHit = (
      hit: Element,
      ch: number,
      centerY: number,
      label: string,
    ) => {
      hit.setAttribute('aria-label', label);
      hit.setAttribute('pointer-events', 'all');
      hit.addEventListener('click', () => this.onJump(ch));
      hit.addEventListener('keydown', (e: Event) => {
        const ke = e as KeyboardEvent;
        if (ke.key === 'Enter' || ke.key === ' ') {
          ke.preventDefault();
          this.onJump(ch);
        }
      });
      hit.addEventListener('pointerenter', () => this.showTooltip(ch, centerY));
      hit.addEventListener('pointerleave', () => this.hideTooltip());
      hit.addEventListener('focus', () => this.showTooltip(ch, centerY));
      hit.addEventListener('blur', () => this.hideTooltip());
    };

    // Lobby (ch 0) on the ground left of stairs
    const lobby = rc.rectangle(bx - 34, baseBottom - 10, 28, 10, {
      stroke: this.currentChapter === 0 ? INK : SOFT_INK,
      strokeWidth: 1.6,
      fill: PAPER,
      fillStyle: 'solid',
      seed: 1,
    });
    const lobbyHit = svgEl('rect', {
      x: bx - 38,
      y: baseBottom - 14,
      width: 36,
      height: 18,
      fill: 'transparent',
      role: 'button',
      tabindex: 0,
      style: 'cursor:pointer',
    });
    wireFloorHit(lobbyHit, 0, baseBottom - 5, this.formatFloorLabel(0));
    this.buildingSvg.append(lobby, lobbyHit);

    // Ground line
    this.buildingSvg.appendChild(rc.line(30, baseBottom, 210, baseBottom, { stroke: INK, strokeWidth: 1.6, seed: 2 }));

    // Floors 1..7 bottom-to-top with generous invisible hit targets
    for (let f = 1; f <= 7; f++) {
      const y = baseBottom - f * 12;
      const done = placed.includes(f);
      const reached = f <= furthest;
      const unlocked = done || reached;
      const isCur = f === this.currentChapter;
      const col = FLOOR_COLOURS[f as FloorNum];
      const box = rc.rectangle(bx, y, floorW, floorH, {
        stroke: done || isCur ? INK : SOFT_INK,
        strokeWidth: isCur ? 2.4 : 1.5,
        strokeLineDash: unlocked ? undefined : [3, 3],
        fill: done ? col : PAPER,
        fillStyle: done ? 'hachure' : 'solid',
        hachureGap: 3.5,
        roughness: isCur ? 1.5 : 0.9,
        seed: 10 + f,
      });
      if (unlocked) {
        const group = svgEl('g', { class: 'hud-floor-group' });
        const hit = svgEl('rect', {
          x: bx - 22,
          y: y - 1,
          width: floorW + 44,
          height: floorH + 2,
          fill: 'transparent',
          role: 'button',
          tabindex: 0,
          style: 'cursor:pointer',
        });
        wireFloorHit(hit, f, y + floorH / 2, this.formatFloorLabel(f));
        group.append(box, hit);
        this.buildingSvg.appendChild(group);
      } else {
        this.buildingSvg.appendChild(box);
      }
    }

    // Roof (ch 8) + Flag (ch 9)
    const roofY = baseBottom - 7 * 12;
    const roofDone = furthest >= 8;
    const roof = rc.polygon([[bx - 4, roofY], [bx + floorW / 2, roofY - 12], [bx + floorW + 4, roofY]], {
      stroke: roofDone ? INK : SOFT_INK,
      strokeWidth: this.currentChapter === 8 ? 2.4 : 1.5,
      strokeLineDash: roofDone ? undefined : [3, 3],
      fill: PAPER,
      fillStyle: 'solid',
      seed: 31,
    });
    this.buildingSvg.appendChild(roof);
    if (roofDone) {
      const roofHit = svgEl('rect', {
        x: bx - 8,
        y: roofY - 13,
        width: floorW + 16,
        height: 14,
        fill: 'transparent',
        role: 'button',
        tabindex: 0,
        style: 'cursor:pointer',
      });
      wireFloorHit(roofHit, 8, roofY - 6, this.formatFloorLabel(8));
      this.buildingSvg.appendChild(roofHit);
    }

    const flagX = bx + floorW / 2;
    const flagReached = furthest >= 9;
    const flag = rc.line(flagX, roofY - 12, flagX, roofY - 24, {
      stroke: flagReached ? INK : SOFT_INK,
      strokeWidth: 1.8,
      seed: 40,
    });
    const pennant = rc.polygon([[flagX, roofY - 24], [flagX + 12, roofY - 20], [flagX, roofY - 16]], {
      stroke: flagReached ? INK : SOFT_INK,
      strokeWidth: 1.4,
      fill: flagReached ? FLOOR_COLOURS[7] : PAPER,
      fillStyle: 'solid',
      seed: 41,
    });
    this.buildingSvg.append(flag, pennant);
    if (flagReached) {
      const flagHit = svgEl('rect', {
        x: flagX - 10,
        y: roofY - 26,
        width: 30,
        height: 16,
        fill: 'transparent',
        role: 'button',
        tabindex: 0,
        style: 'cursor:pointer',
      });
      wireFloorHit(flagHit, 9, roofY - 20, this.formatFloorLabel(9));
      this.buildingSvg.appendChild(flagHit);
    }

    // Compact dots bar (<600px)
    for (let ch = 0; ch <= 9; ch++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hud-floor-btn';
      b.textContent = ch === 0 ? '0' : ch === 8 ? 'R' : ch === 9 ? '★' : String(ch);
      const unlocked = ch <= furthest || (ch >= 1 && ch <= 7 && placed.includes(ch));
      b.disabled = !unlocked;
      if (unlocked) {
        const label = this.formatFloorLabel(ch);
        b.setAttribute('aria-label', label);
        b.addEventListener('pointerenter', () => this.showTooltip(ch));
        b.addEventListener('pointerleave', () => this.hideTooltip());
        b.addEventListener('focus', () => this.showTooltip(ch));
        b.addEventListener('blur', () => this.hideTooltip());
      } else {
        b.setAttribute('aria-label', ch >= 1 && ch <= 7 ? `Floor ${ch}` : String(ch));
      }
      if (ch === this.currentChapter) b.style.fontWeight = '700';
      if (ch >= 1 && ch <= 7 && placed.includes(ch)) {
        b.style.textDecoration = 'underline';
        b.style.textDecorationColor = FLOOR_COLOURS[ch as FloorNum];
        b.style.textDecorationThickness = '3px';
      }
      b.addEventListener('click', () => this.onJump(ch));
      this.dotsWrap.appendChild(b);
    }

    const capWord = FLOOR_TITLES[this.currentChapter] ?? 'hud_floor_0';
    this.caption.textContent = words[capWord];
  }

  render(): void {
    const placed = store.getPlacedFloors();
    const furthest = store.getFurthestChapter();
    this.soundBtn.textContent = words[store.isSoundEnabled() ? 'hud_sound_on' : 'hud_sound_off'];
    this.renderToast(placed.length);
    if (placed.length > this.prevFloors) {
      this.swayBuilding();
      this.puffSteam();
    }
    this.prevFloors = placed.length;
    this.renderBuilding(placed, furthest);
  }
}
