/**
 * Sketchbook spec (Addition 5): covers the three ring states (pulse, idle, group)
 * and all five gestures — especially drag-to, turn, and crank.
 */
import { expect, test } from '@playwright/test';

test('v2 sketchbook shows all 3 ring states and all 5 live gestures', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/world/v2/sketchbook/?fast=1&reduce-motion');
  await page.waitForFunction(() => !!document.querySelector('[data-testid="demo-rings-state"]'));
  await page.evaluate(() => document.fonts.ready);

  // Ring states present
  await expect(page.locator('[aria-label="pulsing ring sample"]')).toHaveAttribute('data-live', 'pulse');
  await expect(page.locator('[aria-label="idle ring sample"]')).toHaveAttribute('data-live', 'idle');
  await expect(page.locator('[data-ring="sb_group"]')).toHaveAttribute('data-on', 'pulse');

  // Choice group supports arrow-key navigation
  await page.getByRole('button', { name: 'choice option A' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'choice option B' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('demo-group-state')).toHaveText('picked: B');

  // Gesture: tap
  await page.getByRole('button', { name: 'tap square' }).click();
  await expect(page.getByTestId('demo-tap-state')).toHaveText('taps: 1');

  // Gesture: hold
  const holdBtn = page.getByRole('button', { name: 'hold bar' });
  const hBox = (await holdBtn.boundingBox())!;
  await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
  await page.mouse.down();
  await expect(page.getByTestId('demo-hold-state')).toHaveText('hold: done', { timeout: 4000 });
  await page.mouse.up();

  // Gesture: drag-to (pointer drag onto destination pad)
  const dragBtn = page.getByRole('button', { name: 'draggable token' });
  const dropBtn = page.getByRole('button', { name: 'drop target' });
  const dBox = (await dragBtn.boundingBox())!;
  const pBox = (await dropBtn.boundingBox())!;
  await page.mouse.move(dBox.x + dBox.width / 2, dBox.y + dBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(pBox.x + pBox.width / 2, pBox.y + pBox.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByTestId('demo-drag-state')).toHaveText('drag: snapped');

  // Gesture: turn (click + arrow keys + circular drag)
  const turn = page.getByRole('slider', { name: 'turn dial' });
  await turn.click();
  await expect(page.getByTestId('demo-turn-state')).toHaveText('stop: 1 of 4');
  await turn.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('demo-turn-state')).toHaveText('stop: 2 of 4');
  const tBox = (await turn.boundingBox())!;
  const tcx = tBox.x + tBox.width / 2;
  const tcy = tBox.y + tBox.height / 2;
  // 90° clockwise drag crosses two 40° stops (2 -> 4).
  await page.mouse.move(tcx + 28, tcy);
  await page.mouse.down();
  await page.mouse.move(tcx, tcy + 28, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('demo-turn-state')).toHaveText('stop: 4 of 4');
  // 90° counter-clockwise drag moves back two stops (4 -> 2).
  await page.mouse.move(tcx, tcy + 28);
  await page.mouse.down();
  await page.mouse.move(tcx + 28, tcy, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('demo-turn-state')).toHaveText('stop: 2 of 4');

  // Gesture: crank (circular pointer drag + Space hold under ?fast=1 -> 1.0s)
  const crank = page.getByRole('button', { name: 'crank handle' });
  await crank.scrollIntoViewIfNeeded();
  const cBox = (await crank.boundingBox())!;
  const ccx = cBox.x + cBox.width / 2;
  const ccy = cBox.y + cBox.height / 2;
  await page.mouse.move(ccx + 30, ccy);
  await page.mouse.down();
  for (let i = 1; i <= 14; i++) {
    const a = i * 0.45;
    await page.mouse.move(ccx + Math.cos(a) * 30, ccy + Math.sin(a) * 30);
    await page.waitForTimeout(30);
  }
  await page.mouse.up();
  const afterDrag = await page.getByTestId('demo-crank-state').textContent();
  expect(afterDrag).not.toBe('crank: 0.0s');

  await crank.focus();
  await page.keyboard.down('Space');
  await expect(page.getByTestId('demo-crank-state')).toHaveText('crank: done', { timeout: 5000 });
  await page.keyboard.up('Space');
});
