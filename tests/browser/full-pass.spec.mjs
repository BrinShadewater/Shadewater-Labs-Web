import { expect, test } from '@playwright/test';

async function open(page, path) {
  await page.goto(path);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(page.locator('h1')).toBeVisible();
}

test('website and project screenshots magnify, pan and close back to their triggers', async ({page}) => {
  for (const [path, width, height] of [
    ['/websites', 390, 844], ['/projects?item=shadewater-seo-skill', 844, 390],
  ]) {
    await page.setViewportSize({width, height});
    await open(page, path);
    const trigger = page.locator('#entry .shot button');
    await trigger.tap();
    const viewer = page.getByRole('dialog');
    const art = viewer.locator('.lens-art');
    await expect(viewer).toBeInViewport({ratio:1});
    await expect(viewer.getByRole('link', {name:/Open original/})).toHaveAttribute('href',
      await trigger.locator('img').getAttribute('src'));
    await art.locator('img').evaluate(img=>img.decode());
    const fit = await art.boundingBox();
    await viewer.locator('.lens-plane').tap();
    await expect(viewer.locator('.lens-fit')).toContainText('250%');
    const closeup = await art.boundingBox();
    expect(closeup.width).toBeGreaterThan(fit.width * 2);
    await page.keyboard.press('ArrowRight');
    await expect.poll(async ()=>(await art.boundingBox()).x).toBeLessThan(closeup.x);
    await page.keyboard.press('0');
    await expect(viewer.locator('.lens-fit')).toHaveText('100%');
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test('the current reading link stays visible in a short landscape menu', async ({page}) => {
  await page.setViewportSize({width:844, height:390});
  for (const url of ['/research#cite-this-paper','/projects/brinespace#brinespace-pipeline-heading']) {
    await open(page, url);
    const trigger = page.locator('.reading-strip button');
    const selected = page.locator('#reading-links [aria-current]');
    await expect(trigger).toBeVisible();
    const y = await page.evaluate(()=>scrollY);
    await trigger.tap();
    await expect(selected).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>scrollY)).toBe(y);
    await page.locator('#reading-links a').first().tap();
    await expect(page.locator('#reading-links')).toBeHidden();
    await trigger.tap();
    await expect(page.locator('#reading-links a').first()).toBeInViewport({ratio:1});
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }
});

test('shared example bookmarks land below the reading guide on a cold visit', async ({ page }) => {
  for (const [route, id] of [
    ['webp-example','webp-example-html'],
    ['webp-example','webp-example-browser-selection'],
    ['seo-audit-example','run-this-check'],
  ]) {
    await open(page, '/projects/' + route + '#' + id);
    const heading = page.locator('#' + id);
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport({ratio:1});
    const guide = page.locator('.reading-strip');
    await expect(guide).toBeVisible();
    const bar = await guide.boundingBox();
    expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height);
    await guide.getByRole('button').tap();
    await expect(guide.locator('[aria-current]')).toHaveAttribute('href','#' + id);
    await page.keyboard.press('Escape');
    await guide.getByRole('link',{name:'Back to top'}).tap();
    await expect(page.locator('#top')).toBeInViewport();
  }
});

test('index filters preserve the separate private folder search through Back and reload', async ({ page, context }) => {
  await open(page, '/projects');
  const search = page.getByRole('searchbox');
  await search.fill('fish');
  await page.locator('.project-index > summary').tap();
  await page.locator('.project-index a[href="#open-source-tools"]').tap();
  await expect(search).toHaveValue('fish');
  const filter = page.locator('.index-filters').getByRole('button', {name:'agents',exact:true});
  await filter.tap();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  const url = new URL(page.url());
  expect(url.searchParams.get('category')).toBe('agents');
  expect(url.searchParams.get('item')).toBe('fishmail');
  expect([...url.searchParams.keys()].sort()).toEqual(['category','item']);
  await page.locator('.tabsbar a[href="/toolkit"]').tap();
  await expect(page).toHaveURL('/toolkit');
  await page.goBack();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(search).toHaveValue('fish');
  await expect(page.locator('.folder-choice')).toContainText('FishMail');
  await page.reload();
  await expect(search).toHaveValue('fish');
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  const fresh = await context.newPage();
  await open(fresh, url.href);
  await expect(fresh.getByRole('searchbox')).toHaveValue('');
  await expect(fresh.locator('.folder-choice')).toContainText('FishMail');
  await fresh.close();
});

test('tablet folder navigation and empty results stay anchored to the same search field', async ({page}) => {
  await page.setViewportSize({width:820,height:1180});
  await open(page, '/projects');
  await page.evaluate(()=>document.fonts.ready);
  const search = page.getByRole('searchbox');
  const top = (await search.boundingBox()).y;
  await page.locator('[data-id=webp-me-daddy-skill]').tap();
  await expect(page.locator('#entry h2')).toContainText('Webp Me Daddy');
  expect((await search.boundingBox()).y).toBeCloseTo(top, 0);
  await search.fill('zzzz-no-matches');
  await expect(page.locator('.empty')).toBeVisible();
  expect((await search.boundingBox()).y).toBeCloseTo(top, 0);
});
