import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/project-click', route => route.fulfill({ status: 204 }));
});

test('the console selection follows All projects, FishMail details and the Home link', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.locator('.keys .key').nth(1).tap();
  await page.locator('#toggle').tap();
  await page.locator('.allprojects').tap();
  await expect(page).toHaveURL('/projects?item=fishmail');
  await expect(page.locator('.folder-choice')).toContainText('FishMail');
  await page.locator('#entry a[href="/projects/futureproof"]').tap();
  await expect(page.locator('.backlink')).toHaveAttribute('href', '/projects?item=fishmail');
  await page.locator('.wordmark').tap();
  await expect(page.locator('h1')).toHaveText('FishMail');
  await expect(page.locator('.plate img')).toBeVisible();
  await page.locator('.detail').tap();
  await page.locator('.backlink').tap();
  await expect(page.locator('.folder-choice')).toContainText('FishMail');
  await page.locator('.returnline a[href="/"]').tap();
  await expect(page.locator('.plate img')).toBeVisible();
  await page.locator('.keys .key').last().tap();
  await page.locator('.site-guide summary').tap();
  await page.locator('.site-guide a[href="#current-projects"]').tap();
  await expect(page).toHaveURL('/#current-projects');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/');
  await page.locator('.site-guide summary').tap();
  await page.locator('.site-guide a[href="/projects"]').tap();
  await expect(page.locator('.folder-choice')).toContainText('Webp Me Daddy');
});

test('a guide jump keeps the search through reload without putting it in shared links', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.locator('#query').fill('brine');
  await page.locator('[data-id=brinespace]').tap();
  await page.locator('#entry .press').tap();
  await page.getByRole('link', { name: /See how it plays/ }).tap();
  await expect(page.locator('#expedition-heading')).toBeInViewport();
  await page.reload();
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const back = page.locator('.brine-back');
  await expect(back).toHaveAttribute('href', '/projects?item=brinespace');
  await back.tap();
  await expect(page.locator('#query')).toHaveValue('brine');
  await expect(page).toHaveURL('/projects?item=brinespace');
  const fresh = await page.context().newPage();
  await fresh.goto(page.url());
  await expect(fresh.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(fresh.locator('#query')).toHaveValue('');
  await fresh.close();
});

test('keyboard navigation reaches the next project heading and the full case study index', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/projects/futureproof');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const nav = page.getByRole('navigation', { name: 'More from the lab' });
  await nav.getByRole('link', { name: /Case studies/ }).focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: /Making a room/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects/brinespace/asset-pipeline');
  await expect(page.locator('h1')).toBeFocused();
  await expect(page.locator('h1')).toBeInViewport();
  await nav.getByRole('link', { name: /Responsive WebP/ }).click();
  await expect(page).toHaveURL('/projects/webp-example');
  await expect(page.locator('h1')).toBeFocused();
  await nav.getByRole('link', { name: /Case studies/ }).click();
  await expect(page.locator('#case-studies')).toBeInViewport();
  await expect(page.locator('#case-studies')).toBeFocused();
});

test('every static detail page offers two distinct, reachable project links on a small screen', async ({ browser, baseURL }) => {
  const pages = ['/projects/brinespace', '/projects/brinespace/asset-pipeline', '/projects/futureproof',
    '/projects/webp-example', '/projects/seo-audit-example'];
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 320, height: 568 } });
  for (const path of pages) {
    await page.goto(path);
    const links = page.locator('.related-link');
    await expect(links).toHaveCount(2);
    const hrefs = await links.evaluateAll(nodes => nodes.map(a => a.getAttribute('href')));
    expect(new Set(hrefs).size).toBe(2);
    for (const href of hrefs) expect(pages.filter(p => p !== path)).toContain(href);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
  }
  await page.close();
});
