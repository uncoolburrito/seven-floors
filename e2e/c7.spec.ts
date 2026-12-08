import { expect, test } from '@playwright/test';

test('chapter 7: belief — clock, card sort, cascade 30, stuck 1, belief dial, wants', async ({ page }) => {
  await page.goto('/world/?slide=c7_clock&fast=1');
  await page.getByTestId('clock-cross').click();
  await page.getByTestId('next').click();

  const sortOrder: Array<[string, string]> = [
    ['mountain', 'rock'],
    ['money', 'tuesday'],
    ['border', 'tuesday'],
    ['gravity', 'rock'],
    ['company', 'tuesday'],
    ['nitrogen', 'rock'],
    ['tuesday', 'tuesday'],
    ['offside', 'tuesday'],
  ];
  for (const [card, bin] of sortOrder) {
    await page.getByTestId(`card-${card}`).click();
    await page.getByTestId(`bin-${bin}`).click();
  }
  await expect(page.getByTestId('next')).toBeVisible();
  await page.getByTestId('next').click();

  await page.getByTestId('bet-all').click();
  await page.getByTestId('pick-for-me').click();
  await expect(page.getByTestId('ladder-count')).toHaveText('30 of 30 have stopped', { timeout: 8000 });
  await page.getByTestId('next').click();

  await page.getByTestId('bet-nothing').click();
  await page.getByTestId('pick-for-me').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
  await page.getByTestId('next').click();

  const dial = page.getByTestId('dial-belief');
  await dial.fill('4');
  await dial.dispatchEvent('input');
  await expect(page.getByTestId('next')).toBeVisible();
  await page.getByTestId('next').click();

  await page.getByTestId('bet-ahead').click();
  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('next')).toBeVisible();
});
