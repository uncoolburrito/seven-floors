/**
 * The experience checks: does it feel like a game, measured.
 *
 * v1 passed every check it had, because every check it had was about words and numbers.
 * A sentence in a text column satisfies those. These checks look at the picture, the layout
 * and what can be touched. They are section 9 of docs/HANDOFF-v2.md, as code.
 *
 * They need nothing from the game except the hooks in section 5.6:
 *
 *   html[data-beat] [data-step] [data-done]           where the player is
 *   [data-testid="stage" | "caption" | "dock" | "continue" | "rail"]
 *   [data-live="pulse" | "idle"]                      everything that answers a tap, and nothing else
 *   [data-ring-group="…"]                             options of one choice share a group
 *   [data-note]                                       a sentence pinned to the stage
 *   [data-label]                                      a name or a count on a thing
 *
 * Use them in every v2 spec. Open the page with ?reduce-motion so the line boil does not
 * count as change. e2e/v2/frame-reference.spec.ts runs them all against docs/frame-reference.html.
 */
import { expect, type Page } from '@playwright/test';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The four windows every beat is checked in. */
export const WINDOWS = {
  laptop: { width: 1366, height: 650 },
  desktop: { width: 1280, height: 800 },
  phone: { width: 390, height: 844 },
  shortPhone: { width: 390, height: 700 },
} as const;

/** Words allowed on screen at once: aim for 40, never more than this. */
export const WORD_LIMIT = 45;
/** The stage is at least this share of the window. */
export const STAGE_SHARE = 0.4;
/** The smallest thing a finger can be asked to hit, in CSS pixels. */
export const MIN_TARGET = 44;

const round = (b: Box): Box => ({
  x: Math.round(b.x),
  y: Math.round(b.y),
  width: Math.round(b.width),
  height: Math.round(b.height),
});

async function boxOf(page: Page, testid: string): Promise<Box> {
  const box = await page.getByTestId(testid).boundingBox();
  expect(box, `[data-testid="${testid}"] is on the page`).not.toBeNull();
  return round(box!);
}

/**
 * One beat, one screen: nothing scrolls, in either direction, and nothing is cut off.
 * The body and every box around the stage are measured too, because a page that hides or
 * scrolls its overflow inside a container reports a tidy document size.
 */
export async function expectOneScreen(page: Page): Promise<void> {
  const size = await page.evaluate(() => {
    let scrollW = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    let scrollH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    const spills: string[] = [];
    let el = document.querySelector<HTMLElement>('[data-testid="stage"]')?.parentElement ?? null;
    while (el && el !== document.body) {
      if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) {
        spills.push(`${el.tagName.toLowerCase()}.${el.className}: ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
      }
      el = el.parentElement;
    }
    return { scrollW, scrollH, spills, w: window.innerWidth, h: window.innerHeight };
  });
  expect(size.scrollH, 'the page is no taller than the window').toBeLessThanOrEqual(size.h);
  expect(size.scrollW, 'the page is no wider than the window').toBeLessThanOrEqual(size.w);
  expect(size.spills, 'no box around the stage holds more than it can show').toEqual([]);
  for (const id of ['caption', 'stage', 'rail', 'dock']) {
    const box = await boxOf(page, id);
    expect(box.y, `${id} starts inside the window`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${id} ends inside the window`).toBeLessThanOrEqual(size.h);
    expect(box.x + box.width, `${id} fits the window's width`).toBeLessThanOrEqual(size.w);
  }
}

/** Where the stage and the dock are. Keep one of these per test and pass it to expectFrameSteady on every beat. */
export interface FrameMemo {
  stage?: Box;
  dock?: Box;
}

/** The stage and the dock are where they were on every earlier beat, and Continue sits in the middle of the dock. */
export async function expectFrameSteady(page: Page, memo: FrameMemo): Promise<void> {
  const stage = await boxOf(page, 'stage');
  const dock = await boxOf(page, 'dock');
  if (memo.stage) expect(stage, 'the stage has not moved or changed size').toEqual(memo.stage);
  if (memo.dock) expect(dock, 'the dock has not moved').toEqual(memo.dock);
  memo.stage = stage;
  memo.dock = dock;

  const cont = page.getByTestId('continue');
  if (await cont.isVisible()) {
    const box = (await cont.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - (dock.x + dock.width / 2)), 'Continue is centred in the dock').toBeLessThanOrEqual(12);
    expect(box.y, 'Continue is inside the dock').toBeGreaterThanOrEqual(dock.y - 2);
    expect(box.y + box.height, 'Continue is inside the dock').toBeLessThanOrEqual(dock.y + dock.height + 2);
  }
}

/** The stage's share of the window. */
export async function stageShare(page: Page): Promise<number> {
  const stage = await boxOf(page, 'stage');
  const view = page.viewportSize()!;
  return (stage.width * stage.height) / (view.width * view.height);
}

export async function expectStageBigEnough(page: Page, min: number = STAGE_SHARE): Promise<void> {
  expect(await stageShare(page), `the stage is at least ${min * 100}% of the window`).toBeGreaterThanOrEqual(min);
}

/** The ring groups that are pulsing now. A lone target is its own group. */
export async function pulsing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const groups = new Set<string>();
    document.querySelectorAll<HTMLElement>('[data-live="pulse"]').forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const shown = r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      if (shown) groups.add(el.dataset.ringGroup ?? el.dataset.testid ?? el.getAttribute('aria-label') ?? `target-${i}`);
    });
    return [...groups];
  });
}

/**
 * There is exactly one way forward and the player can see it.
 * While a beat is being played it is on the stage. When the beat is done it is Continue.
 */
export async function expectOneWayForward(page: Page): Promise<void> {
  const groups = await pulsing(page);
  expect(groups, 'exactly one thing, or one choice, is pulsing').toHaveLength(1);
  const done = (await page.locator('html').getAttribute('data-done')) === 'true';
  const continuePulses = (await page.getByTestId('continue').getAttribute('data-live')) === 'pulse';
  if (done) expect(continuePulses, 'the beat is done, so the thing pulsing is Continue').toBe(true);
  else expect(continuePulses, 'the beat is not done, so Continue is not on offer').toBe(false);
}

/**
 * Nothing looks touchable unless it is, and everything touchable can be touched.
 *  - A pointer cursor appears only on live targets, the dock, the top bar and the building in the rail.
 *  - Every live target is at least 44 px each way and is really the thing under its own middle.
 */
export async function expectHonestTargets(page: Page, minSize: number = MIN_TARGET): Promise<void> {
  const report = await page.evaluate((min) => {
    const allowed = '[data-live], [data-testid="dock"], [data-testid="building"], header, [data-bar]';
    const liars: string[] = [];
    const broken: string[] = [];
    const name = (el: Element): string =>
      `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.getAttribute('aria-label') ? `[${el.getAttribute('aria-label')}]` : ''}`;
    document.querySelectorAll<HTMLElement | SVGElement>('body *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (getComputedStyle(el).cursor === 'pointer' && !el.closest(allowed)) liars.push(name(el));
    });
    document.querySelectorAll<HTMLElement>('[data-live]').forEach((el) => {
      if (el.matches('[data-testid="continue"]')) return;
      const r = el.getBoundingClientRect();
      if (r.width < min - 0.5 || r.height < min - 0.5) broken.push(`${name(el)} is ${Math.round(r.width)} by ${Math.round(r.height)}`);
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!hit || !(hit === el || el.contains(hit))) broken.push(`${name(el)} is covered by ${hit ? name(hit) : 'nothing'}`);
    });
    return { liars, broken };
  }, minSize);
  expect(report.liars, 'things with a pointer cursor that are not live').toEqual([]);
  expect(report.broken, 'live targets too small to hit, or covered').toEqual([]);
}

/** Every control is in the picture, on the thing it controls. Only the dock, the top bar and the rail sit outside. */
export async function expectControlsOnStage(page: Page): Promise<void> {
  const stray = await page.evaluate(() => {
    const stage = document.querySelector('[data-testid="stage"]')!.getBoundingClientRect();
    const out: string[] = [];
    document.querySelectorAll<HTMLElement>('[data-live]').forEach((el) => {
      if (el.closest('[data-testid="dock"], [data-testid="rail"], header, [data-bar]')) return;
      const r = el.getBoundingClientRect();
      const inside = r.left >= stage.left - 1 && r.right <= stage.right + 1 && r.top >= stage.top - 1 && r.bottom <= stage.bottom + 1;
      if (!inside) out.push(el.getAttribute('aria-label') ?? el.tagName);
    });
    document.querySelectorAll<HTMLElement>('[data-note]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return;
      const inside = r.left >= stage.left - 1 && r.right <= stage.right + 1 && r.top >= stage.top - 1 && r.bottom <= stage.bottom + 1;
      if (!inside) out.push(`note "${(el.textContent ?? '').slice(0, 30)}"`);
    });
    return out;
  });
  expect(stray, 'controls and notes that are not inside the stage').toEqual([]);
}

/** Words on screen now: the caption and every note. Labels, counts and the one-breath sentence are not counted. */
export async function wordsOnScreen(page: Page): Promise<number> {
  return page.evaluate(() => {
    const visible = (el: Element): boolean => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    let text = '';
    const caption = document.querySelector('[data-testid="caption"]');
    if (caption && visible(caption)) text += ` ${caption.textContent ?? ''}`;
    document.querySelectorAll('[data-note]').forEach((el) => {
      if (visible(el)) text += ` ${el.textContent ?? ''}`;
    });
    return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  });
}

export async function expectFewWords(page: Page, max: number = WORD_LIMIT): Promise<void> {
  expect(await wordsOnScreen(page), `no more than ${max} words on screen`).toBeLessThanOrEqual(max);
}

/** The caption's words fit the caption's slot. */
export async function expectCaptionFits(page: Page): Promise<void> {
  const over = await page.evaluate(() => {
    const slot = document.querySelector<HTMLElement>('[data-testid="caption"]')!;
    const range = document.createRange();
    range.selectNodeContents(slot);
    return Math.round(range.getBoundingClientRect().height - slot.getBoundingClientRect().height);
  });
  expect(over, 'the caption is no taller than its slot').toBeLessThanOrEqual(0);
}

/**
 * A picture of the stage's drawing, to compare with a later one.
 * Notes, labels, rings and the live targets' own overlays are hidden while it is taken:
 * the question is whether the world changed, and a new sentence is not the world changing.
 */
export async function stageShot(page: Page): Promise<Buffer> {
  const hide = await page.addStyleTag({
    content:
      '[data-testid="stage"] [data-note], [data-testid="stage"] [data-label], [data-testid="stage"] [data-ring], ' +
      '[data-testid="stage"] [data-live], [data-testid="stage"] [data-ring-group] { visibility: hidden !important; }',
  });
  try {
    return await page.getByTestId('stage').screenshot({ animations: 'disabled', caret: 'hide' });
  } finally {
    await hide.evaluate((el) => (el as Element).remove());
  }
}

/**
 * The share of the stage that looks different between two pictures, 0 to 1.
 * A pixel counts as different when its brightness has moved by more than `tolerance` out of 255.
 */
export async function changedShare(page: Page, before: Buffer, after: Buffer, tolerance = 40): Promise<number> {
  return page.evaluate(
    async ({ a, b, tol }) => {
      const load = (src: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('could not read the picture'));
          img.src = src;
        });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.min(ia.width, ib.width);
      const h = Math.min(ia.height, ib.height);
      const data = (img: HTMLImageElement): Uint8ClampedArray => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      };
      const da = data(ia);
      const db = data(ib);
      let changed = 0;
      for (let i = 0; i < da.length; i += 4) {
        const la = 0.299 * da[i]! + 0.587 * da[i + 1]! + 0.114 * da[i + 2]!;
        const lb = 0.299 * db[i]! + 0.587 * db[i + 1]! + 0.114 * db[i + 2]!;
        if (Math.abs(la - lb) > tol) changed++;
      }
      return changed / (w * h);
    },
    { a: `data:image/png;base64,${before.toString('base64')}`, b: `data:image/png;base64,${after.toString('base64')}`, tol: tolerance },
  );
}

/**
 * Something happened in the picture. Take stageShot() when the beat starts and call this at the
 * moment its event has just happened (the verdict, the run, the crash), not after things have
 * been put back. v1's median beat changed 1.1% of a far smaller stage, and nine beats changed
 * nothing. The floor here is 1%; pass a lower `min` only for a beat whose event is truly small.
 */
export async function expectStageChanged(page: Page, before: Buffer, min = 0.01): Promise<void> {
  const share = await changedShare(page, before, await stageShot(page));
  expect(share, `at least ${min * 100}% of the stage looks different`).toBeGreaterThanOrEqual(min);
}

/**
 * Decoration does not answer a tap. Clicks a grid of points on the stage that are on no live target
 * and checks that neither the step nor the picture changes.
 */
export async function expectDecorationInert(page: Page, points = 12): Promise<void> {
  const spots = await page.evaluate((n) => {
    const stage = document.querySelector('[data-testid="stage"]')!.getBoundingClientRect();
    const live = [...document.querySelectorAll('[data-live]')].map((el) => el.getBoundingClientRect());
    const out: Array<{ x: number; y: number }> = [];
    const cols = 4;
    const rows = Math.ceil(n / cols);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = stage.left + ((c + 0.5) / cols) * stage.width;
        const y = stage.top + ((r + 0.5) / rows) * stage.height;
        const onLive = live.some((b) => x >= b.left - 12 && x <= b.right + 12 && y >= b.top - 12 && y <= b.bottom + 12);
        if (!onLive) out.push({ x, y });
      }
    }
    return out;
  }, points);
  expect(spots.length, 'there are places on the stage that are not live targets').toBeGreaterThan(0);
  const step = await page.locator('html').getAttribute('data-step');
  for (const spot of spots) {
    await page.mouse.move(spot.x, spot.y);
    await page.waitForTimeout(60);
    const before = await stageShot(page);
    await page.mouse.click(spot.x, spot.y);
    await page.waitForTimeout(250);
    expect(await page.locator('html').getAttribute('data-step'), 'a click on decoration does not move the beat on').toBe(step);
    expect(await changedShare(page, before, await stageShot(page)), 'a click on decoration changes nothing in the picture').toBeLessThan(0.001);
  }
}

/** Every standing check, in one call. Use it at the start of each step and again when the beat is done. */
export async function expectFeel(page: Page, memo: FrameMemo): Promise<void> {
  await expectOneScreen(page);
  await expectFrameSteady(page, memo);
  await expectStageBigEnough(page);
  await expectCaptionFits(page);
  await expectFewWords(page);
  await expectOneWayForward(page);
  await expectHonestTargets(page);
  await expectControlsOnStage(page);
}
