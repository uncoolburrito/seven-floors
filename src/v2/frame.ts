/** Fixed v2 frame layout: header bar, caption slot, stage, rail, dock (HANDOFF-v2 §4.1, §4.6). */
import { appPath, INK, PAPER } from '../config';
import { getRough, sketch, svgEl } from '../draw/sketch';
import { v2ReducedMotion } from './config';
import type { WordId } from './content/words.en';
import { renderV2Words, sayV2 } from './words';

export interface ViewState {
  x0: number;
  y0: number;
  w: number;
  h: number;
  scale: number;
}

export interface FrameHandlers {
  onRestart(): void;
  onToggleSound(): void;
  onBack(): void;
  onContinue(): void;
  onDockEmptyClick(): void;
}

export class FrameView {
  readonly root: HTMLDivElement;
  readonly header: HTMLElement;
  readonly captionEl: HTMLParagraphElement;
  readonly stageEl: HTMLDivElement;
  readonly stageSvg: SVGSVGElement;
  readonly overlayEl: HTMLDivElement;
  readonly railEl: HTMLElement;
  readonly plateEl: HTMLDivElement;
  readonly buildingEl: HTMLDivElement;
  readonly dockEl: HTMLElement;
  readonly backBtn: HTMLButtonElement;
  readonly continueBtn: HTMLButtonElement;
  readonly continueLabel: HTMLSpanElement;
  readonly hintEl: HTMLSpanElement;
  readonly soundBtn: HTMLButtonElement;
  readonly restartBtn: HTMLButtonElement;
  readonly midEl: HTMLSpanElement;

  private layoutListeners = new Set<(w: number, h: number, tall: boolean) => void>();
  private currentView: ViewState = { x0: 100, y0: 0, w: 800, h: 500, scale: 1 };
  private contArt: SVGSVGElement | null = null;
  private resizeHandler: () => void;

  constructor(mount: HTMLElement, handlers: FrameHandlers) {
    if (v2ReducedMotion()) {
      document.documentElement.classList.add('still');
    }

    this.root = document.createElement('div');
    this.root.className = 'frame';
    this.root.dataset.layout = 'wide';

    // Top bar (<header>)
    this.header = document.createElement('header');
    this.header.className = 'bar';
    const left = document.createElement('span');
    const notesLink = document.createElement('a');
    notesLink.href = appPath('notes');
    notesLink.textContent = sayV2('ui_notes');
    const sep = document.createElement('span');
    sep.className = 'sep';
    sep.textContent = '·';
    this.restartBtn = document.createElement('button');
    this.restartBtn.type = 'button';
    this.restartBtn.textContent = sayV2('ui_restart');
    this.restartBtn.addEventListener('click', handlers.onRestart);
    left.append(notesLink, sep, this.restartBtn);

    this.midEl = document.createElement('span');
    this.midEl.className = 'mid';

    const right = document.createElement('span');
    this.soundBtn = document.createElement('button');
    this.soundBtn.type = 'button';
    this.soundBtn.textContent = sayV2('ui_sound_on');
    this.soundBtn.addEventListener('click', handlers.onToggleSound);
    right.appendChild(this.soundBtn);
    this.header.append(left, this.midEl, right);

    // Caption slot (fixed height)
    this.captionEl = document.createElement('p');
    this.captionEl.className = 'caption';
    this.captionEl.dataset.testid = 'caption';
    this.captionEl.setAttribute('aria-live', 'polite');

    // Middle: stage + rail
    const middle = document.createElement('div');
    middle.className = 'middle';

    this.stageEl = document.createElement('div');
    this.stageEl.className = 'stage';
    this.stageEl.dataset.testid = 'stage';
    this.stageEl.tabIndex = -1;

    this.stageSvg = svgEl('svg', { role: 'img', 'aria-label': sayV2('meta_title') });
    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'overlay';
    this.stageEl.append(this.stageSvg, this.overlayEl);

    this.railEl = document.createElement('aside');
    this.railEl.className = 'rail';
    this.railEl.dataset.testid = 'rail';

    this.plateEl = document.createElement('div');
    this.plateEl.className = 'plate';
    this.plateEl.dataset.testid = 'plate';

    this.buildingEl = document.createElement('div');
    this.buildingEl.className = 'building';
    this.buildingEl.dataset.testid = 'building';
    this.railEl.append(this.plateEl, this.buildingEl);

    middle.append(this.stageEl, this.railEl);

    // Dock
    this.dockEl = document.createElement('footer');
    this.dockEl.className = 'dock';
    this.dockEl.dataset.testid = 'dock';

    this.backBtn = document.createElement('button');
    this.backBtn.type = 'button';
    this.backBtn.className = 'back';
    this.backBtn.setAttribute('aria-label', sayV2('ui_back'));
    this.backBtn.setAttribute('aria-disabled', 'true');
    const backArt = svgEl('svg', { viewBox: '0 0 44 44', 'aria-hidden': 'true' });
    const brc = getRough(backArt);
    backArt.appendChild(
      sketch(
        (seed) => [
          brc.line(12, 22, 33, 22, { seed, roughness: 1.0, bowing: 0.8, strokeWidth: 2, stroke: INK }),
          brc.line(12, 22, 21, 13, { seed: seed + 1, roughness: 1.0, bowing: 0.8, strokeWidth: 2, stroke: INK }),
          brc.line(12, 22, 21, 31, { seed: seed + 2, roughness: 1.0, bowing: 0.8, strokeWidth: 2, stroke: INK }),
        ],
        { boil: !v2ReducedMotion() },
      ),
    );
    this.backBtn.appendChild(backArt);
    this.backBtn.addEventListener('click', () => {
      if (this.backBtn.getAttribute('aria-disabled') !== 'true') handlers.onBack();
    });

    this.continueBtn = document.createElement('button');
    this.continueBtn.type = 'button';
    this.continueBtn.className = 'btn';
    this.continueBtn.dataset.testid = 'continue';
    this.continueBtn.hidden = true;
    this.continueLabel = document.createElement('span');
    this.continueBtn.appendChild(this.continueLabel);
    this.continueBtn.addEventListener('click', handlers.onContinue);

    this.hintEl = document.createElement('span');
    this.hintEl.className = 'hint';
    this.hintEl.hidden = true;
    this.hintEl.textContent = sayV2('ui_space');

    this.dockEl.append(this.backBtn, this.continueBtn, this.hintEl);
    this.dockEl.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement | null;
      if (this.continueBtn.hidden && !target?.closest('.back')) {
        handlers.onDockEmptyClick();
      }
    });

    this.root.append(this.header, this.captionEl, middle, this.dockEl);
    mount.textContent = '';
    mount.appendChild(this.root);

    this.resizeHandler = () => this.layout();
    window.addEventListener('resize', this.resizeHandler);
    this.layout();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => this.layout());
    }
  }

  onLayout(fn: (w: number, h: number, tall: boolean) => void): () => void {
    this.layoutListeners.add(fn);
    return () => this.layoutListeners.delete(fn);
  }

  getStageSize(): { w: number; h: number } {
    return { w: this.stageEl.clientWidth, h: this.stageEl.clientHeight };
  }

  getView(): ViewState {
    return this.currentView;
  }

  setView(view: ViewState): void {
    this.currentView = view;
    this.stageSvg.setAttribute('viewBox', `${view.x0} ${view.y0} ${view.w} ${view.h}`);
  }

  worldToStage(wx: number, wy: number): { sx: number; sy: number } {
    return {
      sx: (wx - this.currentView.x0) * this.currentView.scale,
      sy: (wy - this.currentView.y0) * this.currentView.scale,
    };
  }

  stageToWorld(clientX: number, clientY: number): { wx: number; wy: number } {
    const m = this.stageSvg.getScreenCTM();
    if (!m) return { wx: 0, wy: 0 };
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { wx: pt.x, wy: pt.y };
  }

  layout(): void {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const tall = W < 760 || W / H < 1;
    this.root.dataset.layout = tall ? 'tall' : 'wide';

    let w: number;
    let h: number;
    if (tall) {
      w = W - 20;
      const room = H - 32 - 120 - 6 - 6 - 64 - 6;
      h = room - 44;
      if (w / h < 0.8) h = w / 0.8;
      if (w / h > 2) w = h * 2;
      const railH = Math.min(150, Math.max(44, room - h));
      this.root.dataset.rail = railH >= 140 ? 'big' : 'row';
      document.documentElement.style.setProperty('--rail-h', `${Math.floor(railH)}px`);
    } else {
      h = Math.min(760, Math.max(280, H - 36 - 93 - 8 - 68 - 12));
      w = Math.min(W - 32 - 176 - 16, h * 2);
      if (w / h < 0.8) h = w / 0.8;
      delete this.root.dataset.rail;
    }

    w = Math.floor(w);
    h = Math.floor(h);
    document.documentElement.style.setProperty('--stage-w', `${w}px`);
    document.documentElement.style.setProperty('--stage-h', `${h}px`);
    const frameW = tall ? w : w + 16 + 176;
    document.documentElement.style.setProperty('--frame-w', `${frameW}px`);
    const captionSize = tall ? (frameW >= 366 ? 17 : 16) : frameW >= 866 ? 22 : 20;
    document.documentElement.style.setProperty('--caption-size', `${captionSize}px`);

    if (!this.continueBtn.hidden) this.frameContinueButton();
    for (const fn of this.layoutListeners) fn(w, h, tall);
  }

  setCaption(ids: readonly WordId[]): void {
    this.captionEl.textContent = '';
    const span = document.createElement('span');
    span.className = 'in';
    ids.forEach((id, i) => {
      if (i > 0) span.appendChild(document.createTextNode(' '));
      span.appendChild(renderV2Words(id));
    });
    this.captionEl.appendChild(span);
  }

  setMidLabel(text: string): void {
    this.midEl.textContent = text;
  }

  setSoundLabel(on: boolean): void {
    this.soundBtn.textContent = sayV2(on ? 'ui_sound_on' : 'ui_sound_off');
  }

  setBackEnabled(enabled: boolean): void {
    if (enabled) this.backBtn.removeAttribute('aria-disabled');
    else this.backBtn.setAttribute('aria-disabled', 'true');
  }

  setContinue(visible: boolean, labelId?: WordId): void {
    if (labelId) {
      this.continueLabel.textContent = '';
      this.continueLabel.appendChild(renderV2Words(labelId));
    }
    if (visible) {
      this.continueBtn.hidden = false;
      this.hintEl.hidden = false;
      this.continueBtn.dataset.live = 'pulse';
      this.frameContinueButton();
    } else {
      this.continueBtn.hidden = true;
      this.hintEl.hidden = true;
      delete this.continueBtn.dataset.live;
    }
  }

  private frameContinueButton(): void {
    if (this.contArt) {
      this.contArt.remove();
      this.contArt = null;
    }
    const w = this.continueBtn.offsetWidth || 180;
    const h = this.continueBtn.offsetHeight || 48;
    const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true' });
    const rc = getRough(svg);
    svg.appendChild(
      sketch(
        (seed) =>
          rc.rectangle(3, 3, w - 6, h - 6, {
            seed,
            roughness: 1.0,
            bowing: 0.8,
            strokeWidth: 2,
            stroke: INK,
            fill: PAPER,
            fillStyle: 'solid',
          }),
        { boil: !v2ReducedMotion() },
      ),
    );
    this.continueBtn.insertBefore(svg, this.continueBtn.firstChild);
    this.contArt = svg;
  }

  destroy(): void {
    window.removeEventListener('resize', this.resizeHandler);
  }
}
