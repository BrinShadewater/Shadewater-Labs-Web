import { expect, test } from '@playwright/test';

const viewer = '#pop[open]';
async function openPage(page, path = '/') {
  await page.goto(path);
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
}

test('station details fit a small phone and lead to the real room layout', async ({page}) => {
  await page.setViewportSize({width: 320, height: 568});
  await openPage(page);
  await page.locator('#theme').tap();
  await page.locator('.plate').tap();
  const dialog = page.locator(viewer);
  await expect(dialog).toHaveAccessibleName('BrineSpace — Station cutaway');
  await expect(dialog).toBeInViewport({ratio:1});
  await expect(dialog.locator('.lens-action')).toBeInViewport({ratio:1});
  await dialog.getByRole('button',{name:'BRINE core'}).tap();
  await expect(dialog.locator('.brine-close')).toBeVisible();
  const suit = dialog.getByRole('switch',{name:'Wetsuit'});
  await expect(suit).not.toBeChecked();
  await suit.tap();
  await expect(suit).toBeChecked();
  await expect(dialog.locator('.suit-wetsuit').first()).toBeVisible();
  await dialog.getByRole('button',{name:'Station',exact:true}).tap();
  await expect(dialog.locator('[data-detail=core]')).toBeFocused();
  await dialog.getByRole('button',{name:'Desalination Unit'}).tap();
  const room = dialog.getByRole('link',{name:'Room layout'});
  await expect(room).toBeInViewport({ratio:1});
  await room.tap();
  await expect(page).toHaveURL('/projects/brinespace/asset-pipeline');
  await expect(page.locator(viewer)).toHaveCount(0);
  await expect(page.getByRole('img',{name:/North intake with doors/})).toBeVisible();
  await page.getByRole('radio',{name:'West'}).tap();
  await expect(page.getByRole('img',{name:/West intake with doors/})).toBeVisible();
});

test('a pinch and a drag move only the artwork and leave the current project in place', async ({page}) => {
  await openPage(page);
  await page.locator('.plate').tap();
  const dialog = page.locator(viewer);
  const frame = dialog.locator('.lens-plane');
  const box = await frame.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, offsets) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: offsets.map((dx, id) => ({x:x + dx, y, id})),
  });
  await touch('touchStart', [-32,32]);
  for (const d of [44,64,80]) await touch('touchMove', [-d,d]);
  await touch('touchEnd', []);
  await expect(frame).toHaveAttribute('data-zoomed','true');
  const art = dialog.locator('.lens-art');
  const initial = await art.boundingBox();
  expect(initial.width).toBeGreaterThan(2 * box.width);
  await touch('touchStart', [60]);
  for (const d of [35,10,-15,-40]) await touch('touchMove',[d]);
  await touch('touchEnd', []);
  await expect.poll(async () => (await art.boundingBox()).x).toBeLessThan(initial.x - 50);
  await expect(frame).toHaveAttribute('data-zoomed','true');
  await dialog.locator('.lens-fit').tap();
  await expect(dialog.locator('.lens-fit')).toHaveText('100%');
  await dialog.locator('.lens-close').tap();
  await expect(page.locator('.plate')).toBeFocused();
  await expect(page.locator('h1')).toHaveText('BrineSpace');
});

test('keyboard and mouse can inspect the station, switch media and return to the exact control', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 760});
  await openPage(page);
  await page.locator('#inspect').press('Enter');
  const dialog = page.locator(viewer);
  await expect(dialog).toHaveAccessibleName('BrineSpace — BRINE core');
  await page.keyboard.press('Escape');
  await expect(page.locator('#inspect')).toBeFocused();
  await page.locator('.plate').press('Enter');
  await page.keyboard.press('=');
  await expect(dialog.locator('.lens-fit')).toContainText('150%');
  const art = dialog.locator('.lens-art');
  const before = await art.boundingBox();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await art.boundingBox()).x).toBeLessThan(before.x - 45);
  await page.keyboard.press('0');
  await expect(dialog.locator('.lens-fit')).toHaveText('100%');
  await dialog.getByRole('button',{name:'Screenshot'}).press('Enter');
  await expect(dialog).toHaveAccessibleName('BrineSpace — Screenshot');
  await expect(dialog.locator('img')).toBeVisible();
  await dialog.locator('.lens-plane').click();
  const start = await art.boundingBox();
  const box = await dialog.locator('.lens-plane').boundingBox();
  await page.mouse.move(box.x + 120, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x + 210, box.y + 120, {steps:6});
  await page.mouse.up();
  await expect.poll(async () => (await art.boundingBox()).x).toBeGreaterThan(start.x + 65);
  await page.keyboard.press('Escape');
  await expect(page.locator('.plate')).toBeFocused();
  await page.locator('.plate').press('Enter');
  await expect(dialog.locator('.lens-fit')).toHaveText('100%');
  await expect(dialog).toHaveAccessibleName('BrineSpace — Station cutaway');
});

test('the catalogue and console both support illustrations and screenshots in landscape', async ({page}) => {
  await page.setViewportSize({width:667,height:320});
  for (const [path, title, illustration] of [
    ['/projects?item=fishmail', 'FishMail', 'Aquarium study'],
    ['/','Webp Me Daddy','Export sizes'],
  ]) {
    await openPage(page,path);
    if (path === '/') await page.locator('.keys .key').last().tap();
    await page.locator('.plate').tap();
    const dialog = page.locator(viewer);
    await expect(dialog).toHaveAccessibleName(title + ' — ' + illustration);
    await expect(dialog).toBeInViewport({ratio:1});
    await dialog.locator('.lens-action').tap();
    await expect(dialog).toHaveAccessibleName(title + ' — Screenshot');
    await expect(dialog.locator('img')).toBeVisible();
    await expect(dialog.locator('.lens-action')).toBeInViewport({ratio:1});
    await dialog.locator('.lens-action').tap();
    await expect(dialog).toHaveAccessibleName(title + ' — ' + illustration);
    await dialog.locator('.lens-close').tap();
    await expect(page.locator('.plate')).toBeFocused();
  }
});
