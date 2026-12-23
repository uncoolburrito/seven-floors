/** Typed v2 word lookup and safe DOM renderer backed by src/v2/content/words.en.ts. */
import { CAST_FLOOR, FLOOR_COLOURS, type CastKey } from '../config';
import { formatWordFromTable, type WordVars } from '../engine/words';
import { words, type WordId } from './content/words.en';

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

export function sayV2(id: WordId, vars: WordVars = {}): string {
  return formatWordFromTable(words, id, vars);
}

function buildUnderline(colour: string): SVGSVGElement {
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

function appendInline(parent: Node, text: string, vars: WordVars, isBold: boolean): void {
  const tokenRe = /(\{[a-z]+\}|\[[a-zA-Z0-9_]+\])/g;
  let last = 0;
  let m: RegExpExecArray | null;

  const pushText = (s: string) => {
    if (!s) return;
    if (isBold) {
      const b = document.createElement('b');
      b.textContent = s;
      parent.appendChild(b);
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
        const span = document.createElement('span');
        span.className = 'cast-name';
        const txt = document.createElement('span');
        txt.textContent = words[wordId];
        span.append(txt, buildUnderline(FLOOR_COLOURS[CAST_FLOOR[key]]));
        parent.appendChild(span);
      } else {
        pushText(tok);
      }
    } else {
      const name = tok.slice(1, -1);
      pushText(name in vars ? String(vars[name]) : tok);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) pushText(text.slice(last));
}

export function renderV2Words(id: WordId, vars: WordVars = {}): DocumentFragment {
  const frag = document.createDocumentFragment();
  const raw = words[id];
  const boldRe = /\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = boldRe.exec(raw)) !== null) {
    if (m.index > last) appendInline(frag, raw.slice(last, m.index), vars, false);
    appendInline(frag, m[1] ?? '', vars, true);
    last = m.index + m[0].length;
  }
  if (last < raw.length) appendInline(frag, raw.slice(last), vars, false);
  return frag;
}
