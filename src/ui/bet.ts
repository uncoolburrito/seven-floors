/** Bet / choice control: 2-4 buttons, lock once chosen, hand-drawn circle + reaction + reveal mark. */
import rough from 'roughjs';
import { INK, PAPER } from '../config';
import { words, type WordId } from '../content/words.en';
import { sfx } from '../engine/sfx';
import { store, SCORED_BET_ANSWERS, type ScoredBetId } from '../engine/store';
import { svgEl } from '../draw/sketch';
import { createSketchButton } from './button';

export interface BetOption {
  id: string;
  labelId: WordId;
}

export interface BetConfig {
  betId: string;
  options: BetOption[];
  scored?: boolean;
  onChoose: (optionId: string) => void | Promise<void>;
}

export interface BetHandle {
  el: HTMLDivElement;
  reveal(): void;
  setReaction(text: string): void;
  getChoice(): string | undefined;
}

export function createBet(cfg: BetConfig): BetHandle {
  const group = document.createElement('div');
  group.className = 'bet-group';

  const row = document.createElement('div');
  row.className = 'bet-row';
  const reactLine = document.createElement('div');
  reactLine.className = 'bet-reaction';
  group.append(row, reactLine);

  let chosen: string | undefined;
  const buttons = new Map<string, { btn: ReturnType<typeof createSketchButton>; markBox: HTMLSpanElement }>();

  const lockChoice = (optionId: string, notify: boolean) => {
    if (chosen) return;
    chosen = optionId;
    if (cfg.scored) store.recordBet(cfg.betId, optionId);
    else store.recordChoice(cfg.betId, optionId);

    for (const [id, entry] of buttons) {
      entry.btn.el.disabled = true;
      if (id === optionId) {
        entry.btn.el.classList.add('is-picked');
        entry.btn.setCircled(true);
      } else {
        entry.btn.el.classList.add('is-faded');
      }
    }
    if (notify) {
      sfx.play('pop');
      void cfg.onChoose(optionId);
    }
  };

  for (const opt of cfg.options) {
    const wrap = document.createElement('div');
    wrap.className = 'bet-wrap';
    const markBox = document.createElement('span');
    markBox.className = 'bet-mark';
    const btn = createSketchButton({
      label: words[opt.labelId],
      testId: `bet-${opt.id}`,
      onClick: () => lockChoice(opt.id, true),
    });
    wrap.append(btn.el, markBox);
    row.appendChild(wrap);
    buttons.set(opt.id, { btn, markBox });
  }

  return {
    el: group,
    getChoice: () => chosen,
    setReaction(text: string) {
      reactLine.textContent = text;
    },
    reveal() {
      if (!cfg.scored || !chosen) return;
      const rightOption = SCORED_BET_ANSWERS[cfg.betId as ScoredBetId];
      if (!rightOption) return;
      const ok = chosen === rightOption;
      const entry = buttons.get(chosen);
      if (!entry) return;
      entry.markBox.textContent = '';

      const icon = svgEl('svg', { width: 22, height: 22, viewBox: '0 0 24 24', 'aria-hidden': 'true' });
      const rc = rough.svg(icon);
      if (ok) {
        icon.appendChild(rc.path('M 4 13 L 10 19 L 20 6', { stroke: INK, strokeWidth: 2.8, seed: 7 }));
        sfx.play('yay');
      } else {
        icon.appendChild(rc.line(5, 5, 19, 19, { stroke: INK, strokeWidth: 2.6, seed: 7 }));
        icon.appendChild(rc.line(19, 5, 5, 19, { stroke: INK, strokeWidth: 2.6, seed: 8 }));
      }
      const txt = document.createElement('span');
      txt.textContent = words[ok ? 'ui_bet_right' : 'ui_bet_wrong'];
      entry.markBox.append(icon, txt);
      void PAPER;
    },
  };
}
