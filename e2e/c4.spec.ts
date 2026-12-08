import { expect, test } from '@playwright/test';

test('chapter 4: work — pin alone, 48,000, market share, break to 0', async ({ page }) => {
  await page.goto('/world/?slide=c4_alone&fast=1');
  for (let i = 0; i < 18; i++) await page.getByTestId('pin-step-btn').click();
  await expect(page.getByTestId('pin-count')).toHaveText('pins made: 1');
  await page.getByTestId('next').click();

  await page.getByTestId('bet-48000').click();
  await expect(page.getByTestId('split-count')).toHaveText('48,000 pins a day', { timeout: 5000 });
  await page.getByTestId('next').click();

  const dial = page.getByTestId('dial-market');
  const expected = ['0.2', '1.0', '2.1', '10', '21', '52'];
  for (let i = 0; i < expected.length; i++) {
    await dial.fill(String(i));
    await dial.dispatchEvent('input');
    await expect(page.getByTestId('market-busy')).toContainText(`${expected[i]}%`);
  }
  await dial.fill('6');
  await dial.dispatchEvent('input');
  await expect(page.getByTestId('market-busy')).toHaveText('your ten specialists are busy all day');
  await page.getByTestId('next').click();

  await page.getByTestId('send-home').click();
  await expect(page.getByTestId('break-count')).toHaveText('0 pins today');
  await page.getByTestId('next').click();

  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('next')).toBeVisible();
});
