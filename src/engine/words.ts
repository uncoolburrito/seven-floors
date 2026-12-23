/** Safe DOM word lookup, markup parser (*bold*, [vars], {cast}), and number formatting. */
import { CAST_FLOOR, FLOOR_COLOURS, type CastKey } from '../config';
import { words, type WordId } from '../content/words.en';

export type WordVars = Record<string, string | number>;

const CAST_WORD: Record<CastKey, WordId> = {
  farmer: 'cast_farmer',
  midwife: 'cast_midwife',
  tinkerer: 'cast_tinkerer',
  pinmaker: 'cast_pinmaker',
  trader: 'cast_trader',
  bandit: 'cast_bandit',
  sheriff: 'cast_sheriff',
  storyteller: 'cast_storyteller',
};

let castTapHandler: ((cast: CastKey) => void) | null = null;

export function setCastTapHandler(handler: ((cast: CastKey) => void) | null): void {
  castTapHandler = handler;
}

export function formatWhole(n: number): string {
  const rounded = Math.round(n);
  return rounded.toLocaleString('en-US');
}

export function getRawWord(id: WordId): string {
  return words[id];
}

export function formatWord(id: WordId, vars: WordVars = {}): string {
  return formatWordFromTable(words, id, vars);
}

/** Shared table-agnostic formatter so v2 can pass its own strictly typed words table. */
export function formatWordFromTable<Id extends string>(
  table: Readonly<Record<Id, string>>,
  id: Id,
  vars: WordVars = {},
): string {
  let raw: string = table[id];
  raw = raw.replace(/\{([a-z]+)\}/g, (_, k: string) => {
    const key = k as CastKey;
    const castId = CAST_WORD[key] as string | undefined;
    return castId && castId in table ? table[castId as Id] : `{${k}}`;
  });
  raw = raw.replace(/\[([a-zA-Z0-9_]+)\]/g, (_, name: string) => {
    if (name in vars) return String(vars[name]);
    return `[${name}]`;
  });
  return raw.replace(/\*([^*]+)\*/g, '$1');
}

function buildWobblyUnderline(colour: string): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 8');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('cast-underline');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M 1 5 Q 25 2, 50 5 T 99 4');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', colour);
  p.setAttribute('stroke-width', '3.5');
  p.setAttribute('stroke-linecap', 'round');
  svg.appendChild(p);
  return svg;
}

function appendInlineWithCast(parent: Node, text: string, vars: WordVars, isBold: boolean): void {
  const tokenRe = /(\{[a-z]+\}|\[[a-zA-Z0-9_]+\])/g;
  let last = 0;
  let m: RegExpExecArray | null;

  const pushText = (s: string) => {
    if (!s) return;
    if (isBold) {
      const strong = document.createElement('strong');
      strong.textContent = s;
      parent.appendChild(strong);
    } else {
      parent.appendChild(document.createTextNode(s));
    }
  };

  while ((m = tokenRe.exec(text)) !== null) {
    if (m.index > last) pushText(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('{')) {
      const key = tok.slice(1, -1) as CastKey;
      const wordId = CAST_WORD[key];
      if (wordId) {
        const span = document.createElement('button');
        span.type = 'button';
        span.className = 'cast-ref';
        span.dataset.cast = key;
        const label = document.createElement('span');
        label.textContent = words[wordId];
        span.appendChild(label);
        span.appendChild(buildWobblyUnderline(FLOOR_COLOURS[CAST_FLOOR[key]]));
        const notify = () => castTapHandler?.(key);
        span.addEventListener('pointerenter', notify);
        span.addEventListener('click', notify);
        parent.appendChild(span);
      } else {
        pushText(tok);
      }
    } else {
      const name = tok.slice(1, -1);
      const val = name in vars ? String(vars[name]) : tok;
      const numSpan = document.createElement('span');
      numSpan.className = 'word-var';
      numSpan.dataset.var = name;
      numSpan.textContent = val;
      if (isBold) {
        const strong = document.createElement('strong');
        strong.appendChild(numSpan);
        parent.appendChild(strong);
      } else {
        parent.appendChild(numSpan);
      }
    }
    last = m.index + tok.length;
  }
  if (last < text.length) pushText(text.slice(last));
}

export function renderWords(id: WordId, vars: WordVars = {}): DocumentFragment {
  const frag = document.createDocumentFragment();
  const raw = words[id];
  const boldRe = /\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = boldRe.exec(raw)) !== null) {
    if (m.index > last) {
      appendInlineWithCast(frag, raw.slice(last, m.index), vars, false);
    }
    appendInlineWithCast(frag, m[1] ?? '', vars, true);
    last = m.index + m[0].length;
  }
  if (last < raw.length) {
    appendInlineWithCast(frag, raw.slice(last), vars, false);
  }
  return frag;
}

export function setWordContent(el: HTMLElement, id: WordId, vars: WordVars = {}, animate = true): void {
  const prevVars = new Map<string, string>();
  el.querySelectorAll<HTMLElement>('.word-var').forEach((node) => {
    const k = node.dataset.var;
    if (k) prevVars.set(k, node.textContent ?? '');
  });

  el.textContent = '';
  el.appendChild(renderWords(id, vars));

  if (animate && typeof el.animate === 'function') {
    el.querySelectorAll<HTMLElement>('.word-var').forEach((node) => {
      const k = node.dataset.var;
      if (k && prevVars.has(k) && prevVars.get(k) !== node.textContent) {
        node.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.18)', offset: 0.4 },
            { transform: 'scale(1)' },
          ],
          { duration: 220, easing: 'ease-out' },
        );
      }
    });
  }
}
