/**
 * Interactive v2 sketchbook (/world/v2/sketchbook/).
 * Shows the ring in all 3 states (pulse, idle, round a group) and all 5 gestures
 * (tap, hold, drag to, turn, crank) live on bare rough.js shapes (Addition 5).
 */
import '../styles/frame.css';
import { FLOOR_COLOURS, INK, PAPER } from '../../config';
import { getRough, sketch, svgEl } from '../../draw/sketch';
import { v2ReducedMotion } from '../config';
import { v2AriaTarget } from '../content/aria.en';
import { LiveLayer, type OverlayHost } from '../live';

if (v2ReducedMotion()) {
  document.documentElement.classList.add('still');
}

const app = document.getElementById('app')!;
const wrap = document.createElement('div');
wrap.className = 'sb-wrap';

const header = document.createElement('div');
header.className = 'sb-header';
const title = document.createElement('h1');
title.textContent = 'Seven Floors v2: sketchbook';
const back = document.createElement('a');
back.href = '../';
back.textContent = '← back to v2';
header.append(title, back);

const grid = document.createElement('div');
grid.className = 'sb-grid';
wrap.append(header, grid);
app.appendChild(wrap);

function makeCard(heading: string, testId: string): {
  layer: LiveLayer;
  svg: SVGSVGElement;
  rc: ReturnType<typeof getRough>;
  status: HTMLParagraphElement;
} {
  const card = document.createElement('section');
  card.className = 'sb-card';
  card.dataset.testid = `card-${testId}`;

  const h2 = document.createElement('h2');
  h2.textContent = heading;

  const stage = document.createElement('div');
  stage.className = 'sb-stage';
  const svg = svgEl('svg', { viewBox: '0 0 260 190', role: 'img', 'aria-label': heading });
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  stage.append(svg, overlay);

  const status = document.createElement('p');
  status.className = 'sb-status';
  status.dataset.testid = `demo-${testId}-state`;

  card.append(h2, stage, status);
  grid.appendChild(card);

  const listeners = new Set<() => void>();
  const getScale = () => Math.min(stage.clientWidth / 260 || 1, stage.clientHeight / 190 || 1);
  const host: OverlayHost = {
    overlayEl: overlay,
    worldToStage: (wx, wy) => {
      const m = svg.getScreenCTM();
      const sr = stage.getBoundingClientRect();
      if (!m) return { sx: wx, sy: wy };
      const pt = new DOMPoint(wx, wy).matrixTransform(m);
      return { sx: pt.x - sr.left, sy: pt.y - sr.top };
    },
    stageToWorld: (cx, cy) => {
      const m = svg.getScreenCTM();
      if (!m) return { wx: 0, wy: 0 };
      const pt = new DOMPoint(cx, cy).matrixTransform(m.inverse());
      return { wx: pt.x, wy: pt.y };
    },
    getScale,
    getStageSize: () => ({ w: stage.clientWidth || 260, h: stage.clientHeight || 190 }),
    onViewChange: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  window.addEventListener('resize', () => listeners.forEach((fn) => fn()));

  return { layer: new LiveLayer(host), svg, rc: getRough(svg), status };
}

// 1. Ring states: pulse & idle
{
  const c = makeCard('Ring: pulse & idle', 'rings');
  c.svg.appendChild(
    sketch((seed) => [
      c.rc.circle(80, 95, 42, { seed, strokeWidth: 2.5, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
      c.rc.circle(180, 95, 42, { seed: seed + 1, strokeWidth: 2.5, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
    ]),
  );
  const pulse = c.layer.createTarget({ id: 'sb_pulse', x: 80, y: 95, size: 54 }, v2AriaTarget.sb_pulse!, 'sb_pulse', 'tap');
  const idle = c.layer.createTarget({ id: 'sb_idle', x: 180, y: 95, size: 54 }, v2AriaTarget.sb_idle!, 'sb_idle', 'tap');
  pulse.setMode('pulse');
  idle.setMode('idle');
  c.status.textContent = 'pulse (left) · idle (right)';
  pulse.el.addEventListener('click', () => { c.status.textContent = 'pulsing ring tapped'; });
  idle.el.addEventListener('click', () => { c.status.textContent = 'idle ring tapped'; });
}

// 2. Ring state: shared group ring with arrow-key navigation
{
  const c = makeCard('Ring: choice group', 'group');
  const opts = [
    { id: 'A', x: 66, label: v2AriaTarget.sb_group_a! },
    { id: 'B', x: 130, label: v2AriaTarget.sb_group_b! },
    { id: 'C', x: 194, label: v2AriaTarget.sb_group_c! },
  ];
  opts.forEach((o, i) => {
    c.svg.appendChild(
      sketch((seed) =>
        c.rc.rectangle(o.x - 18, 76, 36, 36, { seed: seed + i, strokeWidth: 2.2, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
      ),
    );
  });
  const handles = opts.map((o) => {
    const h = c.layer.createTarget({ id: o.id, x: o.x, y: 94, size: 44 }, o.label, 'sb_group', 'tap', o.id);
    h.el.classList.add('grouped');
    h.setMode('pulse');
    return h;
  });
  const ring = c.layer.createGroupRing('sb_group', 30, 56, 200, 76);
  ring.setPulse(true);
  c.status.textContent = 'picked: none';
  const ac = new AbortController();
  const loop = () => {
    void c.layer.waitChoice(handles, ac.signal).then((picked) => {
      c.status.textContent = `picked: ${picked.optionValue}`;
      loop();
    });
  };
  loop();
}

// 3. Gesture: tap
{
  const c = makeCard('Gesture: tap', 'tap');
  let count = 0;
  const drawBox = () => {
    const old = c.svg.querySelector('[data-box]');
    if (old) old.remove();
    const g = sketch((seed) => [
      c.rc.rectangle(100, 65, 60, 60, { seed, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
      c.rc.rectangle(100, 65, 60, 60, {
        seed: seed + 1,
        strokeWidth: 2.5,
        stroke: INK,
        ...(count % 2 === 1 ? { fill: FLOOR_COLOURS[1], fillStyle: 'hachure', hachureGap: 5 } : {}),
      }),
    ]);
    g.dataset.box = '1';
    c.svg.appendChild(g);
  };
  drawBox();
  const t = c.layer.createTarget({ id: 'sb_tap', x: 130, y: 95, size: 70 }, v2AriaTarget.sb_tap!, 'sb_tap', 'tap');
  t.setMode('pulse');
  c.status.textContent = 'taps: 0';
  t.el.addEventListener('click', () => {
    count++;
    drawBox();
    c.status.textContent = `taps: ${count}`;
  });
}

// 4. Gesture: hold
{
  const c = makeCard('Gesture: hold', 'hold');
  const barBg = sketch((seed) =>
    c.rc.rectangle(60, 82, 140, 26, { seed, strokeWidth: 2.2, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
  );
  const barFill = svgEl('rect', { x: 63, y: 85, width: 0, height: 20, fill: FLOOR_COLOURS[1] });
  c.svg.append(barBg, barFill);
  const h = c.layer.createTarget({ id: 'sb_hold', x: 130, y: 95, size: 62 }, v2AriaTarget.sb_hold!, 'sb_hold', 'hold');
  h.setMode('pulse');
  c.status.textContent = 'hold: 0%';
  const ac = new AbortController();
  void c.layer.waitHold(
    h,
    {
      durationMs: 900,
      onProgress: (p) => {
        barFill.setAttribute('width', String(Math.round(134 * p)));
        c.status.textContent = `hold: ${Math.round(p * 100)}%`;
      },
    },
    ac.signal,
  ).then(() => {
    h.setMode('idle');
    c.status.textContent = 'hold: done';
  });
}

// 5. Gesture: drag to
{
  const c = makeCard('Gesture: drag to', 'drag');
  const pad = sketch((seed) =>
    c.rc.rectangle(172, 70, 52, 52, { seed, strokeWidth: 2, stroke: INK, strokeLineDash: [6, 5], fill: PAPER, fillStyle: 'solid' }),
  );
  const token = sketch((seed) => [
    c.rc.circle(0, 0, 38, { seed, stroke: 'none', fill: PAPER, fillStyle: 'solid' }),
    c.rc.circle(0, 0, 38, { seed: seed + 1, strokeWidth: 2.5, stroke: INK, fill: FLOOR_COLOURS[5], fillStyle: 'hachure', hachureGap: 4 }),
  ]);
  token.setAttribute('transform', 'translate(62 96)');
  c.svg.append(pad, token);
  const d = c.layer.createTarget({ id: 'sb_drag', x: 62, y: 96, size: 52 }, v2AriaTarget.sb_drag!, 'sb_drag', 'drag');
  d.setMode('pulse');
  c.status.textContent = 'drag: waiting';
  const ac = new AbortController();
  void c.layer.waitDrag(
    d,
    {
      to: { x: 198, y: 96 },
      dropLabel: v2AriaTarget.sb_drop!,
      dropSize: 54,
      dropRadius: 56,
      onMove: (wx, wy) => token.setAttribute('transform', `translate(${wx.toFixed(1)} ${wy.toFixed(1)})`),
      onSnap: () => token.setAttribute('transform', 'translate(198 96)'),
    },
    ac.signal,
  ).then(() => {
    d.setMode('idle');
    c.status.textContent = 'drag: snapped';
  });
}

// 6. Gesture: turn
{
  const c = makeCard('Gesture: turn', 'turn');
  const wheel = svgEl('g');
  wheel.style.transformOrigin = '130px 95px';
  wheel.appendChild(
    sketch((seed) => [
      c.rc.circle(130, 95, 58, { seed, strokeWidth: 2.5, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
      c.rc.line(101, 95, 159, 95, { seed: seed + 1, strokeWidth: 2.5, stroke: INK }),
      c.rc.line(130, 66, 130, 124, { seed: seed + 2, strokeWidth: 2.5, stroke: INK }),
    ]),
  );
  c.svg.appendChild(wheel);
  const t = c.layer.createTarget({ id: 'sb_turn', x: 130, y: 95, size: 68 }, v2AriaTarget.sb_turn!, 'sb_turn', 'turn');
  t.setMode('pulse');
  c.status.textContent = 'stop: 0 of 4';
  c.layer.bindTurn(t, {
    stops: 5,
    initial: 0,
    valueText: (s) => `stop ${s} of 4`,
    onStop: (s) => {
      wheel.style.transform = `rotate(${s * 45}deg)`;
      c.status.textContent = `stop: ${s} of 4`;
    },
  });
}

// 7. Gesture: crank
{
  const c = makeCard('Gesture: crank', 'crank');
  const arm = svgEl('g');
  arm.style.transformOrigin = '130px 95px';
  arm.appendChild(
    sketch((seed) => [
      c.rc.circle(130, 95, 14, { seed, strokeWidth: 2.2, stroke: INK, fill: PAPER, fillStyle: 'solid' }),
      c.rc.line(130, 95, 174, 95, { seed: seed + 1, strokeWidth: 3, stroke: INK }),
      c.rc.circle(176, 95, 16, { seed: seed + 2, strokeWidth: 2.2, stroke: INK, fill: FLOOR_COLOURS[1], fillStyle: 'hachure', hachureGap: 3 }),
    ]),
  );
  c.svg.appendChild(arm);
  const cr = c.layer.createTarget({ id: 'sb_crank', x: 130, y: 95, size: 80 }, v2AriaTarget.sb_crank!, 'sb_crank', 'crank');
  cr.setMode('pulse');
  c.status.textContent = 'crank: 0.0s';
  c.layer.bindCrank(cr, {
    seconds: 10,
    onProgress: (sec, deg) => {
      arm.style.transform = `rotate(${deg.toFixed(0)}deg)`;
      c.status.textContent = sec >= 10 ? 'crank: done' : `crank: ${sec.toFixed(1)}s`;
      if (sec >= 10) cr.setMode('idle');
    },
  });
}
