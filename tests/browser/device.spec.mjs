import { test, expect } from '@playwright/test';

async function atSize(page, url, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto(url);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

test('the running ocean keeps advancing through repeated resize notifications', async ({ page }) => {
  await atSize(page, '/', 390, 844);
  await page.getByRole('button', { name: 'Play sea' }).click();
  const marks = () => page.evaluate(async () => {
    const figure = document.querySelector('.plate .suspension');
    const positions = new Set();
    for (let i = 0; i < 16; i++) {
      window.dispatchEvent(new Event('resize'));
      await new Promise(requestAnimationFrame);
      positions.add(figure.getAttribute('transform'));
    }
    return positions.size;
  });
  expect(await marks()).toBeGreaterThan(8);
  await page.getByRole('button', { name: 'Pause sea' }).click();
  expect(await marks()).toEqual(1);
});

test('static galleries rest the sea and closing restores the visitor’s motion preference', async ({ page }) => {
  await atSize(page, '/projects/brinespace', 390, 844);
  const button = page.getByRole('button', { name: 'Play sea' });
  await button.click();
  const photo = page.locator('.shot-link').first();
  const frames = () => page.evaluate(async () => {
    const canvas = document.querySelector('#coast');
    const sample = () => canvas.toDataURL();
    await new Promise(requestAnimationFrame);
    const start = sample();
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    return start !== sample();
  });
  await photo.tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await frames()).toBe(false);
  await page.goBack();
  await expect(photo).toBeFocused();
  await expect.poll(frames).toBe(true);
  await page.getByRole('button', { name: 'Pause sea' }).click();
  await photo.tap();
  await page.getByRole('button', { name: /Close/ }).click();
  await expect(photo).toBeFocused();
  expect(await frames()).toBe(false);
});

test('tiny height changes keep fish in the same formation while paused', async ({ page }) => {
  await atSize(page, '/', 390, 844);
  // Read the first marks painted in the distant school, without comparing
  // rasterized pixels across browsers or exposing debug state in the app.
  await page.evaluate(() => {
    const canvas = document.querySelector('#coast');
    const ctx = canvas.getContext('2d');
    const paint = ctx.fillRect.bind(ctx);
    window.marks = [];
    ctx.fillRect = function (x, y, w, h) {
      if (Math.abs(ctx.globalAlpha - 0.43) < 0.0001 && window.marks.length < 100) {
        window.marks.push({ x, y });
      }
      return paint(x, y, w, h);
    };
  });
  async function school(height) {
    await page.evaluate(() => { window.marks = []; });
    await page.setViewportSize({ width: 390, height });
    await page.waitForFunction(() => window.marks.length >= 100);
    return page.evaluate(() => window.marks);
  }
  const a = await school(846);
  const b = await school(844);
  expect(a.every(({ x, y }, i) => Math.abs(x - b[i].x) <= 1 && Math.abs(y - b[i].y) <= 1)).toBeTruthy();
});

async function subject(page) {
  return page.locator('dialog[open] .lens-plane').evaluate(el => {
    const scale = new DOMMatrix(getComputedStyle(el.querySelector('.lens-art')).transform);
    const asset = el.querySelector('svg,img');
    const {width, height} = asset instanceof SVGSVGElement
      ? asset.viewBox.baseVal : { width: asset.naturalWidth, height: asset.naturalHeight };
    const fit = Math.min(el.clientWidth / width, el.clientHeight / height);
    return [scale.e / (width * fit * scale.a), scale.f / (height * fit * scale.a)]
      .map(n => Math.round(n * 1000));
  });
}

test('the same station detail stays centered at 600% through a tablet rotation', async ({ page }) => {
  await atSize(page, '/', 810, 1080);
  await page.locator('.plate').tap();
  for (let i = 0; i < 5; i++) await page.keyboard.press('=');
  await expect(page.locator('.lens-fit')).toContainText('600%');
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
  }
  const center = await subject(page);
  expect(Math.abs(center[0])).toBeGreaterThan(100);
  for (const [width, height] of [[1080, 810], [810, 1080]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => subject(page)).toEqual(center);
    await expect(page.locator('.lens-close')).toBeInViewport();
  }
});

test('a short phone restores the zoom point after clamping and reveals the opener on Close', async ({ page }) => {
  await atSize(page, '/websites', 320, 568);
  const opener = page.locator('#entry .shot button');
  await opener.tap();
  await page.locator('.lens-art img').evaluate(img => img.decode());
  for (let i = 0; i < 5; i++) await page.keyboard.press('=');
  await expect(page.locator('.lens-fit')).toContainText('600%');
  for (let i = 0; i < 16; i++) await page.keyboard.press('ArrowRight');
  const point = await subject(page);
  await page.setViewportSize({ width: 568, height: 320 });
  await expect.poll(async () => Math.abs((await subject(page))[0])).toBeLessThan(Math.abs(point[0]) - 20);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect.poll(() => subject(page)).toEqual(point);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.locator('.lens-close').tap();
  await expect(opener).toBeFocused();
  await expect(opener).toBeInViewport();
});
