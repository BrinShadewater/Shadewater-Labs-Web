import { expect, test } from '@playwright/test';

async function open(page, route) {
  await page.goto(route);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

test('the full index returns to its exact link after native Back and the article shortcut', async ({ page }) => {
  await open(page, '/projects');
  const index = page.locator('.project-index');
  await index.locator(':scope > summary').tap();
  const example = index.locator('#case-studies a[href="/projects/webp-example"]');
  for (const back of ['history', 'article']) {
    await example.tap();
    await expect(page.locator('.backlink')).toBeVisible();
    if (back === 'history') await page.goBack();
    else await page.locator('.backlink').tap();
    await expect(index).toHaveJSProperty('open', true);
    await expect(example).toBeFocused();
    await expect(example).toBeInViewport();
  }
});

test('a section jump and reload keep the selected index link, filter, and private folder search', async ({ page }) => {
  await open(page, '/projects');
  await page.getByRole('searchbox').fill('fish');
  await page.locator('.project-index > summary').tap();
  await page.locator('.index-links a[href="#open-source-tools"]').tap();
  const filter = page.locator('.index-filters').getByRole('button', { name: 'seo', exact: true });
  await filter.tap();
  const study = page.locator('#shadewater-seo-skill a[href="/projects/seo-audit-example"]');
  await study.tap();
  await page.getByRole('link', { name: /Jump to the commands/i }).tap();
  await expect(page).toHaveURL(/seo-audit-example#/);
  await page.reload();
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.locator('.backlink').tap();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(study).toBeFocused();
  await expect(study).toBeInViewport();
  await expect(page.getByRole('searchbox')).toHaveValue('fish');
  await expect(page.locator('.folder-choice')).toContainText('FishMail');
  const returned = new URL(page.url());
  expect(returned.hash).toEqual('#open-source-tools');
  expect([...returned.searchParams.keys()].sort()).toEqual(['category', 'item']);
  const fresh = await page.context().newPage();
  await open(fresh, returned.href);
  await expect(fresh.getByRole('searchbox')).toHaveValue('');
  await expect(fresh.locator('.index-filters [aria-pressed="true"]')).toHaveText('seo');
  await expect(fresh.locator('#open-source-heading')).toBeInViewport();
  await fresh.close();
});

test('the phone counter follows real folders, filtered matches, and wraparound', async ({ page }) => {
  await page.setViewportSize({width:320, height:568});
  await open(page,'/');
  const links = page.locator('.project-links');
  await expect(links.locator('.detail')).toBeVisible();
  await links.locator('.allprojects').tap();
  for (const path of ['/projects', '/websites']) {
    if (path === '/websites') await page.locator('.tabsbar a[href="/websites"]').tap();
    const counter = page.locator('.choice-label small');
    await expect(counter).toBeVisible();
    const count = await page.locator('#folder-results button').count();
    await expect(counter).toHaveText('1 / ' + count);
    await page.locator('.step-folder').first().tap();
    await expect(counter).toHaveText(count + ' / ' + count);
    await page.getByRole('searchbox').fill(path === '/projects' ? 'FishMail' : 'Shadewater');
    const matches = await page.locator('#folder-results button').count();
    expect(matches).toBeGreaterThan(0);
    await expect(counter).toHaveText('1 / ' + matches);
    const selected = await page.locator('#folder-results [aria-pressed="true"]').getAttribute('data-id');
    await page.getByRole('searchbox').fill('nothing-matches-this');
    await expect(counter).toHaveCount(0);
    await page.locator('.empty button').tap();
    // Clearing a search should preserve the selection at its catalog position.
    const ids = await page.locator('#folder-results button').evaluateAll(items => items.map(el => el.dataset.id));
    await expect(counter).toHaveText((ids.indexOf(selected) + 1) + ' / ' + count);
  }
});

test('swiping browses previews, a tap enlarges, and a vertical drag still scrolls', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Uses a Chromium touch session.');
  const session = await page.context().newCDPSession(page);
  async function swipe(surface, dx, dy = 0) {
    await surface.scrollIntoViewIfNeeded();
    const box = await surface.boundingBox();
    const origin = {x: box.x + box.width / 2 - dx / 2, y: box.y + box.height / 2 - dy / 2};
    for (let i = 0; i <= 5; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{x:origin.x + dx*i/5, y:origin.y + dy*i/5}],
      });
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd', touchPoints:[]});
  }
  await open(page, '/');
  await swipe(page.locator('button.plate'), -125);
  await expect(page.locator('h1')).toHaveText('FishMail');
  await page.locator('.allprojects').tap();
  await expect(page.locator('#entry h2')).toHaveText('FishMail');
  await swipe(page.locator('#entry .plate'), -125);
  await expect(page.locator('#entry h2')).toContainText('Futureproof');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await swipe(page.locator('#entry .shot button'), 125);
  await expect(page.locator('#entry h2')).toHaveText('FishMail');
  await page.locator('#entry .plate').tap();
  await expect(page.locator('#pop[open]')).toBeVisible();
  await page.locator('.lens-close').tap();
  await page.locator('.tabsbar a[href="/websites"]').tap();
  await expect(page.locator('.choice-label small')).toContainText('1 /');
  await swipe(page.locator('#entry .shot button'), -123);
  await expect(page.locator('.choice-label small')).toContainText('2 /');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.locator('#entry .shot button').tap();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.locator('.lens-close').tap();
  await page.setViewportSize({width:390,height:635});
  await swipe(page.locator('#entry .shot button'), 10, -100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40);
  await expect(page.locator('.choice-label small')).toContainText('2 /');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('a pointer drag browses without enlarging, and a click still opens the viewer', async ({ page }) => {
  await open(page, '/websites');
  const preview = page.locator('#entry .shot button');
  const box = await preview.boundingBox();
  await page.mouse.move(box.x + 0.8 * box.width, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 0.2 * box.width, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.choice-label small')).toContainText('2 /');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await preview.click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
});
