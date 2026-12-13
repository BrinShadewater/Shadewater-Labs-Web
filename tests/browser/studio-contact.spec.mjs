import { test, expect } from '@playwright/test';

test('home menu opens contact, email matches both actions, and copy works', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.locator('.site-guide summary').tap();
  await page.getByRole('link', { name: 'Contact Alex' }).tap();
  await expect(page).toHaveURL('/about#contact');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(page.locator('#contact')).toBeInViewport({ ratio: 1 });
  const address = page.locator('.studio-email');
  const mail = await address.textContent();
  await expect(address).toHaveAttribute('href', 'mailto:' + mail);
  await expect(page.getByRole('link', { name: 'Email Alex' })).toHaveAttribute('href', 'mailto:' + mail);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy email' }).tap();
  await expect(page.getByRole('status')).toHaveText('Email address copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(mail);
});

test('project footer reaches contact with manual copy and keyboard access to bug reports', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto('/projects/brinespace');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Contact', exact: true }).press('Enter');
  await expect(page).toHaveURL('/about#contact');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Copy email' }).press('Enter');
  await expect(page.getByRole('status')).toContainText('Copy the address');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(await page.locator('.studio-email').textContent());
  await page.locator('.studio-repos summary').press('Enter');
  await page.keyboard.press('Tab');
  const tools = page.locator('.studio-repos a');
  await expect(tools.first()).toBeFocused();
  await expect(tools.last()).toBeVisible();
  for (const link of await tools.all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/github\.com\/BrinShadewater\/[\w-]+$/);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
