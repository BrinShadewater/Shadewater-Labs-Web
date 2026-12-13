import { test, expect } from '@playwright/test';

test('Toolkit opens each example and returns to the right list', async ({page}) => {
  await page.goto('/toolkit');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const links = page.getByRole('navigation', { name: 'Studio examples' }).getByRole('link');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const path = await link.getAttribute('href');
    await link.tap();
    await expect(page).toHaveURL(path);
    const back = page.locator('.backlink');
    await expect(back).toHaveText(/Toolkit/);
    if (path.endsWith('webp-example')) {
      await page.getByRole('link',{name:/Get the HTML/}).tap();
      await expect(page.locator('#webp-example-html')).toBeInViewport();
      await expect(back).toHaveAttribute('href','/toolkit');
    }
    await back.tap();
    await expect(page).toHaveURL('/toolkit');
    await expect(links.first()).toBeVisible();
  }
});

test('WebP comparison loads real files, switches back to Auto and supports the keyboard', async ({ page }) => {
  await page.setViewportSize({width: 320, height: 740});
  await page.goto('/projects/webp-example');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const slider = page.getByRole('slider');
  await slider.press('Home');
  await expect(slider).toHaveValue('0');
  await slider.press('End');
  await expect(slider).toHaveValue('100');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveValue('99');
  const preview = page.locator('.webp-view img').first();
  const controls = page.locator('.webp-control');
  for (const width of ['320', '480', '768', '800', 'Auto']) {
    const key = controls.getByRole('button', { name: width, exact: true });
    await key.tap();
    await expect(key).toHaveAttribute('aria-pressed', 'true');
    await expect(controls.locator('strong')).toBeVisible();
    const current = await preview.evaluate(img => new URL(img.currentSrc).pathname);
    await expect(page.locator('.webp-bench figcaption a').last()).toHaveAttribute('href',current);
    if (width !== 'Auto') {
      await expect(controls.locator('strong')).toContainText(width + ' × ');
      expect(current).toContain(width === '800' ? 'homepage.webp' : '-' + width + 'w.webp');
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('desktop comparison drags, copies the snippet and downloads the example', async ({page,context}) => {
  await page.setViewportSize({width:1280,height:820});
  await page.goto('/projects/webp-example');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const area = await page.locator('.webp-view').boundingBox();
  const y = area.y + area.height / 2;
  await page.mouse.move(area.x + area.width * .6, y);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * .21, y, {steps: 5});
  await page.mouse.up();
  expect(Number(await page.getByRole('slider').inputValue())).toBeLessThan(26);
  const download = page.waitForEvent('download');
  await page.getByRole('link',{name:/Download ZIP/}).click();
  expect((await download).suggestedFilename()).toBe('webp-me-daddy-example.zip');
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.getByRole('button',{name:'Copy HTML'}).click();
  await expect(page.getByText('HTML copied.', { exact: true })).toBeVisible();
  // Windows stores text on the clipboard with CRLF line endings.
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll('\r\n', '\n')).toBe(await page.locator('pre code').textContent());
});
