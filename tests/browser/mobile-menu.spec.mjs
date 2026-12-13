import { expect, test } from '@playwright/test';

test('Sea Glass menu restores focus and the selected section marks Projects as current', async ({page})=>{
  await page.goto('/');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const menu=page.locator('.site-guide summary');
  const projects=page.getByRole('navigation',{name:'Primary'}).getByRole('link',{name:/^Projects/});
  await expect(projects).toBeHidden();
  await page.locator('#theme').focus();
  await page.keyboard.press('Tab');
  await expect(menu).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(projects).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(projects).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await projects.press('Enter');
  await expect(page).toHaveURL('/projects');
  await expect(page.locator('h1')).toBeFocused();
  await expect(projects).toHaveAttribute('aria-current','page');
  await page.locator('.wordmark').press('Enter');
  await expect(page).toHaveURL('/');
  await expect(menu).toBeVisible();
  await expect(projects).toBeHidden();
});
