import { test, expect } from '@playwright/test';

test.beforeEach(async ({page})=>{
 await page.route('**/api/project-click', route=>route.fulfill({status:204}));
});

test('mobile folder controls keep the selected result and search on return', async({page})=>{
 await page.goto('/projects');
 const pick=page.locator('.folder-choice');
 await expect(pick).toContainText('BrineSpace');
 await page.getByRole('button',{name:'Next project',exact:true}).tap();
 await expect(pick).toContainText('FishMail');
 await pick.tap();
 await page.locator('[data-id=futureproof]').tap();
 await page.locator('#entry .press').tap();
 await page.locator('.backlink').tap();
 await expect(pick).toContainText('Futureproof');
 const search=page.getByRole('searchbox');
 await search.fill('brine');
 await page.locator('[data-id=brinespace]').tap();
 await page.locator('#entry .press').tap();
 await page.locator('.brine-back').tap();
 await expect(search).toHaveValue('brine');
 await expect(pick).toContainText('BrineSpace');
 expect(page.url()).not.toContain('folderQuery');
 await search.fill('no such item');
 await expect(page.locator('#entry')).toContainText('No matches');
 await page.locator('.empty button').tap();
 await expect(search).toHaveValue('');
 await pick.press('Enter');
 await page.locator('#folder-results button').first().press('End');
 await expect(page.locator('#folder-results button').last()).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(pick).toBeFocused();
 await expect(pick).toHaveAttribute('aria-expanded','false');
});

test('website navigation wraps and a closed storefront cannot be opened',async({page})=>{
 await page.goto('/websites');
 const pick=page.locator('.folder-choice');
 await page.getByRole('button',{name:'Previous website'}).tap();
 await expect(pick).toContainText('Lost Hills');
 await page.getByRole('button',{name:'Next website'}).tap();
 await expect(pick).toContainText('Brin Shadewater');
 await pick.tap();
 await page.locator('[data-id=strangeharvestmerch]').tap();
 await expect(page.locator('#entry')).toContainText('Unavailable');
 await expect(page.locator('#entry a')).toHaveCount(0);
});

test('BrineSpace gallery opens originals and supports zoom, swiping, keyboard and focus restoration',async({page})=>{
 await page.goto('/projects/brinespace');
 await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
 const shots=page.locator('.shot-link');
 const viewer=page.locator('.shot-viewer');
 const pane=viewer.locator('.shot-pane');
 const count=await shots.count();
 expect(count).toBe(7);
 await shots.first().tap();
 await expect(viewer).toBeVisible();
 await page.keyboard.press('ArrowLeft');
 await expect(viewer.getByRole('status')).toContainText(count+' / '+count);
 await page.keyboard.press('ArrowRight');
 await viewer.getByRole('button',{name:'Zoom in'}).tap();
 await expect(pane).toBeFocused();
 await expect.poll(()=>pane.evaluate(el=>el.scrollWidth>el.clientWidth && el.scrollLeft>0)).toBe(true);
 await viewer.getByRole('button',{name:'Fit image'}).tap();
 await expect(pane).toHaveAttribute('data-zoomed','false');
 const box=await pane.boundingBox();
 const cdp=await page.context().newCDPSession(page);
 for (const offset of [.85,.65,.45,.25]) {
   // Space the touch samples like a finger drag so Chromium does not interpret a one-frame fling.
   await new Promise(resolve => setTimeout(resolve, 65));
   await cdp.send('Input.dispatchTouchEvent',{type:offset===.85?'touchStart':'touchMove',touchPoints:[{x:box.x+offset*box.width,y:box.y+box.height/2}]});
 }
 await new Promise(resolve => setTimeout(resolve, 85));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(viewer.getByRole('status')).toContainText('2 / '+count);
 for (let i=1; i<=count; i++) {
   await expect(pane.locator('img')).toHaveAttribute('src',await shots.nth(i%count).getAttribute('href'));
   await expect.poll(()=>pane.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
   await viewer.getByRole('button',{name:'Next screenshot'}).tap();
 }
 await page.keyboard.press('Escape');
 await expect(viewer).toHaveCount(0);
 await expect(shots.first()).toBeFocused();
});

test('desktop bookmarks open the relevant folder and searches survive browser Back',async({page})=>{
 await page.setViewportSize({width:1366,height:920});
 await page.goto('/projects/webp-example');
 await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
 await page.locator('.backlink').click();
 await expect(page.locator('#entry h2')).toContainText('Webp Me Daddy');
 await page.locator('#query').fill('futureproof');
 await page.locator('[data-id=futureproof]').click();
 await page.locator('#entry .press').click();
 await page.waitForURL('**/projects/futureproof');
 await page.goBack();
 await expect(page.locator('#query')).toHaveValue('futureproof');
 await expect(page.locator('[data-id=futureproof]')).toHaveAttribute('aria-pressed','true');
});

test('the chosen folder stays in view after the last row on a short phone',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/projects');
  await page.locator('.folder-choice').tap();
  await page.locator('.folders button').last().tap();
  await expect(page.locator('.folder-choice')).toBeInViewport({ratio:1});
  await expect(page.locator('#entry h2')).toContainText('E-ink desk device');
});
