/** Sketchbook visual gallery (/sketchbook/): every peep, cast member, crowd, line, prop, control, HUD state. */
import '../styles/base.css';
import rough from 'roughjs';
import { appPath, FLOOR_COLOURS, PAPER, type CastKey } from '../config';
import { createPeep, miniPeep, type PeepState } from '../draw/peep';
import { drawLink, makePacket, type PacketKind } from '../draw/lines';
import * as P from '../draw/props';
import { clearBoils, svgEl } from '../draw/sketch';
import { createBet } from '../ui/bet';
import { createSketchButton } from '../ui/button';
import { createCardSort } from '../ui/cardSort';
import { createHoldChart } from '../ui/chart';
import { createDial } from '../ui/dial';
import { createHoldButton } from '../ui/holdButton';
import { createSwitch } from '../ui/toggle';

const root = document.getElementById('sketchbook-root');

function makeSvgSection(titleText: string, w = 780, h = 220): { card: HTMLElement; svg: SVGSVGElement } {
  const card = document.createElement('section');
  card.className = 'sketch-tile';
  const h2 = document.createElement('div');
  h2.className = 'small-print';
  h2.textContent = titleText;
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, style: 'width:100%;height:auto;display:block;overflow:visible;' });
  card.append(h2, svg);
  return { card, svg };
}

if (root) {
  const page = document.createElement('main');
  page.className = 'app-shell sketchbook-shell';

  const nav = document.createElement('div');
  nav.className = 'top-bar';
  const back = document.createElement('a');
  back.className = 'plain-link';
  back.href = appPath('');
  back.textContent = '← back to game';

  const motionToggle = createSwitch({
    name: 'boil-preview',
    label: 'pause boil (reduce motion URL)',
    checked: new URLSearchParams(window.location.search).has('reduce-motion'),
    onChange: (checked) => {
      const url = new URL(window.location.href);
      if (checked) url.searchParams.set('reduce-motion', '1');
      else url.searchParams.delete('reduce-motion');
      window.location.href = url.toString();
    },
  });
  nav.append(back, motionToggle.el);

  const heading = document.createElement('h1');
  heading.className = 'title-heading';
  heading.textContent = 'Sketchbook';
  page.append(nav, heading);

  // 1. Peep states
  const statesSec = makeSvgSection('Peep in every state (tap any peep)', 780, 175);
  const rc1 = rough.svg(statesSec.svg);
  const states: PeepState[] = ['idle', 'acting', 'happy', 'sad', 'hungry', 'gone', 'lit', 'crossed'];
  states.forEach((st, i) => {
    const p = createPeep(rc1, {
      x: 55 + i * 95,
      y: 130,
      scale: 1.45,
      state: st,
      onTap: () => p.react('hop'),
    });
    const lbl = svgEl('text', { x: 55 + i * 95, y: 162, 'text-anchor': 'middle', 'font-size': 18 });
    lbl.textContent = st;
    statesSec.svg.append(p.g, lbl);
  });
  page.appendChild(statesSec.card);

  // 2. All seven cast members
  const castSec = makeSvgSection('Cast (tap to hop)', 780, 200);
  const rc2 = rough.svg(castSec.svg);
  const castKeys: CastKey[] = ['farmer', 'midwife', 'tinkerer', 'pinmaker', 'trader', 'bandit', 'sheriff', 'storyteller'];
  castKeys.forEach((ck, i) => {
    const isBig = ck === 'bandit' || ck === 'sheriff';
    const p = createPeep(rc2, {
      x: 55 + i * 95,
      y: 150,
      scale: isBig ? 1.85 : 1.4,
      prop: ck,
      onTap: () => p.react('hop'),
    });
    const lbl = svgEl('text', { x: 55 + i * 95, y: 185, 'text-anchor': 'middle', 'font-size': 18 });
    lbl.textContent = ck;
    castSec.svg.append(p.g, lbl);
  });
  page.appendChild(castSec.card);

  // 3. Crowds 30, 100, 300
  const crowdSec = makeSvgSection('Crowds: 30, 100, 300 (60 fps target)', 780, 180);
  const rc3 = rough.svg(crowdSec.svg);
  [30, 100, 300].forEach((count, groupIdx) => {
    const ox = 25 + groupIdx * 260;
    const cols = count === 30 ? 6 : count === 100 ? 10 : 20;
    const dx = count === 30 ? 34 : count === 100 ? 22 : 11;
    const dy = count === 30 ? 28 : count === 100 ? 15 : 8;
    for (let i = 0; i < count; i++) {
      const cx = ox + (i % cols) * dx;
      const cy = 28 + Math.floor(i / cols) * dy;
      if (count <= 30) {
        crowdSec.svg.appendChild(createPeep(rc3, { x: cx, y: cy, scale: 0.45, boil: false }).g);
      } else {
        crowdSec.svg.appendChild(miniPeep(rc3, cx, cy, PAPER, count <= 200));
      }
    }
  });
  page.appendChild(crowdSec.card);

  // 4. Lines & travelling packets
  const lineSec = makeSvgSection('Links & travelling packets', 780, 90);
  const rc4 = rough.svg(lineSec.svg);
  const pkKinds: PacketKind[] = ['sack', 'bulb', 'pin', 'coin', 'good', 'fine', 'shock', 'rumour'];
  pkKinds.forEach((k, i) => {
    const x1 = 30 + i * 92;
    lineSec.svg.appendChild(drawLink(rc4, x1, 40, x1 + 70, 40));
    const pkt = makePacket(rc4, k);
    pkt.setAttribute('transform', `translate(${x1 + 35} 40)`);
    lineSec.svg.appendChild(pkt);
  });
  page.appendChild(lineSec.card);

  // 5. All props
  const propSec = makeSvgSection('Props gallery', 780, 500);
  const rc5 = rough.svg(propSec.svg);
  const propsToShow: Array<[string, Element, number, number]> = [
    ['field', P.propField(rc5, 110, 50), 20, 25],
    ['sack', P.propSack(rc5), 175, 65],
    ['works', P.propWorks(rc5, 'gas'), 285, 105],
    ['valve', P.propValve(rc5).g, 455, 55],
    ['crank', P.propCrank(rc5).g, 565, 60],
    ['toaster', P.propToaster(rc5), 695, 80],
    ['melted', P.propToaster(rc5, { melted: true, glow: true }), 65, 185],
    ['plate', P.propPlate(rc5), 185, 175],
    ['lever', P.propLever(rc5, 'births', true, FLOOR_COLOURS[2]), 295, 175],
    ['bulb', P.propLightbulb(rc5, true), 390, 190],
    ['hoe', P.propHoe(rc5), 465, 180],
    ['pin', P.propPin(rc5), 555, 180],
    ['coin', P.propCoin(rc5), 635, 180],
    ['slip', P.propSlip(rc5), 710, 180],
    ['bank', P.propBank(rc5), 85, 325],
    ['granary', P.propGranary(rc5), 210, 325],
    ['pond', P.propPond(rc5, true), 455, 315],
    ['boat', P.propBoat(rc5), 655, 305],
    ['fish', P.propFish(rc5), 725, 305],
    ['clock', P.propClock(rc5).g, 95, 435],
    ['note', P.propBanknote(rc5), 285, 440],
    ['toast', P.propToast(rc5, 5), 435, 440],
    ['lot', P.propEmptyLot(rc5), 625, 445],
    ['fern', P.propFern(rc5), 745, 465],
  ];
  for (const [, el, px, py] of propsToShow) {
    const g = svgEl('g', { transform: `translate(${px} ${py})` });
    g.appendChild(el);
    propSec.svg.appendChild(g);
  }
  page.appendChild(propSec.card);

  // 6. Controls + Chart
  const ctrlCard = document.createElement('section');
  ctrlCard.className = 'sketch-tile controls-area';
  const ctrlTitle = document.createElement('div');
  ctrlTitle.className = 'small-print';
  ctrlTitle.textContent = 'Controls & Typography';
  const tTop = document.createElement('div');
  tTop.className = 'words-top';
  tTop.innerHTML = 'Top words (22px) with <strong>bold</strong>.';
  const tBot = document.createElement('div');
  tBot.className = 'words-bottom';
  tBot.textContent = 'Bottom words (20px) and readout (18px).';

  const btn = createSketchButton({ label: 'next button →', circled: false });
  const bet = createBet({
    betId: 'sketch_bet',
    options: [
      { id: 'a', labelId: 'c2_bomb_o_yes' },
      { id: 'b', labelId: 'c2_bomb_o_no' },
    ],
    onChoose: () => {},
  });
  const dial = createDial({
    name: 'sketch',
    labelText: 'gas valve',
    stops: [
      { value: 0, label: '0%' },
      { value: 50, label: '50%' },
      { value: 100, label: '100%' },
    ],
    floor: 1,
    onChange: () => {},
  });
  const sw = createSwitch({ name: 'sketch-sw', label: 'tied hands', onChange: () => {} });
  const hold = createHoldButton({ name: 'sketch-hold', label: 'hold to run', durationMs: 800, onProgress: () => {}, onDone: () => {} });
  const sort = createCardSort({
    bins: [
      { id: 'rock', label: 'ROCK', floor: 1 },
      { id: 'tuesday', label: 'TUESDAY', floor: 7 },
    ],
    cards: [
      { id: 'm', label: 'a mountain', bin: 'rock' },
      { id: 'c', label: 'money', bin: 'tuesday' },
    ],
    onWrong: () => {},
    onRight: () => {},
    onDone: () => {},
  });

  const chartSec = makeSvgSection('Chart component preview', 740, 220);
  const rcChart = rough.svg(chartSec.svg);
  const ch = createHoldChart(
    rcChart,
    Array.from({ length: 40 }, (_, i) => ({ x: i, y: i < 30 ? 1 : 1 + Math.pow((i - 30) / 4, 2) })),
    { x: 60, y: 20, width: 640, height: 170 },
  );
  ch.setProgress(1);
  chartSec.svg.appendChild(ch.g);

  ctrlCard.append(ctrlTitle, tTop, tBot, btn.el, bet.el, dial.el, sw.el, hold.el, sort);
  page.append(ctrlCard, chartSec.card);

  root.appendChild(page);
  void clearBoils;
}
