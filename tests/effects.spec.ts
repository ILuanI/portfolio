import {test, expect} from '@playwright/test';

test('simulated send shows the cat confirmation and dismisses it by itself', async ({page}) => {
  await page.goto('/en');
  await page.getByLabel('Your email').fill('visitor@example.com');
  await page.getByLabel('Your message', {exact: true}).fill('Hello, I have a project idea.');
  await page.getByRole('button', {name: 'Send message', exact: true}).click();
  const dialog = page.getByRole('dialog', {name: 'Message sent!'});
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("I'll reply to your email");
  await expect(dialog.getByRole('button')).toHaveCount(0);
  await expect(dialog.locator('.cat-tail')).toHaveCount(1);
  await expect(page.locator('#contact-message')).toHaveValue('');
  await expect(page.getByRole('radio', {name: 'Email'})).toBeChecked();
  await expect(dialog).not.toBeVisible({timeout: 5_000});
});

test('copying the email shows a success toast', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/en');
  await page.getByRole('button', {name: 'Copy email'}).click();
  await expect(page.locator('[data-sonner-toast]')).toContainText('Email copied');
});

test('navigation bar can move to every side and remembers the choice', async ({page}) => {
  await page.goto('/en');
  const header = page.locator('.site-header');
  for (const [position, label] of [['left', 'Left'], ['right', 'Right'], ['bottom', 'Bottom'], ['top', 'Top (default position)']]) {
    await page.getByRole('button', {name: 'Move navigation bar'}).click();
    await page.getByRole('button', {name: label, exact: true}).click();
    await expect(header).toHaveAttribute('data-position', position);
    await expect(page.locator('html')).toHaveAttribute('data-nav', position);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.getByRole('button', {name: 'Move navigation bar'}).click();
  await page.getByRole('button', {name: 'Left', exact: true}).click();
  await page.reload();
  await expect(header).toHaveAttribute('data-position', 'left');
  const nav = await page.locator('.site-nav').boundingBox();
  const main = await page.locator('.portfolio-main').boundingBox();
  expect(nav!.x + nav!.width).toBeLessThanOrEqual(main!.x);
});

test('clicking the move handle previews every edge; arrows and Escape work', async ({page}) => {
  await page.goto('/en');
  const handle = page.getByRole('button', {name: 'Move navigation bar'});
  await handle.click();
  const zones = page.locator('.nav-drop-zone');
  await expect(zones).toHaveCount(4);
  await expect(page.getByRole('button', {name: 'Top (default position)', exact: true})).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', {name: 'Right', exact: true})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(zones).toHaveCount(0);
  await expect(handle).toBeFocused();
  await expect(page.locator('.site-header')).toHaveAttribute('data-position', 'top');
});

test('dragging the bar to an edge docks it there', async ({page, isMobile}) => {
  test.skip(isMobile);
  await page.goto('/en');
  const box = (await page.getByRole('button', {name: 'Move navigation bar'}).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(400, 360, {steps: 8});
  await expect(page.locator('.nav-drop-layer')).toBeVisible();
  await page.mouse.move(30, 360, {steps: 8});
  await expect(page.locator('.nav-drop-zone[data-edge="left"]')).toHaveAttribute('data-active', 'true');
  await page.mouse.up();
  await expect(page.locator('.site-header')).toHaveAttribute('data-position', 'left');
  await expect(page.locator('.nav-drop-layer')).toHaveCount(0);
  await expect(page.locator('.site-header')).not.toHaveAttribute('data-dragging');
});

test.describe('portrait cat', () => {
  test.use({reducedMotion: 'no-preference'});

  test('replaces the orbiting icons, strolls along the photo and hops when clicked', async ({page}) => {
    await page.goto('/en');
    await expect(page.locator('.fx-orbit')).toHaveCount(0);
    const cat = page.getByRole('button', {name: 'Portrait cat: click to play with it'});
    await expect(cat).toBeVisible();
    await expect(cat).toHaveAttribute('data-pose', 'walk', {timeout: 6_000});
    await cat.click();
    await expect(page.locator('.pc-spark')).toHaveCount(1);
    await expect(cat).toHaveAttribute('data-pose', 'sit');
  });

  test('stops and watches a nearby cursor', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/en');
    const cat = page.locator('.pc');
    await expect(cat).toHaveAttribute('data-pose', 'walk', {timeout: 6_000});
    const box = (await page.locator('.portrait-composition').boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.15, {steps: 4});
    await expect(cat).toHaveAttribute('data-pose', 'sit');
    expect(await cat.evaluate((el) => el.style.getPropertyValue('--ex'))).not.toBe('');
  });
});
