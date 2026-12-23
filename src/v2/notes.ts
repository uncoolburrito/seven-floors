/** World-pinned HTML notes ([data-note]) and labels ([data-label]) clamped inside the stage (HANDOFF-v2 §4.5). */
import type { WordVars } from '../engine/words';
import type { WordId } from './content/words.en';
import type { FrameView } from './frame';
import type { Scene } from './scene';
import { renderV2Words } from './words';

export interface NoteOptions {
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'middle' | 'bottom';
  small?: boolean;
  label?: boolean;
}

interface PinnedNode {
  el: HTMLElement;
  wx: number;
  wy: number;
  opts: NoteOptions;
}

export interface NoteHandle {
  set(id: WordId, vars?: WordVars): void;
  setText(text: string): void;
  move(wx: number, wy: number): void;
  remove(): void;
}

export class NotesLayer {
  private items = new Map<string, PinnedNode>();

  constructor(
    private frame: FrameView,
    scene: Scene,
  ) {
    scene.onViewChange(() => this.placeAll());
  }

  pin(key: string, id: WordId, wx: number, wy: number, vars: WordVars = {}, opts: NoteOptions = {}): NoteHandle {
    this.remove(key);
    const p = document.createElement('p');
    p.className = `note${opts.small ? ' small' : ''}${opts.align === 'right' ? ' right' : ''}`;
    if (opts.label) p.dataset.label = key;
    else p.dataset.note = key;
    p.appendChild(renderV2Words(id, vars));
    this.frame.overlayEl.appendChild(p);

    const entry: PinnedNode = { el: p, wx, wy, opts };
    this.items.set(key, entry);
    this.placeOne(entry);

    return {
      set: (nextId: WordId, nextVars: WordVars = {}) => {
        entry.el.textContent = '';
        entry.el.appendChild(renderV2Words(nextId, nextVars));
        this.placeOne(entry);
      },
      setText: (text: string) => {
        entry.el.textContent = text;
        this.placeOne(entry);
      },
      move: (nx: number, ny: number) => {
        entry.wx = nx;
        entry.wy = ny;
        this.placeOne(entry);
      },
      remove: () => this.remove(key),
    };
  }

  pinLabel(key: string, id: WordId, wx: number, wy: number, vars: WordVars = {}, opts: NoteOptions = {}): NoteHandle {
    return this.pin(key, id, wx, wy, vars, { small: true, ...opts, label: true });
  }

  remove(key: string): void {
    const entry = this.items.get(key);
    if (!entry) return;
    entry.el.remove();
    this.items.delete(key);
  }

  clear(): void {
    for (const entry of this.items.values()) entry.el.remove();
    this.items.clear();
  }

  private placeAll(): void {
    for (const entry of this.items.values()) this.placeOne(entry);
  }

  private placeOne(entry: PinnedNode): void {
    const { sx, sy } = this.frame.worldToStage(entry.wx, entry.wy);
    const { w: sw, h: sh } = this.frame.getStageSize();
    const ew = entry.el.offsetWidth;
    const eh = entry.el.offsetHeight;
    let left = entry.opts.align === 'right' ? sx - ew : entry.opts.align === 'center' ? sx - ew / 2 : sx;
    let top = entry.opts.valign === 'bottom' ? sy - eh : entry.opts.valign === 'middle' ? sy - eh / 2 : sy;
    left = Math.min(Math.max(4, left), Math.max(4, sw - ew - 4));
    top = Math.min(Math.max(4, top), Math.max(4, sh - eh - 4));
    entry.el.style.left = `${left}px`;
    entry.el.style.top = `${top}px`;
  }
}
