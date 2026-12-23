/** Slideshow runner: slide lifecycle, scene persistence across a chapter, deep links, and HUD bridge. */
import type { RoughSVG } from 'roughjs/bin/svg';
import type { FloorNum } from '../config';
import { ariaLabels } from '../content/aria.en';
import { words, type WordId } from '../content/words.en';
import * as K from '../sim/kernel';
import { propFloorBlock } from '../draw/props';
import { disableInteractive, makeInteractive, svgEl } from '../draw/sketch';
import { createBet, type BetConfig, type BetHandle } from '../ui/bet';
import { createSketchButton } from '../ui/button';
import { createDial, type DialHandle, type DialOptions } from '../ui/dial';
import { createHoldButton, type HoldButtonOptions } from '../ui/holdButton';
import type { HudView } from '../ui/hud';
import { createSwitch, type SwitchOptions } from '../ui/toggle';
import { sfx } from './sfx';
import { Stage } from './stage';
import { store } from './store';
import { getFlags, tween, wait } from './tween';
import { formatWhole, formatWord, renderWords, setCastTapHandler, setWordContent, type WordVars } from './words';

export interface Slide {
  id: string;
  chapter: number;
  enter(ctx: Ctx): void | Promise<void>;
  exit?(ctx: Ctx): void;
}

export interface Ctx {
  stage: Stage;
  rc: RoughSVG;
  kernel: typeof K;
  store: typeof store;
  sfx: typeof sfx;
  tween: typeof tween;
  wait: typeof wait;
  formatWhole: typeof formatWhole;
  signal: AbortSignal;
  say: {
    top(id: WordId, vars?: WordVars): void;
    bottom(id: WordId, vars?: WordVars): void;
    after(id: WordId, vars?: WordVars): void;
    afterAppend(id: WordId, vars?: WordVars): void;
    topAppend(text: string): void;
    clearTop(): void;
    clearBottom(): void;
    clearAfter(): void;
    topEl: HTMLElement;
    bottomEl: HTMLElement;
    afterEl: HTMLElement;
  };
  ui: {
    clear(): void;
    add(el: HTMLElement): HTMLElement;
    addEnd(el: HTMLElement): HTMLElement;
    addRow(...els: HTMLElement[]): HTMLDivElement;
    readout(text?: string, testId?: string): HTMLDivElement;
    next(id: WordId, onClick?: () => void): HTMLButtonElement;
    btn(id: WordId, onClick: () => void, testId?: string): ReturnType<typeof createSketchButton>;
    bet(cfg: BetConfig): BetHandle;
    dial<T = number>(opts: DialOptions<T>): DialHandle<T>;
    toggle(opts: SwitchOptions): ReturnType<typeof createSwitch>;
    hold(opts: HoldButtonOptions): ReturnType<typeof createHoldButton>;
    pickForMe(onPick: () => void): HTMLButtonElement;
    placeFloor(floor: FloorNum, nextId: WordId, nextLabelId?: WordId): Promise<void>;
  };
  recordKernel(name: string, result: unknown): void;
  next(): void;
  jump(slideOrChapter: string | number): void;
}

declare global {
  interface Window {
    __game?: {
      slideId: string;
      store: typeof store;
      lastKernelResult: { name: string; result: unknown } | null;
    };
  }
}

export class Slideshow {
  private slides: Slide[];
  private byId = new Map<string, number>();
  private index = 0;
  private currentChapter = -1;
  private abortCtrl: AbortController | null = null;
  private lastKernel: { name: string; result: unknown } | null = null;
  private debugEl: HTMLDivElement | null = null;
  private activeNextBtn: HTMLButtonElement | null = null;
  private slideEntering = false;
  private heldKeys = new Set<string>();
  private pointerDown = false;
  private onDocKeyDown: (ev: KeyboardEvent) => void;
  private onDocKeyUp: (ev: KeyboardEvent) => void;
  private onDocPointerDown: () => void;
  private onDocPointerUp: () => void;
  private onWinBlur: () => void;

  constructor(
    slides: Slide[],
    private stage: Stage,
    private topEl: HTMLElement,
    private bottomEl: HTMLElement,
    private controlsEl: HTMLElement,
    private afterEl: HTMLElement,
    private nextRowEl: HTMLElement,
    private hud: HudView,
  ) {
    this.slides = slides;
    slides.forEach((s, i) => this.byId.set(s.id, i));
    setCastTapHandler((cast) => this.stage.waveCast(cast));

    if (getFlags().debug) {
      this.debugEl = document.createElement('div');
      this.debugEl.className = 'debug-bar';
      document.body.appendChild(this.debugEl);
    }

    window.__game = {
      get slideId() {
        return slides[0]?.id ?? '';
      },
      store,
      lastKernelResult: null,
    };

    this.topEl.tabIndex = -1;

    this.onDocKeyDown = (ev: KeyboardEvent) => {
      const code = ev.code || ev.key;
      const isFresh = !ev.repeat;
      if (ev.key !== ' ' && ev.key !== 'Enter' && ev.key !== 'ArrowRight') return;
      // Only these three can work Continue, so only these three count as "a key is held".
      // Tracking every key leaves one stuck after Cmd+C or Cmd+= on a Mac, which sends no keyup for it.
      this.heldKeys.add(code);
      if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;

      const active = document.activeElement as HTMLElement | null;
      const onNext = active === this.activeNextBtn && this.activeNextBtn !== null;
      if (onNext) {
        // Prevent native button Enter/Space auto-repeat from double-advancing when held.
        if (!isFresh && (ev.key === 'Enter' || ev.key === ' ')) {
          ev.preventDefault();
          return;
        }
        if (ev.key === 'ArrowRight' && isFresh && !this.activeNextBtn!.disabled) {
          ev.preventDefault();
          this.activeNextBtn!.click();
        }
        return;
      }

      // A slider has no use for Enter or Space, so they continue from there too. Its arrows stay its own.
      const onSlider = active instanceof HTMLInputElement && active.type === 'range';
      if (onSlider && ev.key === 'ArrowRight') return;

      // On any other focused control that can still be used, Space / Enter / ArrowRight act on that
      // control alone. A control that has been switched off or removed no longer swallows them:
      // not every browser moves focus off a button when it is disabled.
      if (
        !onSlider &&
        active &&
        active !== this.topEl &&
        active !== document.body &&
        active.isConnected &&
        !(active as HTMLButtonElement).disabled &&
        active.matches('button, a, [role="button"], input, select, textarea, [tabindex="0"]')
      ) {
        return;
      }

      if (!isFresh) return;
      if (this.activeNextBtn && this.activeNextBtn.isConnected && !this.activeNextBtn.disabled) {
        ev.preventDefault();
        this.activeNextBtn.click();
      }
    };
    this.onDocKeyUp = (ev: KeyboardEvent) => {
      this.heldKeys.delete(ev.code || ev.key);
      // A Mac sends no keyup for a key let go while Cmd is down, so letting go of Cmd clears them all.
      if (ev.key === 'Meta') this.heldKeys.clear();
    };
    this.onDocPointerDown = () => {
      this.pointerDown = true;
    };
    this.onDocPointerUp = () => {
      this.pointerDown = false;
    };
    this.onWinBlur = () => {
      this.heldKeys.clear();
      this.pointerDown = false;
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this.onDocKeyDown);
      document.addEventListener('keyup', this.onDocKeyUp);
      document.addEventListener('pointerdown', this.onDocPointerDown, { capture: true, passive: true });
      document.addEventListener('pointerup', this.onDocPointerUp, { capture: true, passive: true });
      document.addEventListener('pointercancel', this.onDocPointerUp, { capture: true, passive: true });
      window.addEventListener('blur', this.onWinBlur);
    }
  }

  private updateDebug(slideId: string): void {
    const k = this.lastKernel;
    window.__game = {
      slideId,
      store,
      lastKernelResult: k,
    };
    if (this.debugEl) {
      const kStr = k ? ` | ${k.name}: ${JSON.stringify(k.result).slice(0, 120)}` : '';
      this.debugEl.textContent = `${slideId}${kStr}`;
    }
  }

  start(): void {
    const flags = getFlags();
    if (flags.slide && this.byId.has(flags.slide)) {
      this.go(this.byId.get(flags.slide)!);
      return;
    }
    this.go(0);
  }

  jump(slideOrChapter: string | number): void {
    if (typeof slideOrChapter === 'string') {
      const idx = this.byId.get(slideOrChapter);
      if (idx !== undefined) this.go(idx);
      return;
    }
    const idx = this.slides.findIndex((s) => s.chapter === slideOrChapter);
    if (idx >= 0) this.go(idx);
  }

  next(): void {
    if (this.index + 1 < this.slides.length) {
      this.go(this.index + 1);
    }
  }

  private go(targetIndex: number): void {
    const prev = this.slides[this.index];
    if (this.abortCtrl) {
      this.abortCtrl.abort();
      if (prev?.exit) {
        prev.exit(this.buildCtx(prev, this.abortCtrl.signal));
      }
    }

    this.index = Math.max(0, Math.min(targetIndex, this.slides.length - 1));
    const slide = this.slides[this.index]!;
    if (slide.chapter !== this.currentChapter) {
      this.stage.clear();
      this.currentChapter = slide.chapter;
    }

    this.abortCtrl = new AbortController();
    const signal = this.abortCtrl.signal;

    this.controlsEl.textContent = '';
    this.afterEl.textContent = '';
    this.nextRowEl.textContent = '';
    this.activeNextBtn = null;
    this.topEl.textContent = '';
    this.bottomEl.textContent = '';

    const shell = this.afterEl.closest<HTMLElement>('.app-shell');
    if (shell) shell.dataset.chapter = String(slide.chapter);

    sfx.setSuppressed(slide.id === 'c9_quiet');
    if (slide.id !== 'c0_title') {
      store.setSlide(slide.id, slide.chapter);
      if (typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
        const url = new URL(window.location.href);
        url.searchParams.set('slide', slide.id);
        window.history.replaceState(null, '', url.toString());
      }
    } else if (typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('slide')) {
        url.searchParams.delete('slide');
        window.history.replaceState(null, '', url.toString());
      }
    }
    this.hud.setChapter(slide.chapter);

    const aria = ariaLabels[slide.id] ?? words.c0_title;
    this.stage.setAriaLabel(aria);

    const ctx = this.buildCtx(slide, signal);
    this.updateDebug(slide.id);

    // Rule: on a new slide, focus goes to the words area, never to a control.
    this.topEl.focus({ preventScroll: true });

    this.slideEntering = true;
    let enterResult: void | Promise<void>;
    try {
      enterResult = slide.enter(ctx);
    } finally {
      this.slideEntering = false;
    }
    Promise.resolve(enterResult).catch((err) => {
      if ((err as Error)?.name !== 'AbortError') {
        console.error(`Slide error in ${slide.id}:`, err);
      }
    });
  }

  private buildCtx(slide: Slide, signal: AbortSignal): Ctx {
    const self = this;

    const animateWordsIn = (el: HTMLElement) => {
      if (getFlags().reduceMotion) return;
      el.classList.remove('entering');
      void el.offsetWidth;
      el.classList.add('entering');
      requestAnimationFrame(() => el.classList.remove('entering'));
    };

    const appendAfterLine = (id: WordId, vars?: WordVars) => {
      const p = document.createElement('p');
      p.className = 'words-after-line';
      p.appendChild(renderWords(id, vars));
      self.afterEl.appendChild(p);
    };

    const focusNextIfIdle = (el: HTMLButtonElement) => {
      requestAnimationFrame(() => {
        if (!el.isConnected || el.disabled || signal.aborted) return;
        const ae = document.activeElement as HTMLElement | null;
        // Never move focus to Continue while a key or pointer is held.
        if (self.heldKeys.size > 0 || self.pointerDown) {
          // But do not leave it on a control that has just been switched off. Chrome moves focus
          // to the page by itself; a browser that keeps it there would send the next key nowhere.
          const spent =
            ae !== null &&
            ae !== document.body &&
            ((ae as HTMLButtonElement).disabled === true ||
              !ae.matches('button, a, input, select, textarea, [tabindex]'));
          if (spent) self.topEl.focus({ preventScroll: true });
          return;
        }
        if (ae instanceof HTMLInputElement && ae.type === 'range') return;
        el.focus({ preventScroll: true });
      });
    };

    const ctx: Ctx = {
      stage: this.stage,
      rc: this.stage.rc,
      kernel: K,
      store,
      sfx,
      tween: (d, fn, o) => tween(d, fn, { ...o, signal: o?.signal ?? signal }),
      wait: (ms) => wait(ms, signal),
      formatWhole,
      signal,
      say: {
        topEl: this.topEl,
        bottomEl: this.bottomEl,
        afterEl: this.afterEl,
        top(id: WordId, vars?: WordVars) {
          setWordContent(self.topEl, id, vars);
          animateWordsIn(self.topEl);
        },
        bottom(id: WordId, vars?: WordVars) {
          setWordContent(self.bottomEl, id, vars);
          animateWordsIn(self.bottomEl);
        },
        after(id: WordId, vars?: WordVars) {
          self.afterEl.textContent = '';
          appendAfterLine(id, vars);
          animateWordsIn(self.afterEl);
        },
        afterAppend(id: WordId, vars?: WordVars) {
          const wasEmpty = self.afterEl.childElementCount === 0;
          appendAfterLine(id, vars);
          if (wasEmpty) animateWordsIn(self.afterEl);
          else {
            const last = self.afterEl.lastElementChild as HTMLElement | null;
            if (last) animateWordsIn(last);
          }
        },
        topAppend(text: string) {
          const sp = document.createElement('span');
          sp.textContent = ` ${text}`;
          self.topEl.appendChild(sp);
        },
        clearTop() {
          self.topEl.textContent = '';
        },
        clearBottom() {
          self.bottomEl.textContent = '';
        },
        clearAfter() {
          self.afterEl.textContent = '';
        },
      },
      ui: {
        clear() {
          self.controlsEl.textContent = '';
          self.afterEl.textContent = '';
          self.nextRowEl.textContent = '';
          self.activeNextBtn = null;
        },
        add(el: HTMLElement) {
          self.controlsEl.appendChild(el);
          return el;
        },
        addEnd(el: HTMLElement) {
          self.nextRowEl.appendChild(el);
          return el;
        },
        addRow(...els: HTMLElement[]) {
          const row = document.createElement('div');
          row.className = 'controls-row';
          row.append(...els);
          self.controlsEl.appendChild(row);
          return row;
        },
        readout(text = '', testId?: string) {
          const div = document.createElement('div');
          div.className = 'readout';
          if (testId) div.dataset.testid = testId;
          div.textContent = text;
          self.controlsEl.appendChild(div);
          return div;
        },
        next(id: WordId, onClick?: () => void) {
          self.nextRowEl.textContent = '';
          const b = createSketchButton({
            label: words[id],
            testId: 'next',
            onClick: () => {
              if (onClick) onClick();
              else self.next();
            },
          });
          self.nextRowEl.appendChild(b.el);
          self.activeNextBtn = b.el;
          // On a new slide, focus stays on the words area (never a control).
          if (!self.slideEntering) {
            focusNextIfIdle(b.el);
          }
          return b.el;
        },
        btn(id: WordId, onClick: () => void, testId?: string) {
          const b = createSketchButton({
            label: formatWord(id),
            testId,
            onClick,
          });
          self.controlsEl.appendChild(b.el);
          return b;
        },
        bet(cfg: BetConfig) {
          const b = createBet(cfg);
          self.controlsEl.appendChild(b.el);
          return b;
        },
        dial<T = number>(opts: DialOptions<T>) {
          const d = createDial(opts);
          self.controlsEl.appendChild(d.el);
          return d;
        },
        toggle(opts: SwitchOptions) {
          const s = createSwitch(opts);
          self.controlsEl.appendChild(s.el);
          return s;
        },
        hold(opts: HoldButtonOptions) {
          const h = createHoldButton(opts);
          self.controlsEl.appendChild(h.el);
          return h;
        },
        pickForMe(onPick: () => void) {
          const b = createSketchButton({
            label: words.ui_pick_for_me,
            testId: 'pick-for-me',
            onClick: onPick,
          });
          self.controlsEl.appendChild(b.el);
          return b.el;
        },
        async placeFloor(floor: FloorNum, btnId: WordId) {
          const titleKey = (`hud_floor_${floor}`) as WordId;
          const g = svgEl('g', { transform: 'translate(400 420)' });
          g.appendChild(propFloorBlock(self.stage.rc, floor, `${words[titleKey]} ↓`));
          self.stage.add(`place_floor_${floor}`, g, 'fx');

          const hint = document.createElement('div');
          hint.className = 'small-print';
          hint.textContent = words.ui_place_floor;
          self.controlsEl.appendChild(hint);

          let settled = false;
          await new Promise<void>((resolve) => {
            const finish = () => {
              if (settled) return;
              settled = true;
              disableInteractive(g);
              hint.remove();
              self.stage.remove(`place_floor_${floor}`);
              store.placeFloor(floor);
              sfx.play('thud');
              ctx.ui.next(btnId);
              resolve();
            };

            makeInteractive(g, {
              ariaLabel: `${words[titleKey]} — ${words.ui_place_floor}`,
              testId: 'place-floor',
              onActivate: finish,
            });

            let dragging = false;
            let startY = 0;
            g.addEventListener('pointerdown', (e) => {
              dragging = true;
              startY = self.stage.toStageCoords(e.clientX, e.clientY).y;
            });
            window.addEventListener(
              'pointermove',
              (e) => {
                if (!dragging || settled) return;
                const pos = self.stage.toStageCoords(e.clientX, e.clientY);
                g.setAttribute('transform', `translate(${Math.round(pos.x)} ${Math.round(pos.y)})`);
                if (pos.y > 460) {
                  dragging = false;
                  finish();
                }
              },
              { signal },
            );
            window.addEventListener(
              'pointerup',
              (e) => {
                if (!dragging || settled) return;
                dragging = false;
                const pos = self.stage.toStageCoords(e.clientX, e.clientY);
                if (Math.abs(pos.y - startY) < 12 || pos.y > 435) finish();
                else g.setAttribute('transform', 'translate(400 420)');
              },
              { signal },
            );
            signal.addEventListener('abort', () => resolve(), { once: true });
          });
        },
      },
      recordKernel(name: string, result: unknown) {
        self.lastKernel = { name, result };
        self.updateDebug(slide.id);
      },
      next() {
        self.next();
      },
      jump(slideOrChapter: string | number) {
        self.jump(slideOrChapter);
      },
    };
    return ctx;
  }
}
