import { expect, test } from '@playwright/test';

test('chapter 8: press play — loop, rule switch 5x, slack 1.40..1.00 & 1/5/16/24, toast', async ({ page }) => {
  await page.goto('/world/?slide=c8_loop&fast=1');
  const hold = page.getByTestId('hold-loop');
  await hold.dispatchEvent('pointerdown');
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 6000 });
  await hold.dispatchEvent('pointerup');
  await page.getByTestId('next').click();

  await expect(page.getByTestId('switch-harvest')).toHaveText('harvest: 1×');
  await page.getByTestId('toggle-rule').click({ force: true });
  await expect(page.getByTestId('switch-harvest')).toHaveText('harvest: 5×');
  await page.getByTestId('next').click();

  const dial = page.getByTestId('dial-slack');
  for (const [idx, price] of ['1.40', '1.20', '1.10', '1.00'].entries()) {
    await dial.fill(String(idx));
    await dial.dispatchEvent('input');
    await expect(page.getByTestId('slack-price')).toHaveText(`a slice costs ${price}`);
  }
  await page.getByTestId('bet-all').click();
  for (const [idx, failed] of ['1', '5', '16', '24'].entries()) {
    await dial.fill(String(idx));
    await dial.dispatchEvent('input');
    await page.getByTestId('send-shock').click();
    await expect(page.getByTestId('slack-count')).toHaveText(`${failed} of 24 stopped`, { timeout: 5000 });
  }
  await page.getByTestId('next').click();

  await page.getByTestId('push-lever').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
});
