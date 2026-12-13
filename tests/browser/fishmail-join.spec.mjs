import { test, expect } from '@playwright/test';

// Intercept every FishMail request. No event, credentials or live guests are needed.
async function signedOut(page, access) {
  const joins = [];
  await page.route('**/api/fishmail/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.slice('/api/fishmail'.length);
    if (path === '/test-access') return access(route);
    if (path === '/join') {
      joins.push(request.postDataJSON());
      return route.fulfill({ status: 400, json: { code: 'invalid' } });
    }
    if (path === '/me' || path === '/fish-mail/ocean') {
      return route.fulfill({ status: 401, json: { code: 'unauthorized' } });
    }
    return route.abort();
  });
  return joins;
}

for (const path of ['/fishmail', '/fishmail/ocean']) {
  test(path + ' waits for access before showing any join fields', async ({ page }) => {
    const gate = Promise.withResolvers();
    const joins = await signedOut(page, async route => {
      await gate.promise;
      await route.fulfill({ json: { enabled: true } });
    });
    const form = page.locator('.live-join');
    try {
      await page.goto(path);
      await expect(form.getByRole('status')).toHaveText(/checking access/i);
      await expect(form.locator('input, form')).toHaveCount(0);
      await expect(form).not.toContainText(/host|access code/i);
      if (path === '/fishmail') {
        await expect(page.locator('.mail-recovery')).toBeHidden();
        await expect(page.locator('.fishmail-join-preview')).toBeHidden();
      }
    } finally {
      gate.resolve();
    }
    await expect(form.getByLabel('Nickname')).toBeVisible();
    await expect(form.getByLabel('Event access code')).toHaveCount(0);
    if (path === '/fishmail') await expect(page.locator('.mail-recovery')).toBeVisible();
    await form.getByLabel('Nickname').fill('Kelp');
    await form.getByRole('button', { name: 'Join FishMail' }).tap();
    await expect(form.getByRole('alert')).toBeVisible();
    expect(joins).toEqual([{ displayName: 'Kelp', code: '', optIn: false }]);
  });
}

test('a failed access check can be retried and a required event code stays required', async ({ page }) => {
  let attempts = 0;
  const joins = await signedOut(page, route => {
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 503, json: { code: 'unavailable' } });
    if (attempts === 2) return route.fulfill({ json: { enabled: 'false' } });
    return route.fulfill({ json: { enabled: false } });
  });
  await page.goto('/fishmail');
  const form = page.locator('.live-join');
  for (let i = 0; i < 2; i++) {
    await expect(form.getByRole('alert')).toBeVisible();
    await expect(form.locator('form')).toHaveCount(0);
    await expect(page.locator('.mail-recovery')).toBeVisible();
    await form.getByRole('button', { name: 'Try again' }).tap();
  }
  const code = form.getByLabel('Event access code');
  await expect(code).toBeVisible();
  await form.getByLabel('Nickname').fill('Tide');
  await expect(code).toHaveJSProperty('required', true);
  await form.getByRole('button', { name: 'Join FishMail' }).tap();
  expect(joins).toHaveLength(0);
  await code.fill('example');
  await form.getByRole('button', { name: 'Join FishMail' }).tap();
  await expect(form.getByRole('alert')).toBeVisible();
  expect(joins).toEqual([{ displayName: 'Tide', code: 'example', optIn: false }]);
});

test('Big Ocean shows the nickname and full Join button above its controls without a swipe', async ({ page }) => {
  await signedOut(page, route => route.fulfill({ json: { enabled: true } }));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/fishmail/ocean');
  const panel = page.locator('.big-ocean-access');
  await expect(panel.getByLabel('Nickname')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320,568], [844,390], [568,320], [390,844], [412,915], [820,1180]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => panel.evaluate(el => {
      const nav = document.querySelector('.big-ocean-controls').getBoundingClientRect();
      const header = document.querySelector('.big-ocean-heading').getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const fields = el.querySelectorAll('input, button');
      return el.scrollTop === 0 && el.scrollWidth <= el.clientWidth && fields.length === 2 &&
        box.top >= header.bottom && box.bottom <= nav.top && nav.bottom <= innerHeight &&
        Array.from(fields).every(field => {
          const r = field.getBoundingClientRect();
          return r.top >= box.top && r.bottom <= box.bottom && r.left >= 0 && r.right <= innerWidth &&
            r.height >= 44 && field.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
    }), { message: width + ' × ' + height + ' must fit on arrival' }).toBe(true);
  }
  await page.getByRole('link', { name: 'Back to FishMail' }).tap();
  await expect(page).toHaveURL('/fishmail');
  await expect(page.getByLabel('Nickname')).toBeVisible();
});
