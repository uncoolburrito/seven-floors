import { expect, test } from '@playwright/test';

test('chapter 0: title to empty lot plus notes & sketchbook', async ({ page }) => {
  await page.goto('/world/?fast=1');
  await expect(page.locator('h1')).toHaveText('SEVEN FLOORS');

  // Check sketchbook and notes pages load cleanly
  const sb = await page.request.get('/world/sketchbook/');
  expect(sb.ok()).toBe(true);
  const notes = await page.request.get('/world/notes/');
  expect(notes.ok()).toBe(true);

  await page.getByTestId('next').click();
  await expect(page.getByTestId('story-toaster')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByTestId('story-toaster').click();
  await expect(page.getByTestId('next')).toBeVisible();
  await page.getByTestId('next').click();

  await page.getByTestId('plug-in').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 10000 });
  await page.getByTestId('next').click();

  await page.getByTestId('tap-lot').click();
  await expect(page.getByTestId('next')).toBeVisible();
});

test('no horizontal overflow at 390x844 mobile on title and sketchbook', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/world/?fast=1');
  const over1 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(over1).toBe(false);

  await page.goto('/world/sketchbook/?reduce-motion=1');
  const over2 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(over2).toBe(false);

  await page.goto('/world/notes/');
  const over3 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(over3).toBe(false);
});

test('saves progress in localStorage and resumes cleanly on reload or revisit', async ({ page }) => {
  await page.goto('/world/?slide=c4_alone&fast=1');
  await expect(page.getByTestId('pin-step-btn')).toBeVisible();

  // Reloading keeps exact slide via ?slide= sync
  await page.reload();
  await expect(page.getByTestId('pin-step-btn')).toBeVisible();

  // Revisiting bare /world/ offers "pick up where you left off" and jumps back to c4_alone
  await page.goto('/world/?fast=1');
  const cont = page.getByTestId('continue-game');
  await expect(cont).toBeVisible();
  await cont.click();
  await expect(page.getByTestId('pin-step-btn')).toBeVisible();
});

test('building HUD reveals unlocked floor titles on hover without spoiling unreached floors', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/world/?slide=c6_raid&fast=1');

  const f3 = page.locator('.hud-building-svg rect[aria-label="Floor 3: Know-how"]');
  await expect(f3).toBeVisible();
  await f3.hover();
  const tip = page.getByTestId('hud-tooltip');
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('Floor 3: Know-how');

  // Unreached Floor 7 must not have an interactive label or reveal its title on hover
  await expect(page.locator('.hud-building-svg rect[aria-label*="Belief"]')).toHaveCount(0);
  const svgBox = await page.locator('.hud-building-svg').boundingBox();
  expect(svgBox).not.toBeNull();
  // Floor 7 sits at y ≈ 20..30 inside viewBox 240x112 (rendered 260x122)
  await page.mouse.move(svgBox!.x + svgBox!.width / 2, svgBox!.y + (25 / 112) * svgBox!.height);
  await expect(tip).toBeHidden();
});

test('hollow and gapped stage SVG targets accept real mouse clicks mid-boil', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/world/?slide=c0_q');
  const lot = page.getByTestId('tap-lot');
  const box = await lot.boundingBox();
  expect(box).not.toBeNull();
  // Real mouse press overlapping 140ms line-boil cadence inside the hollow center of empty_lot
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(160);
  await page.mouse.up();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
});
