import { test, expect } from '@playwright/test';

const route = '/projects/futureproof';

test('the home FishMail selection leads to a private reduced-motion preview on a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const requests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/fishmail')) requests.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.locator('.keys .key').nth(1).tap();
  await expect(page.locator('h1')).toHaveText('FishMail');
  await page.locator('.detail').tap();
  await expect(page).toHaveURL(route);
  const preview = page.locator('.aquarium-window');
  await expect(preview).toHaveAttribute('data-still', 'true');
  const fish = page.getByRole('radio', { name: 'Albacore tuna' });
  await fish.tap();
  await expect(fish).toBeChecked();
  await page.getByRole('button', { name: 'Preview delivery' }).tap();
  await expect(preview).toHaveAttribute('data-phase', 'opened');
  await expect(page.locator('.mail-bubble')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.mail-status')).toContainText('See you after the talk?');
  await page.getByRole('button', { name: 'Reset preview' }).tap();
  await expect(preview).toHaveAttribute('data-phase', 'ready');
  await expect(page.getByRole('link', { name: 'Try FishMail' })).toHaveAttribute('href', '/fishmail');
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page.locator('h1')).toHaveText('FishMail');
});

test.describe('aquarium motion', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('swimming, pausing, completing and replaying use the bundled art', async ({ page }) => {
    test.setTimeout(22000);
    await page.setViewportSize({ width: 1220, height: 850 });
    const art = page.waitForResponse(response => response.url().includes('/pnw-fish-swim-'));
    await page.goto(route);
    expect((await art).ok()).toBeTruthy();
    await page.getByRole('radio', { name: 'Sockeye salmon' }).press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Tiger rockfish' })).toBeChecked();
    const fish = page.locator('.mail-courier');
    const initial = await fish.boundingBox();
    await page.getByRole('button', { name: 'Preview delivery' }).press('Enter');
    await expect.poll(async () => (await fish.boundingBox()).x).toBeGreaterThan(initial.x + 12);
    await page.getByRole('button', { name: 'Pause aquarium' }).click();
    await expect(page.locator('.mail-status')).toHaveText('Preview paused.');
    await expect(fish).toHaveCSS('animation-play-state','paused');
    await page.getByRole('button', { name: 'Resume aquarium' }).click();
    await expect(page.locator('.mail-bubble')).toBeVisible({ timeout: 7500 });
    expect((await fish.boundingBox()).x).toBeGreaterThan(initial.x + 120);
    await page.getByRole('button', { name: 'Replay delivery' }).click();
    await page.getByRole('button', { name: 'Show note' }).click();
    await expect(page.locator('.mail-bubble')).toBeVisible();
    await page.getByRole('radio', { name: 'Lingcod' }).click();
    await expect(page.locator('.mail-bubble')).toHaveCount(0);
  });
});

test('programme and aquarium images enlarge and return focus', async ({ page }) => {
  await page.goto(route + '#futureproof-feature');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(page.locator('#futureproof-feature')).toBeInViewport();
  const programme = page.getByRole('link', { name: 'Enlarge screenshot of Festival programme' });
  await programme.tap();
  const position = await page.evaluate(() => scrollY);
  const dialog = page.getByRole('dialog', { name: 'Futureproof Festival and FishMail' });
  await expect(dialog.locator('img')).toHaveAttribute('src', '/futureproof-companion-dark.webp');
  await dialog.getByRole('button',{name:'Next image'}).tap();
  await expect(dialog.locator('img')).toHaveAttribute('src', '/fishmail-demo-hero.webp');
  await page.keyboard.press('Escape');
  await expect(programme).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(position, 0);
});

test.describe('basic festival page', () => {
  test.use({ javaScriptEnabled: false });
  test('the pre-rendered page includes the aquarium and programme without inactive buttons', async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('.mail-poster')).toBeVisible();
    await expect(page.locator('.mail-choice')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Visit Futureproof' })).toHaveAttribute('href', 'https://www.futureproof.website/');
    await expect(page.getByRole('link', { name: 'Try FishMail' })).toBeVisible();
  });
});
