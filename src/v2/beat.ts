/** Async beat runner: act, choose, bet, captions, notes, Continue, Back, and persistence (HANDOFF-v2 §5.3, §5.6). */
import { sfx } from '../engine/sfx';
import * as K from '../sim/kernel';
import { getV2Flags, v2Tween, v2Wait } from './config';
import { v2AriaStage } from './content/aria.en';
import type { WordId } from './content/words.en';
import type { FrameView } from './frame';
import { LiveLayer, type DragOptions, type HoldOptions } from './live';
import { NotesLayer, type NoteHandle, type NoteOptions } from './notes';
import type { RailView } from './rail';
import type { Scene } from './scene';
import type { BeatId, Gesture, LiveHandle, Picks, Shot, World } from './types';
import {
  clearWorld,
  cloneWorld,
  createDefaultWorld,
  foldWorldToBeat,
  loadWorld,
  restoreSnapshotKeepingSticky,
  saveWorld,
} from './world';
import { sayV2 } from './words';

export interface BeatCtx {
  readonly world: Readonly<World>;
  readonly scene: Scene;
  readonly live: LiveLayer;
  readonly notes: NotesLayer;
  readonly rail: RailView;
  readonly kernel: typeof K;
  readonly sfx: typeof sfx;
  readonly signal: AbortSignal;
  caption(...ids: WordId[]): void;
  note(key: string, id: WordId, wx: number, wy: number, vars?: Record<string, string | number>, opts?: NoteOptions): NoteHandle;
  label(key: string, id: WordId, wx: number, wy: number, vars?: Record<string, string | number>, opts?: NoteOptions): NoteHandle;
  act(target: LiveHandle, gesture?: Gesture, opts?: { hold?: HoldOptions; drag?: DragOptions }): Promise<void>;
  choose(options: readonly LiveHandle[], groupBox?: { name: string; x: number; y: number; w: number; h: number }): Promise<LiveHandle>;
  bet(
    betId: K.SliceBet,
    options: readonly LiveHandle[],
    qNote: { key: string; id: WordId; wx: number; wy: number; opts?: NoteOptions },
    groupBox?: { name: string; x: number; y: number; w: number; h: number },
  ): Promise<string>;
  verdict(betId: K.SliceBet, wx: number, wy: number, opts?: NoteOptions): NoteHandle;
  camera(shot: Shot): Promise<void>;
  tween: typeof v2Tween;
  wait(ms: number): Promise<void>;
  recordKernel(name: string, result: unknown): void;
}

export interface Beat {
  id: BeatId;
  floor: number;
  shot: Shot;
  btn: WordId;
  sync?(scene: Scene, world: World): void;
  run(b: BeatCtx): Promise<Picks | void>;
  settle(world: World, picks: Picks): World;
}

interface V2DebugHook {
  beat: BeatId;
  step: number;
  world: World;
  lastKernelResult: { name: string; result: unknown } | null;
}

function setV2GameHook(hook: V2DebugHook): void {
  (window as unknown as { __game?: V2DebugHook }).__game = hook;
}

export class BeatRunner {
  readonly live: LiveLayer;
  readonly notes: NotesLayer;
  private world: World;
  private index = 0;
  private step = 0;
  private done = false;
  private abortCtrl: AbortController | null = null;
  private snapshots = new Map<BeatId, World>();
  private lastKernel: { name: string; result: unknown } | null = null;
  private heldKeys = new Set<string>();
  private pointerDown = false;
  private debugEl: HTMLDivElement | null = null;

  constructor(
    private beats: readonly Beat[],
    private frame: FrameView,
    private scene: Scene,
    private rail: RailView,
    private syncAll: (scene: Scene, world: World) => void,
  ) {
    this.live = new LiveLayer({
      overlayEl: frame.overlayEl,
      worldToStage: (wx, wy) => frame.worldToStage(wx, wy),
      stageToWorld: (cx, cy) => frame.stageToWorld(cx, cy),
      getScale: () => frame.getView().scale,
      getStageSize: () => frame.getStageSize(),
      onViewChange: (fn) => scene.onViewChange(() => fn()),
    });
    this.notes = new NotesLayer(frame, scene);

    const ids = beats.map((b) => b.id);
    const firstId = beats[0]!.id;
    const flags = getV2Flags();
    if (flags.beat && ids.includes(flags.beat)) {
      this.world = foldWorldToBeat(beats, flags.beat);
    } else {
      this.world = loadWorld(ids, firstId);
    }

    if (flags.debug) {
      this.debugEl = document.createElement('div');
      this.debugEl.className = 'v2-debug';
      document.body.appendChild(this.debugEl);
    }

    document.addEventListener('keydown', (ev) => {
      this.heldKeys.add(ev.code || ev.key);
      if (ev.repeat || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key !== ' ' && ev.key !== 'Enter' && ev.key !== 'ArrowRight') return;
      const active = document.activeElement as HTMLElement | null;
      if (active && active.matches('.live[data-live], .bar button, .bar a, .building, input, textarea, select')) {
        return;
      }
      if (active === frame.continueBtn) {
        if (ev.key === 'ArrowRight' && this.done) {
          ev.preventDefault();
          this.next();
        }
        return;
      }
      ev.preventDefault();
      if (this.done) this.next();
      else this.live.nudge();
    });
    document.addEventListener('keyup', (ev) => this.heldKeys.delete(ev.code || ev.key));
    document.addEventListener('pointerdown', () => { this.pointerDown = true; }, { capture: true, passive: true });
    document.addEventListener('pointerup', () => { this.pointerDown = false; }, { capture: true, passive: true });
    document.addEventListener('pointercancel', () => { this.pointerDown = false; }, { capture: true, passive: true });
    window.addEventListener('blur', () => {
      this.heldKeys.clear();
      this.pointerDown = false;
    });
  }

  start(): void {
    this.frame.setSoundLabel(this.world.sound);
    sfx.setSuppressed(!this.world.sound || getV2Flags().mute);
    const idx = Math.max(0, this.beats.findIndex((b) => b.id === this.world.beat));
    void this.enterBeat(idx, false);
  }

  restart(): void {
    clearWorld();
    this.snapshots.clear();
    this.world = createDefaultWorld(this.beats[0]!.id);
    this.frame.setSoundLabel(this.world.sound);
    sfx.setSuppressed(!this.world.sound || getV2Flags().mute);
    void this.enterBeat(0, false);
  }

  toggleSound(): void {
    this.world = { ...this.world, sound: !this.world.sound };
    sfx.setSuppressed(!this.world.sound || getV2Flags().mute);
    this.frame.setSoundLabel(this.world.sound);
    saveWorld(this.world);
    this.updateHooks();
  }

  back(): void {
    if (this.index <= 0) return;
    const prevBeat = this.beats[this.index - 1]!;
    const snap = this.snapshots.get(prevBeat.id) ?? foldWorldToBeat(this.beats, prevBeat.id);
    this.world = restoreSnapshotKeepingSticky(snap, this.world);
    this.world.beat = prevBeat.id;
    saveWorld(this.world);
    void this.enterBeat(this.index - 1, true);
  }

  next(): void {
    if (!this.done) return;
    if (this.index + 1 < this.beats.length) {
      void this.enterBeat(this.index + 1, true);
    } else {
      this.restart();
    }
  }

  jumpTo(beatId: BeatId): void {
    const idx = this.beats.findIndex((b) => b.id === beatId);
    if (idx < 0) return;
    this.world = foldWorldToBeat(this.beats, beatId);
    saveWorld(this.world);
    void this.enterBeat(idx, false);
  }

  getWorld(): Readonly<World> {
    return this.world;
  }

  private setStep(n: number): void {
    this.step = n;
    this.updateHooks();
  }

  private updateHooks(): void {
    const beat = this.beats[this.index]!;
    document.documentElement.dataset.beat = beat.id;
    document.documentElement.dataset.step = String(this.step);
    document.documentElement.dataset.done = this.done ? 'true' : 'false';
    setV2GameHook({
      beat: beat.id,
      step: this.step,
      world: cloneWorld(this.world),
      lastKernelResult: this.lastKernel,
    });
    if (this.debugEl) {
      const k = this.lastKernel ? ` | ${this.lastKernel.name}` : '';
      this.debugEl.textContent = `${beat.id} step=${this.step} done=${this.done}${k}`;
    }
  }

  private clearOverlay(): void {
    this.notes.clear();
    this.frame.overlayEl.textContent = '';
  }

  private async enterBeat(idx: number, animateCamera: boolean): Promise<void> {
    if (this.abortCtrl) this.abortCtrl.abort();
    const ctrl = new AbortController();
    this.abortCtrl = ctrl;
    const signal = ctrl.signal;

    this.index = idx;
    const beat = this.beats[idx]!;
    this.world = { ...this.world, beat: beat.id };
    if (this.beats.findIndex((b) => b.id === this.world.furthest) < idx) {
      this.world.furthest = beat.id;
    }
    this.snapshots.set(beat.id, cloneWorld(this.world));
    saveWorld(this.world);

    this.done = false;
    this.step = 0;
    this.frame.setContinue(false, beat.btn);
    this.frame.setBackEnabled(idx > 0);
    this.clearOverlay();
    this.scene.setAriaLabel(v2AriaStage[beat.id] ?? sayV2('meta_title'));
    this.syncAll(this.scene, this.world);
    this.rail.sync(this.world, beat.floor);
    this.updateHooks();

    if (typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
      const url = new URL(window.location.href);
      url.searchParams.set('beat', beat.id);
      window.history.replaceState(null, '', url.toString());
    }

    await this.scene.moveTo(beat.shot, animateCamera, signal).catch(() => {});
    if (signal.aborted) return;

    const self = this;
    const ctx: BeatCtx = {
      get world() {
        return self.world;
      },
      scene: this.scene,
      live: this.live,
      notes: this.notes,
      rail: this.rail,
      kernel: K,
      sfx,
      signal,
      caption: (...ids) => this.frame.setCaption(ids),
      note: (key, id, wx, wy, vars = {}, opts = {}) => this.notes.pin(key, id, wx, wy, vars, opts),
      label: (key, id, wx, wy, vars = {}, opts = {}) => this.notes.pinLabel(key, id, wx, wy, vars, opts),
      camera: (shot) => this.scene.moveTo(shot, true, signal),
      tween: (d, fn, o) => v2Tween(d, fn, { ...o, signal: o?.signal ?? signal }),
      wait: (ms) => v2Wait(ms, signal),
      recordKernel: (name, result) => {
        this.lastKernel = { name, result };
        this.updateHooks();
      },
      act: async (target, gesture = 'tap', opts) => {
        target.setMode('pulse');
        if (this.heldKeys.size === 0 && !this.pointerDown) {
          target.el.focus({ preventScroll: true });
        }
        try {
          if (gesture === 'hold') {
            await this.live.waitHold(target, opts?.hold ?? { durationMs: 1000 }, signal);
          } else if (gesture === 'drag' && opts?.drag) {
            await this.live.waitDrag(target, opts.drag, signal);
          } else {
            await this.live.waitTap(target, signal);
          }
        } finally {
          target.setMode(null);
        }
        this.setStep(this.step + 1);
      },
      choose: async (options, groupBox) => {
        let group: ReturnType<LiveLayer['createGroupRing']> | null = null;
        options.forEach((o) => {
          o.el.classList.add('grouped');
          o.setMode('pulse');
        });
        if (groupBox) {
          group = this.live.createGroupRing(groupBox.name, groupBox.x, groupBox.y, groupBox.w, groupBox.h);
          group.setPulse(true);
        }
        // Focus the stage (not an option) so pressing Continue can never accidentally pick one.
        this.frame.stageEl.focus({ preventScroll: true });
        try {
          const picked = await this.live.waitChoice(options, signal);
          this.setStep(this.step + 1);
          return picked;
        } finally {
          options.forEach((o) => o.setMode(null));
          group?.remove();
        }
      },
      bet: async (betId, options, qNote, groupBox) => {
        const q = this.notes.pin(qNote.key, qNote.id, qNote.wx, qNote.wy, {}, qNote.opts);
        const picked = await ctx.choose(options, groupBox);
        q.remove();
        this.world = {
          ...this.world,
          bets: { ...this.world.bets, [betId]: picked.optionValue },
        };
        saveWorld(this.world);
        this.lastKernel = { name: `bet:${betId}`, result: picked.optionValue };
        this.updateHooks();
        return picked.optionValue;
      },
      verdict: (betId, wx, wy, opts = {}) => {
        const guess = this.world.bets[betId] ?? '';
        const answer = K.sliceBetAnswer(betId);
        const numeric = /^\d+$/.test(guess) && /^\d+$/.test(answer);
        if (guess === answer) {
          return this.notes.pinLabel('gap', 'ui_bet_right', wx, wy, {}, opts);
        }
        if (numeric) {
          return this.notes.pinLabel('gap', 'ui_bet_gap', wx, wy, { guess, answer }, opts);
        }
        return this.notes.pinLabel('gap', 'ui_bet_wrong', wx, wy, {}, opts);
      },
    };

    try {
      const picks = (await beat.run(ctx)) ?? {};
      if (signal.aborted) return;
      this.world = beat.settle(cloneWorld(this.world), picks);
      this.world.beat = beat.id;
      saveWorld(this.world);
      this.rail.sync(this.world, beat.floor);
      this.done = true;
      this.frame.setContinue(true, beat.btn);
      this.updateHooks();
      if (this.heldKeys.size === 0 && !this.pointerDown) {
        this.frame.continueBtn.focus({ preventScroll: true });
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.error(`v2 beat error in ${beat.id}:`, err);
      }
    }
  }
}
