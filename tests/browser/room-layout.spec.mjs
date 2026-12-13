import { expect, test } from '@playwright/test';

const route = '/projects/brinespace/asset-pipeline';

test('BrineSpace case study switches between the four authored rooms and tracks the filter rack', async ({ page }) => {
  await page.goto('/projects/brinespace#brinespace-pipeline-heading');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Read the asset case study' }).tap();
  await expect(page).toHaveURL(route);
  const plan = page.getByRole('img', { name: /intake with doors/ });
  const mark = page.getByRole('button', { name: 'Mark filters' });
  await mark.tap();
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  const layouts = [
    ['North', 'east, south and west', 49, 'upper right'],
    ['East', 'north, south and west', 434, 'right wall'],
    ['South', 'north, east and west', 819, 'lower right'],
    ['West', 'north, east and south', 1204, 'left wall'],
  ];
  const markerPositions = [];
  for (const [side, doors, offset, placement] of layouts) {
    const key = page.getByRole('radio', { name: side });
    await key.tap();
    await expect(key).toBeChecked();
    await expect(plan).toHaveAccessibleName(side + ' intake with doors to the ' + doors + '.');
    await expect(plan.locator('svg')).toHaveAttribute('viewBox', offset + ' 252 352 412');
    await expect(page.locator('.room-observation')).toContainText(placement);
    markerPositions.push(await plan.locator('circle').first().evaluate(node => node.parentNode.getAttribute('transform')));
  }
  expect(new Set(markerPositions).size).toBe(4);
  await mark.tap();
  await expect(plan.locator('circle')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'West' })).toBeChecked();
});

test('keyboard controls change the intake and the full board zoom follows the selected room', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 360 });
  await page.goto(route);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'North' }).press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'South' })).toBeChecked();
  const board = page.getByRole('link', { name: 'View all rotations' });
  await board.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Desalination Unit artwork' });
  await expect(dialog.getByText('All four rotations')).toBeVisible();
  await dialog.getByText('Zoom in').press('Enter');
  const pane = dialog.locator('.shot-pane');
  await expect(pane).toBeFocused();
  const center = await pane.evaluate(el => (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth);
  expect(center).toBeCloseTo(995 / 1600, 2);
  await dialog.getByText('Fit image').press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText(/Windows 0.4.0 RC1/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('Original wall art')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(board).toBeFocused();
  await expect(page.getByRole('radio', { name: 'South' })).toBeChecked();
});

test('a phone bookmark keeps the right section in view after the interactive plan loads', async ({page}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(route + '#asset-source');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await expect(page.locator('#asset-source')).toBeInViewport({ ratio: 1 });
  await page.getByRole('link', { name: 'Enlarge original wall art' }).tap();
  await expect(page.getByRole('dialog').locator('img')).toHaveAttribute('src', '/brinespace-desalination-source.webp');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test.describe('prerendered fallback', () => {
  test.use({ javaScriptEnabled: false });
  test('room board and project directory are available without active controls', async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('.static-board img')).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'View all rotations' })).toHaveAttribute('href', '/brinespace-desalination-rotations.webp');
    await page.goto('/projects');
    await expect(page.locator('.project-index')).toHaveJSProperty('open', true);
    await expect(page.locator('#case-studies')).toBeVisible();
    await expect(page.locator('.index-filters')).toBeHidden();
    await page.goto('/projects/webp-example');
    await expect(page.locator('.webp-copy-html')).toBeHidden();
    await expect(page.locator('pre code')).toBeVisible();
  });
});
