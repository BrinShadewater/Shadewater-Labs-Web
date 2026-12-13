import { expect, test } from '@playwright/test';

async function start(page, path) {
  await page.goto(path);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

test('Back closes the gallery at the source image, Forward restores the chosen picture', async ({page}) => {
  await start(page, '/');
  await page.locator('a.detail').tap();
  const source = page.locator('.shot-link').last();
  await source.tap();
  const article = page.url();
  const position = await page.evaluate(() => scrollY);
  const dialog = page.getByRole('dialog');
  const thumbs = dialog.locator('.shot-rail button');
  await expect(thumbs).toHaveCount(7);
  await thumbs.nth(4).tap();
  await expect(dialog.getByRole('status')).toContainText('5 / 7');
  await dialog.locator('footer button[aria-pressed]').tap();
  await expect(dialog.locator('.shot-pane')).toHaveAttribute('data-zoomed', 'true');
  await expect.poll(() => dialog.locator('.shot-pane').evaluate(el =>
    (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth)).toBeCloseTo(.345, 2);
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(article);
  await expect(source).toBeFocused();
  await expect(source).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(position, 0);
  await page.goForward();
  await expect(dialog.getByRole('status')).toContainText('5 / 7');
  await expect(thumbs.nth(4)).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(source).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(page.locator('h1')).toHaveText('BrineSpace');
});

test('Back from the station and its room layout leaves no empty navigation step', async ({page}) => {
  await start(page, '/about');
  await page.locator('a.mastlink').tap();
  const dialog = page.locator('#pop[open]');
  await page.locator('#inspect').tap();
  await expect(dialog.locator('.brine-close')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#inspect')).toBeFocused();
  await expect(dialog).toHaveCount(0);
  await page.locator('.plate').tap();
  await dialog.locator('[data-detail=unit]').tap();
  await dialog.getByRole('link', { name: /Room layout/ }).tap();
  await expect(page).toHaveURL('/projects/brinespace/asset-pipeline');
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(page.locator('.plate')).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/about');
});

test('closing a filtered website preview keeps the search, with no extra Back entry', async ({page}) => {
  await start(page, '/projects');
  await page.locator('.tabsbar a[href="/websites"]').tap();
  const search = page.getByRole('searchbox');
  await search.fill('Brin Shadewater');
  const opener = page.locator('#entry .shot button');
  await opener.tap();
  const dialog = page.locator('#pop[open]');
  await dialog.locator('.lens-plane').tap();
  await dialog.locator('.lens-close').tap();
  await expect(opener).toBeFocused();
  await expect(search).toHaveValue('Brin Shadewater');
  await page.goBack();
  await expect(page).toHaveURL('/projects');
});

test('a gallery on an article fragment survives reload and closes on the same figure', async ({page}) => {
  await start(page, '/research#figure-1');
  const trigger = page.locator('#figure-1 .shot-link');
  await trigger.tap();
  const rail = page.locator('.shot-rail button');
  await rail.last().tap();
  await page.reload();
  await expect(rail.last()).toHaveAttribute('aria-current', 'true');
  await rail.last().press('ArrowRight');
  await expect(rail.first()).toBeFocused();
  await expect(rail.first()).toHaveAttribute('aria-current', 'true');
  await page.goBack();
  await expect(page).toHaveURL('/research#figure-1');
  await expect(trigger).toBeInViewport();
  await expect(trigger).toBeFocused();
});

test('a tap zooms the selected detail, a drag pans, and dragging at fit browses', async ({page}) => {
  await start(page, '/projects/brinespace');
  await page.locator('.shot-link').first().tap();
  const pane = page.locator('.shot-pane');
  await expect.poll(() => pane.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  const box = await pane.boundingBox();
  const center = () => pane.evaluate(el => (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth);
  await pane.tap({position: {x: .7 * box.width, y: .5 * box.height}});
  await expect(pane).toHaveAttribute('data-zoomed', 'true');
  await expect.poll(center).toBeCloseTo(.7, 2);
  const drag = async (from, to) => {
    const rect = await pane.boundingBox();
    await page.mouse.move(rect.x + rect.width * from, rect.y + rect.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * to, rect.y + rect.height / 2, {steps: 8});
    await page.mouse.up();
  };
  await drag(.3, .72);
  await expect.poll(center).toBeLessThan(.64);
  await expect(pane).toHaveAttribute('data-zoomed', 'true');
  const before = await center();
  await page.setViewportSize({width: 844, height: 390});
  await expect(page.locator('.shot-rail')).toBeHidden();
  await expect.poll(center).toBeCloseTo(before, 2);
  await pane.tap();
  await expect(pane).toHaveAttribute('data-zoomed', 'false');
  await drag(.75, .25);
  await expect(page.locator('.shot-viewer [role=status]')).toContainText('2 / 7');
  await expect(pane).toHaveAttribute('data-zoomed', 'false');
});
