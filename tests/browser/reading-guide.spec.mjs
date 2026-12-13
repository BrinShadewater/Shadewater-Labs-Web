import { expect, test } from '@playwright/test';

test('Research navigation follows the title, section links, Back and Top', async ({ page }) => {
  await page.goto('/research');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const trigger = page.getByRole('button', { name: /Jump to section/ });
  await page.locator('#adhd').evaluate(el => el.scrollIntoView());
  await expect(trigger).toBeHidden();
  await page.getByRole('navigation', { name: 'On this page' }).getByText('Figure 1').tap();
  await expect(trigger).toHaveText(/Figure 1/);
  await trigger.tap();
  const links = page.getByRole('navigation', { name: 'Research sections' });
  await expect(links.locator('[aria-current]')).toHaveText('Figure 1');
  await links.getByText('Cite this paper').tap();
  await expect(page.locator('#cite-this-paper')).toBeFocused();
  await expect(trigger).toHaveText(/Cite this paper/);
  await page.goBack();
  await expect(trigger).toHaveText(/Figure 1/);
  await page.locator('.reading-strip > a').tap();
  await expect(trigger).toBeHidden();
  await expect(page.locator('#top')).toBeInViewport();
});

test('BrineSpace keyboard navigation works on a direct link and in a short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 350 });
  await page.goto('/projects/brinespace#expedition-heading');
  const trigger = page.getByRole('button', { name: /Jump to section/ });
  await expect(trigger).toHaveText(/Expedition guide/);
  await trigger.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('#reading-links a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.press('Enter');
  await page.getByRole('link', { name: 'Tools', exact: true }).press('Enter');
  const target = page.locator('#brinespace-pipeline-heading');
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport({ ratio: 1 });
  expect((await target.boundingBox()).y).toBeGreaterThan(55);
});

test('Research figures keep their aspect ratio, zoom, pan and return focus', async ({ page }) => {
  await page.goto('/research#figure-1');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const opener = page.locator('#figure-1 .shot-link');
  await opener.tap();
  const dialog = page.getByRole('dialog', { name: 'Research figures' });
  await dialog.getByText('Zoom in').tap();
  const pane = dialog.locator('.shot-pane');
  await expect(pane).toBeFocused();
  expect(await pane.evaluate(el => el.scrollWidth > el.clientWidth && el.scrollLeft === 0)).toBe(true);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => pane.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await dialog.getByText('Fit image').tap();
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByText('Study sequence')).toBeVisible();
  await expect.poll(() => pane.locator('img').evaluate(img =>
    Math.abs(img.clientWidth / img.clientHeight - img.naturalWidth / img.naturalHeight))).toBeLessThan(.02);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});
