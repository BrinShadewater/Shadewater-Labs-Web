import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const log = JSON.parse(readFileSync(new URL('../../src/content/brinespace-dev-log.json', import.meta.url), 'utf8'));
const route = '/projects/brinespace';

test('desktop Dev Log jump and keyboard disclosure show version details', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto(route);
  await expect(page).toHaveTitle(/BrineSpace/);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Read the Windows .* release notes on itch.io/ }))
    .toHaveAttribute('href', /^https:\/\/brinshadewater\.itch\.io\/brinespace\/devlog\//);
  await page.getByRole('link', { name: 'Read the Dev Log' }).press('Enter');
  await expect(page).toHaveURL(/#dev-log$/);

  const devLog = page.getByRole('region', { name: 'Dev Log' });
  const entries = devLog.locator('details');
  await expect(entries).toHaveCount(log.length);
  await expect(entries.locator('.brine-log-version')).toHaveText(log.map(entry => entry.version));
  await expect(entries.locator('.brine-log-status')).toHaveText(
    log.map(entry => entry.status === 'Development' ? 'In development' : entry.status),
  );

  const entry = entries.first();
  const summary = entry.locator('summary');
  const firstHeading = entry.getByRole('heading', { name: log[0].sections[0].title });
  await expect(firstHeading).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(summary).toBeFocused();
  await summary.press('Enter');
  await expect(firstHeading).toBeVisible();
  await expect(entry.getByText(log[0].sections[0].changes[0], { exact: true })).toBeVisible();
  await expect(entry.locator('.brine-log-platforms')).toHaveText(`Platforms ${log[0].platforms}`);
  await expect(summary).toHaveCSS('outline-style', 'solid');
  await summary.press('Space');
  await expect(firstHeading).toBeHidden();
  expect(pageErrors).toEqual([]);
});

test('mobile bookmark, section guide and touch reach the archive', async ({ page }) => {
  await page.goto(`${route}#dev-log`);
  const heading = page.getByRole('heading', { name: 'Dev Log', exact: true });
  await expect(heading).toBeFocused();
  const guide = page.getByRole('button', { name: /Jump to section/ });
  await expect(guide).toHaveText(/Dev Log/);
  await guide.tap();
  const links = page.getByRole('navigation', { name: 'BrineSpace sections' });
  const archiveLink = links.locator('a[href="#dev-log"]');
  await expect(archiveLink).toHaveAttribute('aria-current', 'location');
  await links.getByRole('link', { name: 'Release notes', exact: true }).tap();
  await expect(guide).toHaveText(/Release notes/);
  await guide.tap();
  await archiveLink.tap();
  await expect(heading).toBeFocused();
  const entry = page.getByRole('region', { name: 'Dev Log' }).locator('details').last();
  await entry.locator('summary').tap();
  await expect(entry.getByRole('heading', { name: log.at(-1).sections[0].title })).toBeVisible();
  const { scrollWidth, clientWidth } = await page.locator('html').evaluate(el => ({
    scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test('the prerendered Dev Log works with JavaScript disabled', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}${route}#dev-log`, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/BrineSpace/);
    const entry = page.getByRole('region', { name: 'Dev Log' }).locator('details').first();
    await entry.locator('summary').click();
    await expect(entry.getByText(log[0].sections[0].changes[0], { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});
