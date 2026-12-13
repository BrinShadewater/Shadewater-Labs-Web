import { expect, test } from '@playwright/test';

test('every tool offers the matching ZIP, notes and offline example before JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  // Vite preview falls back to the homepage for extensionless URLs without JS.
  await page.goto('/projects/index.html#open-source-tools');
  const tools = page.locator('#open-source-results article');
  expect(await tools.count()).toBeGreaterThan(0);
  await expect(tools.first().locator('.tool-actions .press')).toHaveCSS('background-color', 'rgb(23, 75, 89)');
  await expect(page.locator('.tool-tasks a')).toHaveCount(await tools.count());
  for (const tool of await tools.all()) {
    const project = await tool.locator('.tool-heading').getAttribute('href');
    const repo = project.split('/').at(-1);
    const notes = await tool.getByRole('link', { name: /release notes$/ }).getAttribute('href');
    const tag = notes.split('/').at(-1);
    expect(tag).toMatch(/^v\d+\.\d+\.\d+$/);
    expect(notes).toBe(`${project}/releases/tag/${tag}`);
    const download = tool.getByRole('link', { name: /^Download ZIP/ });
    await expect(download).toHaveAttribute('href', `${project}/releases/download/${tag}/${repo}-${tag}.zip`);
    await tool.locator('summary').click();
    await expect(tool.locator('pre')).toBeVisible();
    await expect(tool.locator('pre')).toContainText('python ');
    await expect(tool.getByText('What to expect')).toBeVisible();
    const guide = await tool.locator('.tool-demo a').getAttribute('href');
    expect([project + '/blob/' + tag + '/', project + '/tree/' + tag + '/'].some(prefix => guide.startsWith(prefix))).toBe(true);
    await expect(tool.locator('.tool-copyCommands')).toBeHidden();
  }
  await page.close();
});

test('a task shortcut reveals a filtered-out tool and supports keyboard and manual copy', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  await page.goto('/projects?category=games#open-source-tools');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  const task = page.getByRole('link', { name: 'Clean a GIF' });
  const loop = page.locator('#transparent-gif-loop-skill');
  await expect(loop).toHaveCount(0);
  await task.press('Enter');
  await expect(loop).toBeFocused();
  await expect(page).toHaveURL('/projects#transparent-gif-loop-skill');
  await expect(loop.getByRole('link', { name: /Download ZIP/ })).toBeVisible();
  await loop.locator('summary').press('Enter');
  await loop.getByRole('button', { name: 'Copy commands' }).click();
  await expect(loop.locator('.tool-copyCommands').getByRole('status')).toContainText('manually');
  await expect(loop.locator('pre')).toContainText('examples/run_demo.py');
  await loop.getByRole('button', { name: /Copy link to/ }).click();
  const url = loop.getByRole('textbox');
  await expect(url).toBeFocused();
  await expect(url).toHaveValue(/\/projects#transparent-gif-loop-skill$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL('/projects?category=games#open-source-tools');
  await expect(loop).toHaveCount(0);
});

test('a tool copies its exact demo and shares a clean link without the folder search', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async text => { window.copied = text; } },
    });
  });
  await page.goto('/projects');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
  await page.getByRole('searchbox').fill('Clean a GIF');
  await expect(page.locator('#entry h2')).toContainText('Transparent Gif Loop Skill');
  await page.locator('#entry a[href="#transparent-gif-loop-skill"]').click();
  const release = page.locator('#transparent-gif-loop-skill');
  await release.locator('summary').press('Enter');
  await release.getByRole('button', { name: 'Copy commands' }).click();
  await expect(release.locator('.tool-copyCommands [role=status]')).toHaveText('Copied');
  expect(await page.evaluate(() => window.copied)).toBe(await release.locator('pre').textContent());
  await release.getByRole('button', { name: /Copy link to/ }).click();
  await expect(release.locator('.folder-copy button')).toHaveText('Link copied');
  expect(await page.evaluate(() => window.copied)).toBe(new URL('/projects#transparent-gif-loop-skill', page.url()).href);
});
