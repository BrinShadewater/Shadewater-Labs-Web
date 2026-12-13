import { expect, test } from '@playwright/test';

test('skip navigation preserves a bookmarked folder and leads to the search controls', async ({page}) => {
  await page.goto('/projects?item=fishmail');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const shortcut = page.getByRole('link', {name:'Skip to content'});
  await page.keyboard.press('Tab');
  await expect(shortcut).toBeFocused();
  await expect(shortcut).toBeInViewport({ratio:1});
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toBeFocused();
  await expect(page.locator('#entry h2')).toHaveText('FishMail');
  await expect(page).toHaveURL('/projects?item=fishmail');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.getByRole('searchbox').fill('brine');
  await shortcut.press('Enter');
  await expect(page.getByRole('searchbox')).toHaveValue('brine');
  await expect(page.locator('#entry h2')).toHaveText('BrineSpace');
});

test('Escape dismisses the viewer before dismissing the underlying menu', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const menu = page.locator('.site-guide');
  const summary = menu.locator('summary');
  await summary.press('Enter');
  await page.locator('.plate').press('Enter');
  await expect(page.locator('#pop[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.plate')).toBeFocused();
  await expect(menu).toHaveJSProperty('open',true);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveJSProperty('open',false);
  await expect(summary).toBeFocused();
  await page.locator('.min').press('Enter');
  await expect(page.locator('.skip-link')).toBeHidden();
  await expect(page.locator('.dock')).toBeFocused();
  await page.locator('.dock').press('Enter');
  await expect(page.locator('.min')).toBeFocused();
});

test('the shared header keeps Home, the clock and both lighting controls in reach', async ({page}) => {
  await page.goto('/websites');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const header = page.locator('.mast');
  for (const width of [320,375,390,768,834,1280]) {
    await page.setViewportSize({width,height:844});
    const fits = await header.evaluate(el => {
      const frame=el.getBoundingClientRect();
      const nodes=Array.from(el.querySelectorAll('.wordmark,.mastlink,.min,select,#theme,time'))
        .map(node => node.getBoundingClientRect()).filter(box => box.height);
      return nodes.every((r,i) => r.left >= frame.left - 1 && r.right <= frame.right + 1 &&
        nodes.slice(i+1).every(b => r.right <= b.left || b.right <= r.left || r.top >= b.bottom || b.top >= r.bottom));
    });
    expect(fits, 'header width ' + width).toBe(true);
    await expect(header.locator('.mastlink')).toBeVisible();
  }
  await page.setViewportSize({width:320,height:568});
  await header.locator('#theme').tap();
  await expect(page.locator('#lighting')).toHaveValue('Day');
  await header.locator('.mastlink').tap();
  await expect(page).toHaveURL('/');
  await expect(page.locator('#lighting')).toHaveValue('Day');
});

test('the standalone missing page offers all five sections without JavaScript', async ({browser,baseURL}) => {
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:568}});
  await page.goto('/404.html');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/);
  const nav=page.getByRole('navigation',{name:'Primary'});
  await expect(nav.getByRole('link')).toHaveCount(5);
  await expect(page.locator('.print img')).toHaveJSProperty('complete',true);
  expect(await page.locator('.print img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await nav.getByRole('link',{name:'Research'}).click();
  await expect(page).toHaveURL('/research');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Research');
  await page.close();
});

test('the static homepage keeps its ocean and opens the full station without scripting', async ({browser,baseURL}) => {
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
  await page.goto('/');
  await expect(page.locator('#coast')).toHaveCSS('background-image',/still\.jpg/);
  await expect(page.locator('#lighting')).toBeHidden();
  await page.getByRole('link',{name:'Open station cutaway'}).click();
  await expect(page).toHaveURL(/\/assets\/study0-[^/]+\.svg$/);
  await expect(page.locator('svg').first()).toBeVisible();
  await page.goBack();
  await page.getByRole('link',{name:'Project details'}).click();
  await expect(page).toHaveURL('/projects/brinespace');
  const artwork = page.locator('.related-art img').first();
  await artwork.scrollIntoViewIfNeeded();
  await expect.poll(() => artwork.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await page.close();
});
