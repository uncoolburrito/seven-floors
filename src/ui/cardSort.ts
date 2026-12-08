/** Two-bin card sorter: supports drag-and-drop AND tap-card-then-tap-bin + keyboard. */
import rough from 'roughjs';
import { FLOOR_COLOURS, INK, PAPER, SOFT_INK, type FloorNum } from '../config';
import { sfx } from '../engine/sfx';
import { svgEl } from '../draw/sketch';
import { createSketchButton } from './button';

export interface SortCard {
  id: string;
  label: string;
  bin: string;
}

export interface SortBin {
  id: string;
  label: string;
  floor?: FloorNum;
}

export interface CardSortOptions {
  bins: [SortBin, SortBin];
  cards: SortCard[];
  onWrong: (card: SortCard, chosenBin: string) => void;
  onRight: (card: SortCard, remaining: number) => void;
  onDone: () => void;
}

export function createCardSort(opts: CardSortOptions): HTMLDivElement {
  const wrap = document.createElement('div');
  wrap.className = 'sort-wrap';

  const binsRow = document.createElement('div');
  binsRow.className = 'sort-bins';
  const tray = document.createElement('div');
  tray.className = 'sort-card-tray';
  wrap.append(binsRow, tray);

  let selectedId: string | null = opts.cards[0]?.id ?? null;
  const remaining = new Map(opts.cards.map((c) => [c.id, c]));
  const cardButtons = new Map<string, ReturnType<typeof createSketchButton>>();

  const refreshSelection = () => {
    for (const [id, btn] of cardButtons) {
      btn.el.classList.toggle('is-selected', id === selectedId);
    }
  };

  const tryPlace = (binId: string) => {
    if (!selectedId) return;
    const card = remaining.get(selectedId);
    if (!card) return;
    if (card.bin === binId) {
      sfx.play('plink');
      remaining.delete(card.id);
      const btn = cardButtons.get(card.id);
      btn?.el.remove();
      cardButtons.delete(card.id);
      const next = remaining.keys().next().value as string | undefined;
      selectedId = next ?? null;
      refreshSelection();
      opts.onRight(card, remaining.size);
      if (remaining.size === 0) opts.onDone();
    } else {
      sfx.play('sad');
      opts.onWrong(card, binId);
    }
  };

  for (const bin of opts.bins) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sort-bin';
    btn.dataset.testid = `bin-${bin.id}`;
    const frame = svgEl('svg', { class: 'btn-frame', style: 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0', 'aria-hidden': 'true' });
    const span = document.createElement('span');
    span.style.position = 'relative';
    span.style.zIndex = '1';
    span.textContent = bin.label;
    btn.append(frame, span);

    const paintBin = () => {
      const r = btn.getBoundingClientRect();
      const w = Math.max(120, Math.round(r.width || 240));
      const h = Math.max(76, Math.round(r.height || 84));
      frame.textContent = '';
      frame.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const rc = rough.svg(frame);
      const fill = bin.floor ? FLOOR_COLOURS[bin.floor] : SOFT_INK;
      frame.appendChild(
        rc.rectangle(3, 3, w - 6, h - 6, {
          stroke: INK,
          strokeWidth: 2.2,
          fill: PAPER,
          fillStyle: 'solid',
          roughness: 1.0,
          seed: 3,
        }),
      );
      frame.appendChild(
        rc.line(12, h - 10, w - 12, h - 10, { stroke: fill, strokeWidth: 4, roughness: 1.2, seed: 5 }),
      );
    };
    requestAnimationFrame(paintBin);
    if (typeof ResizeObserver === 'function') new ResizeObserver(paintBin).observe(btn);

    btn.addEventListener('click', () => tryPlace(bin.id));
    btn.addEventListener('dragover', (e) => e.preventDefault());
    btn.addEventListener('drop', (e) => {
      e.preventDefault();
      const droppedId = e.dataTransfer?.getData('text/plain');
      if (droppedId) selectedId = droppedId;
      tryPlace(bin.id);
    });
    binsRow.appendChild(btn);
  }

  for (const card of opts.cards) {
    const btn = createSketchButton({
      label: card.label,
      testId: `card-${card.id}`,
      className: 'sort-card',
      onClick: () => {
        selectedId = card.id;
        refreshSelection();
      },
    });
    btn.el.draggable = true;
    btn.el.addEventListener('dragstart', (e) => {
      selectedId = card.id;
      refreshSelection();
      e.dataTransfer?.setData('text/plain', card.id);
    });
    tray.appendChild(btn.el);
    cardButtons.set(card.id, btn);
  }

  refreshSelection();
  return wrap;
}
