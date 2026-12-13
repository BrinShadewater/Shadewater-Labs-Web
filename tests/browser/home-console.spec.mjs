import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-prerender-route]')).toHaveCount(0);
});

test('the FishMail launch stays on the current deployment', async ({ page }) => {
  await page.getByRole('button', { name: 'FishMail', exact: true }).tap();
  const launch = page.getByRole('link', { name: /Try FishMail/ });
  await expect(launch).toHaveAttribute('href', '/fishmail');
  const destination = new URL('/fishmail', page.url()).href;
  await launch.tap();
  await expect(page).toHaveURL(destination);
  await expect(page.getByRole('heading', { name: 'FishMail', exact: true })).toBeVisible();
});

test('each featured project remembers its view and going back restores the console', async ({page}) => {
  const keys = page.locator('.keys .key');
  const heading = page.locator('h1');
  await keys.first().press('End');
  await expect(keys.last()).toBeFocused();
  await expect(heading).toHaveText('Webp Me Daddy');
  await page.locator('#toggle').tap();
  await expect(page.locator('.plate img')).toBeVisible();
  await keys.first().tap();
  await expect(page.locator('#inspect')).toBeVisible();
  await page.locator('#dial').press('ArrowLeft');
  await expect(heading).toHaveText('Webp Me Daddy');
  await expect(page.locator('.plate img')).toBeVisible();
  await page.locator('.detail').tap();
  await page.waitForURL('**/projects/webp-example');
  await page.goBack();
  await expect(heading).toHaveText('Webp Me Daddy');
  await expect(page.locator('.plate img')).toBeVisible();
  await page.locator('#toggle').tap();
  await page.locator('.plate').press('Enter');
  await expect(page.locator('#pop[open] svg')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.plate')).toBeFocused();
});

async function chromiumSwipe(page, plate) {
  const cdp = await page.context().newCDPSession(page);
  const box = await plate.boundingBox();
  for (const offset of [.8,.65,.5,.35,.2]) {
    await cdp.send('Input.dispatchTouchEvent', {type:offset===.8?'touchStart':'touchMove',
      touchPoints:[{x:box.x+offset*box.width,y:box.y+box.height/2}]});
    await new Promise(resolve => setTimeout(resolve,60));
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd', touchPoints:[]});
  await cdp.detach();
}

test('a horizontal swipe changes projects and a tap still opens the illustration', async ({page, browserName}) => {
  const plate = page.locator('.plate');
  if (browserName === 'chromium') {
    await chromiumSwipe(page, plate);
  } else {
    // WebKit has no CDP touch stream. Exercise the DOM handlers, then use a real tap.
    const handled = await plate.evaluate(element => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const start = { clientX: left + width * .8, clientY: top + height / 2 };
      const end = { ...start, clientX: left + width * .2 };
      function touch(type, point) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.assign(event, { touches: type === 'touchend' ? [] : [point], changedTouches: [point] });
        element.dispatchEvent(event);
        return event.defaultPrevented;
      }
      touch('touchstart', start);
      const vertical = touch('touchmove', { ...start, clientY: top });
      touch('touchcancel', start);
      touch('touchstart', start);
      const horizontal = touch('touchmove', end);
      touch('touchend', end);
      const click = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
      element.dispatchEvent(click);
      return { vertical, horizontal, suppressedClick: click.defaultPrevented };
    });
    expect(handled).toEqual({ vertical: false, horizontal: true, suppressedClick: true });
  }
  await expect(page.locator('h1')).toHaveText('FishMail');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await plate.tap();
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(plate).toBeFocused();
});

test('the header menu, lighting and return link work with a short mobile viewport', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.locator('#theme').tap();
  const menu = page.locator('.site-guide summary');
  await expect(menu).toBeInViewport();
  await menu.tap();
  const nav=page.getByRole('navigation',{name:'Primary'});
  await expect(nav.getByRole('link')).toHaveCount(5);
  await expect(nav).toBeInViewport({ratio:1});
  await nav.getByRole('link',{name:'Research'}).tap();
  await page.waitForURL('**/research');
  await expect(page.locator('#lighting')).toHaveValue('Day');
  await page.locator('.wordmark').tap();
  await expect(menu).toBeVisible();
  await expect(nav).toBeHidden();
  await expect(page.locator('#lighting')).toHaveValue('Day');
});
