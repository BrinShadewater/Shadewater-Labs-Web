import { expect, test } from '@playwright/test';

const spruce = 'rgb(23, 75, 89)';
const lightInk = 'rgb(160, 194, 201)';
const darkSelection = 'rgb(20, 55, 67)';
const lightSelection = 'rgb(174, 198, 203)';

async function open(page, path) {
  await page.goto(path);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(page.locator('.D h1')).toBeVisible();
}

async function expectMatte(control) {
  await expect(control).toHaveCSS('background-color', spruce);
  await expect(control).toHaveCSS('background-image', /spruce-grain\.svg/);
  await expect(control).toHaveCSS('color', 'rgb(249, 251, 249)');
}

test('spruce follows the visitor from the console to the index and viewer', async ({ page }) => {
  await open(page, '/');
  await expectMatte(page.locator('.go'));
  await expect(page.locator('.key[aria-pressed=true]')).toHaveCSS('background-color', darkSelection);
  await page.locator('.site-guide summary').tap();
  await page.locator('.site-guide nav a[href="/projects"]').tap();
  await expectMatte(page.locator('.tabsbar a[aria-current]'));
  await expectMatte(page.locator('#entry .press'));
  await expect(page.locator('h1')).toHaveCSS('color', lightInk);
  await page.locator('#theme').tap();
  await expect(page.locator('h1')).toHaveCSS('color', spruce);
  await expectMatte(page.locator('#entry .press'));
  await page.locator('#entry .press').tap();
  await page.locator('.shot-link').first().tap();
  const zoom = page.locator('.shot-viewer[open] footer button[aria-pressed]');
  await expectMatte(zoom);
  await zoom.tap();
  await expect(zoom).toHaveCSS('background-color', lightSelection);
  await zoom.tap();
  await expectMatte(zoom);
});

test('page-specific choices follow lighting without tinting neutral keys', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 900 });
  await open(page, '/toolkit');
  await expectMatte(page.locator('.studio-examples a').first());
  const neutral = page.locator('.tabsbar a:not([aria-current])').first();
  await expect(neutral).toHaveCSS('background-image', /linear-gradient/);
  for (const [path, selector] of [
    ['/projects/webp-example', '.webp-control button'],
    ['/projects/brinespace/asset-pipeline', '.intake-keys label'],
    ['/projects/futureproof', '.mail-choice label'],
  ]) {
    await open(page, path);
    const choice = page.locator(selector).nth(1);
    await choice.tap();
    await expect(choice).toHaveCSS('background-color', darkSelection);
    await page.locator('#theme').tap();
    await expect(choice).toHaveCSS('background-color', lightSelection);
    await page.locator('#theme').tap();
  }
});

test('standalone notices and error recovery keep the night accents without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  for (const path of ['/sl-notebook/privacy.html', '/sl-notebook/terms.html', '/projects/brinespace/privacy.html']) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCSS('color', lightInk);
  }
  const missing = await page.goto('/unknown-address');
  expect(missing.status()).toBe(404);
  await expectMatte(page.locator('a.home'));
  await page.close();
});
