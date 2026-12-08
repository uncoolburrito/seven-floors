import { expect, test } from '@playwright/test';

test('chapter 6: rules and power — raid, take dial 687, sheriff -9/20, tied hands 337/687, pond', async ({ page }) => {
  await page.goto('/world/?slide=c6_raid&fast=1');
  await page.getByTestId('raid-granary').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 4000 });
  await page.getByTestId('next').click();

  await page.getByTestId('bet-third').click();
  await page.getByTestId('run-take').click();
  await expect(page.getByTestId('take-haul')).toHaveText('his haul: 687', { timeout: 4000 });
  await expect(page.getByTestId('take-village')).toHaveText('the village is worth: 260');
  await page.getByTestId('next').click();

  await page.getByTestId('sheriff-run').click();
  await expect(page.getByTestId('sheriff-result')).toHaveText('The cheat: -9. An honest villager: 20.', { timeout: 4000 });
  await page.getByTestId('next').click();

  await expect(page.getByTestId('hands-haul')).toHaveText('his haul over twenty years: 337');
  await page.getByTestId('toggle-hands').click({ force: true });
  await expect(page.getByTestId('hands-haul')).toHaveText('his haul over twenty years: 687');
  await page.getByTestId('next').click();

  for (let i = 0; i < 8; i++) await page.getByTestId('pond-1').click();
  await expect(page.getByTestId('pond-tally')).toHaveText('you landed 7.5 · the other boats averaged 16.7');
  await page.getByTestId('pond-replay').click();
  for (let i = 0; i < 6; i++) await page.getByTestId('pond-1').click();
  await expect(page.getByTestId('pond-tally')).toHaveText('you landed 12 · the other boats averaged 12');
  await expect(page.getByTestId('next')).toBeVisible();
  await page.getByTestId('next').click();

  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('next')).toBeVisible();
});
