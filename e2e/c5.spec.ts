import { expect, test } from '@playwright/test';

test('chapter 5: coordination — stranger, cheat 3 vs 20, town dial, coin ring, bank run, patches', async ({ page }) => {
  await page.goto('/world/?slide=c5_stranger&fast=1');
  await page.getByTestId('bet-trade').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 4000 });
  await page.getByTestId('next').click();

  await page.getByTestId('bet-honest').click();
  await expect(page.getByTestId('cheat-result')).toHaveText('The cheat: 3. An honest villager: 20.', { timeout: 6000 });
  await page.getByTestId('next').click();

  const dial = page.getByTestId('dial-town');
  for (const [idx, val] of ['3', '3', '16', '28', '30'].entries()) {
    await dial.fill(String(idx));
    await dial.dispatchEvent('input');
    await expect(page.getByTestId('town-bars')).toHaveText(`cheat: ${val} · honest: 20`);
  }
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
  await page.getByTestId('next').click();

  await page.getByTestId('pick-for-me').click();
  await page.getByTestId('pick-for-me').click();
  await page.getByTestId('bet-1').click();
  await page.getByTestId('drop-coin').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 6000 });
  await page.getByTestId('next').click();

  await page.getByTestId('deposit-all').click();
  await expect(page.getByTestId('lend-vault')).toBeVisible({ timeout: 4000 });
  await page.getByTestId('lend-vault').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 4000 });
  await page.getByTestId('next').click();

  await page.getByTestId('bet-line').click();
  await expect(page.getByTestId('run-closed')).toHaveText('CLOSED', { timeout: 4000 });
  await page.getByTestId('next').click();

  await page.getByTestId('toggle-lender').click({ force: true });
  await page.getByTestId('replay-rumour').click();
  await page.getByTestId('toggle-insurance').click({ force: true });
  await page.getByTestId('replay-rumour').click();
  await expect(page.getByTestId('next')).toBeVisible();
  await page.getByTestId('next').click();

  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('next')).toBeVisible();
});
