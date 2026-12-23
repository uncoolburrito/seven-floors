import { expect, test } from '@playwright/test';

test.describe('V0 keyboard and focus rules', () => {
  test('a: pressing Enter twice quickly across a slide change into a bet records no bet', async ({ page }) => {
    await page.goto('/world/?slide=c1_valve&fast=1');
    const dial = page.getByTestId('dial-gas');
    await dial.fill('3');
    await dial.dispatchEvent('input');
    await expect(page.getByTestId('next')).toBeVisible();

    // Advance out of c1_valve straight into c1_crank (which opens on a bet)
    await page.getByTestId('next').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(20);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);

    const state = await page.evaluate(() => ({
      slideId: window.__game?.slideId,
      bet: window.__game?.store.getBet('c1_crank'),
      activeTag: document.activeElement?.tagName,
      activeClass: document.activeElement?.className,
    }));
    expect(state.slideId).toBe('c1_crank');
    expect(state.bet).toBeUndefined();
    expect(state.activeTag).toBe('DIV');
    expect(state.activeClass).toContain('words-top');
    await expect(page.getByTestId('bet-25m')).toBeEnabled();
  });

  test('b: holding Enter for two seconds from the title advances once', async ({ page }) => {
    await page.goto('/world/');
    await expect(page.getByTestId('next')).toBeVisible();
    await page.keyboard.down('Enter');
    const start = Date.now();
    while (Date.now() - start < 2000) {
      await page.evaluate(() => {
        const target = document.activeElement ?? document;
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', repeat: true, bubbles: true, cancelable: true }));
      });
      await page.waitForTimeout(100);
    }
    await page.keyboard.up('Enter');
    await page.waitForTimeout(150);

    const slideId = await page.evaluate(() => window.__game?.slideId);
    expect(slideId).toBe('c0_story');
  });

  test('c: holding Space on crank-mash until unlock and keeping held stays on the crank', async ({ page }) => {
    await page.goto('/world/?slide=c1_crank&fast=1');
    await page.getByTestId('bet-25m').click();
    const crank = page.getByTestId('crank-mash');
    await expect(crank).toBeVisible();
    await crank.focus();

    await page.keyboard.down('Space');
    await expect(page.getByTestId('burn-diesel')).toBeVisible({ timeout: 5000 });
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => {
        const target = document.activeElement ?? document;
        target.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', repeat: true, bubbles: true, cancelable: true }));
      });
      await page.waitForTimeout(80);
    }
    await page.keyboard.up('Space');
    await page.waitForTimeout(150);

    expect(await page.evaluate(() => window.__game?.slideId)).toBe('c1_crank');
    await expect(page.getByTestId('burn-diesel')).toBeVisible();
    await expect(page.getByTestId('next')).toHaveCount(0);
  });

  test('c (Continue while Space held): holding Space on hold-harvest does not steal focus or advance', async ({ page }) => {
    await page.goto('/world/?slide=c1_recipe&fast=1');
    await page.getByTestId('use-recipe').click();
    const hold = page.getByTestId('hold-harvest');
    await expect(hold).toBeVisible();
    await hold.focus();

    await page.keyboard.down('Space');
    await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);
    await page.keyboard.up('Space');
    await page.waitForTimeout(150);

    expect(await page.evaluate(() => window.__game?.slideId)).toBe('c1_recipe');
    await expect(page.getByTestId('next')).not.toBeFocused();
  });

  test('ArrowRight does not jump to Continue while another control has focus', async ({ page }) => {
    await page.goto('/world/?slide=c1_valve&fast=1');
    const dial = page.getByTestId('dial-gas');
    await dial.fill('3');
    await dial.dispatchEvent('input');
    await expect(page.getByTestId('next')).toBeVisible();

    await dial.focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => window.__game?.slideId)).toBe('c1_valve');
  });

  test('Enter or Space continues from a slider, and the right arrow still moves it', async ({ page }) => {
    for (const key of ['Enter', 'Space']) {
      await page.goto('/world/?slide=c1_valve&fast=1');
      const dial = page.getByTestId('dial-gas');
      await dial.focus();
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
      await expect(page.getByTestId('next')).toBeVisible();
      await expect(dial).toBeFocused();

      await page.keyboard.press('ArrowRight');
      expect(await dial.inputValue()).toBe('4');
      expect(await page.evaluate(() => window.__game?.slideId)).toBe('c1_valve');

      await page.keyboard.press(key);
      await expect.poll(() => page.evaluate(() => window.__game?.slideId)).toBe('c1_crank');
    }
  });

  test('after a bet made with Enter, Enter continues', async ({ page }) => {
    await page.goto('/world/?slide=c1_work&fast=1');
    const bet = page.getByTestId('bet-bit');
    await expect(bet).toBeVisible();
    await bet.focus();

    // A real press lasts about 90 ms, so Continue appears while Enter is still down
    // and focus is left on a bet button that has just been switched off.
    await page.keyboard.down('Enter');
    await page.waitForTimeout(90);
    await page.keyboard.up('Enter');
    await expect(page.getByTestId('next')).toBeVisible();
    expect(await page.evaluate(() => window.__game?.slideId)).toBe('c1_work');

    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => window.__game?.slideId)).toBe('c1_recipe');
  });

  test('after a hold finished with Space, a fresh Space continues', async ({ page }) => {
    await page.goto('/world/?slide=c1_recipe&fast=1');
    await page.getByTestId('use-recipe').click();
    const hold = page.getByTestId('hold-harvest');
    await expect(hold).toBeVisible();
    await hold.focus();

    await page.keyboard.down('Space');
    await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(200);
    await page.keyboard.up('Space');
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.__game?.slideId)).toBe('c1_recipe');

    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window.__game?.slideId)).toBe('c1_valve');
  });

  test('the picture stops refusing to scroll once the ten seconds are cranked', async ({ page }) => {
    await page.goto('/world/?slide=c1_crank&fast=1');
    const picture = page.locator('.stage-wrap');
    await expect(picture).toHaveCSS('touch-action', 'none');

    await page.getByTestId('bet-25m').click();
    const crank = page.getByTestId('crank-mash');
    await crank.dispatchEvent('pointerdown');
    await expect(page.getByTestId('burn-diesel')).toBeVisible({ timeout: 5000 });
    await crank.dispatchEvent('pointerup');
    await expect(picture).not.toHaveCSS('touch-action', 'none');
  });

  test('mashing crank-mash repeatedly counts as cranking', async ({ page }) => {
    await page.goto('/world/?slide=c1_crank&fast=1');
    await page.getByTestId('bet-25m').click();
    const crank = page.getByTestId('crank-mash');
    await expect(crank).toBeVisible();

    for (let i = 0; i < 14; i++) {
      await crank.click();
      await page.waitForTimeout(90);
    }
    await expect(page.getByTestId('burn-diesel')).toBeVisible({ timeout: 3000 });
  });
});
