import { expect, test } from '@playwright/test';

async function visit(page, path) {
  await page.goto(path);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

test('the static menu works during a slow start and stays open after mounting', async ({ page }) => {
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  await page.route('**/assets/ShadewaterLabs-*.js', async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-prerender-route] #coast')).toHaveCSS('background-image', /still\.jpg/);
    await expect(page.locator('#lighting')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Inspect BRINE' })).toHaveCount(0);
    await page.locator('.site-guide summary').click();
    await expect(page.locator('.tabsbar')).toBeVisible();
  } finally {
    resume();
  }
  await expect(page.locator('#lighting')).toBeVisible();
  await expect(page.locator('.tabsbar')).toBeVisible();
  await page.locator('.tabsbar a[href="/projects"]').click();
  await expect(page.locator('.cabinet')).toBeVisible();
});

test('a failed first visit leaves real links, and reload restores the controls', async ({ page }) => {
  await page.route('**/assets/ShadewaterLabs-*.js', route => route.abort(), { times: 1 });
  await page.goto('/');
  await expect(page.locator('.static-notice')).toBeVisible();
  await expect(page.locator('.detail')).toHaveAttribute('href', '/projects/brinespace');
  await expect(page.locator('a.plate')).toBeVisible();
  await page.getByRole('button', { name: 'Reload page' }).click();
  await expect(page.locator('#dial')).toBeVisible();
  await expect(page.locator('.static-notice')).toHaveCount(0);
});

test('a failed page request leaves the console usable and can be retried', async ({ page }) => {
  await visit(page, '/projects');
  await page.locator('#theme').click();
  await page.route('**/assets/Research-*.js', route => route.abort(), { times: 1 });
  await page.locator('.tabsbar a[href="/research"]').click();
  await expect(page.locator('#page-heading')).toBeFocused();
  await expect(page.locator('.page-state h1')).toBeVisible();
  await expect(page.locator('.tabsbar')).toBeVisible();
  await page.locator('.tabsbar a[href="/about"]').click();
  await expect(page.locator('.page-state')).toHaveCount(0);
  await expect(page.locator('#page-heading')).toBeFocused();
  await page.goBack();
  await page.getByRole('button', { name: 'Reload page' }).click();
  await expect(page.locator('.research-copy-citation')).toBeVisible();
  await expect(page.locator('#lighting')).toHaveValue('Day');
  await expect(page.locator('.page-state')).toHaveCount(0);
});

test('Menu closes at the same pointer position and tabs stay level across sections', async ({ page }) => {
  for (const [width, height] of [[1440, 1000], [820, 1180]]) {
    await page.setViewportSize({ width, height });
    await visit(page, '/');
    const summary = page.locator('.site-guide summary');
    const { x, y, width: w, height: h } = await summary.boundingBox();
    const toggle = () => page.mouse.click(x + w / 2, y + h / 2);
    await toggle();
    await expect(page.locator('.tabsbar')).toBeVisible();
    expect(Math.abs((await summary.boundingBox()).y - y)).toBeLessThan(2);
    await toggle();
    await expect(page.locator('.site-guide')).toHaveJSProperty('open', false);
    await expect(page).toHaveURL('/');
    await toggle();
    await page.locator('.tabsbar a[href="/projects"]').click();
    await expect(page.locator('.cabinet')).toBeVisible();
    const tabs = page.locator('.tabsbar');
    const top = (await tabs.boundingBox()).y;
    await tabs.locator('[href="/research"]').click();
    await expect(page.locator('.research-copy-citation')).toBeVisible();
    expect(Math.abs((await tabs.boundingBox()).y - top)).toBeLessThan(2);
  }
});

test('Back from the minimized ocean reveals the destination and its heading', async ({ page }) => {
  await visit(page, '/projects');
  await page.locator('.tabsbar a[href="/research"]').click();
  await expect(page.locator('.research-copy-citation')).toBeVisible();
  await page.locator('.min').click();
  await expect(page.locator('.deck')).toBeHidden();
  await page.goBack();
  await expect(page.locator('.cabinet')).toBeVisible();
  await expect(page.locator('#page-heading')).toBeFocused();
});

test('larger text wraps without clipping the labels or the station caption', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, '/');
  await page.addStyleTag({ content: '.D :is(.tabsbar a, .key, .bar, summary, .wordmark, #theme) { font-size: 22px !important; }' });
  await page.locator('.site-guide summary').click();
  const problems = await page.locator('.tabsbar a, .key, .bar, .wordmark, #theme, .min').evaluateAll(nodes => {
    const deck = document.querySelector('.deck').getBoundingClientRect();
    return nodes.filter(node => {
      const r = node.getBoundingClientRect();
      return r.left < deck.left || r.right > deck.right || node.scrollWidth > node.clientWidth + 3;
    }).map(node => node.textContent);
  });
  expect(problems).toEqual([]);
  const bar = page.locator('.bar').first();
  expect(await bar.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThan(2);
});

test('a zoom request survives a slow screenshot download', async ({ page }) => {
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  await page.route('**/brinespace-050/overview.webp', async route => {
    await gate;
    await route.continue();
  });
  await visit(page, '/');
  const dialog = page.locator('dialog[open]');
  try {
    await page.locator('button.plate').click();
    await dialog.getByRole('button', { name: 'Screenshot' }).click();
    await expect(dialog.locator('img')).toHaveJSProperty('naturalWidth', 0);
    await dialog.locator('.lens-plane').click();
  } finally {
    resume();
  }
  await expect.poll(() => dialog.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(dialog.locator('.lens-fit')).toContainText('250%');
  await dialog.locator('.lens-fit').click();
  await expect(dialog.locator('.lens-fit')).toHaveText('100%');
});
