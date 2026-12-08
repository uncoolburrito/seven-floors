/** Sketched two-position switch backed by <input type="checkbox">. */
import rough from 'roughjs';
import { FLOOR_COLOURS, INK, PAPER, type FloorNum } from '../config';
import { sfx } from '../engine/sfx';
import { svgEl } from '../draw/sketch';

export interface SwitchOptions {
  name: string;
  label: string;
  checked?: boolean;
  floor?: FloorNum;
  onChange: (checked: boolean) => void;
}

export function createSwitch(opts: SwitchOptions): {
  el: HTMLLabelElement;
  input: HTMLInputElement;
  setChecked(on: boolean, silent?: boolean): void;
} {
  const lbl = document.createElement('label');
  lbl.className = 'switch-label';

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'switch-input';
  input.dataset.testid = `toggle-${opts.name}`;
  input.checked = Boolean(opts.checked);

  const box = svgEl('svg', { class: 'switch-box', viewBox: '0 0 56 32', 'aria-hidden': 'true' });
  const text = document.createElement('span');
  text.textContent = opts.label;
  lbl.append(input, box, text);

  const accent = opts.floor ? FLOOR_COLOURS[opts.floor] : FLOOR_COLOURS[6];

  const paint = () => {
    box.textContent = '';
    const rc = rough.svg(box);
    box.appendChild(
      rc.rectangle(3, 5, 50, 22, {
        stroke: INK,
        strokeWidth: 2,
        fill: input.checked ? accent : PAPER,
        fillStyle: input.checked ? 'hachure' : 'solid',
        hachureGap: 4,
        roughness: 1,
        seed: 4,
      }),
    );
    const kx = input.checked ? 41 : 15;
    box.appendChild(
      rc.circle(kx, 16, 18, {
        stroke: INK,
        strokeWidth: 2.2,
        fill: PAPER,
        fillStyle: 'solid',
        roughness: 1,
        seed: 9,
      }),
    );
  };

  input.addEventListener('change', () => {
    paint();
    sfx.play('tap');
    opts.onChange(input.checked);
  });

  paint();
  return {
    el: lbl,
    input,
    setChecked(on: boolean, silent = false) {
      input.checked = on;
      paint();
      if (!silent) opts.onChange(on);
    },
  };
}
