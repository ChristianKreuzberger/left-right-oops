// Run against npm run dev. Set SCREENSHOT_DIR to keep the captures.
import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true,
  });
  await page.addInitScript(() => {
    localStorage.setItem('leftRightOops.difficulty', 'coder');
    localStorage.setItem('leftRightOops.unlocked', '7');
    localStorage.setItem('leftRightOops.grades', JSON.stringify({
      'level-6-write-mixed.json': { moves: 12, grade: 'A+' },
    }));
  });
  await page.goto('http://localhost:5173/?unlockAll=1');
  const level = page.locator('.level-btn').nth(6);
  await level.scrollIntoViewIfNeeded();
  await capture(page, 'levels');
  const name = await level.locator('.lvl-name').boundingBox();
  const moves = await level.locator('.lvl-moves').boundingBox();
  await level.tap();
  await page.waitForSelector('#coder-intro');
  await capture(page, 'coder-intro');
  await page.tap('#coder-intro button');
  await page.waitForSelector('#toast');
  await capture(page, 'instructions');
  await page.locator('#toast').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const title = await page.locator('#level-title').boundingBox();
  const toast = await page.locator('#toast').boundingBox();
  await page.tap('#btn-home');
  await page.locator('.level-btn').nth(11).tap();
  await page.tap('#btn-frog-edit');
  await page.evaluate(() => {
    for (let i = 0; i < 20; i++) document.querySelector('.card-btn.card-forward').click();
  });
  await page.waitForSelector('#toast', { state: 'hidden' });
  await capture(page, 'frog');
  assert.ok(name.y + name.height <= moves.y, 'Level name overlaps saved score');
  assert.ok(title.y + title.height <= toast.y, 'Hint overlaps level title');
  assert.ok(await page.locator('#frog-line').evaluate(el => el.scrollWidth > el.clientWidth),
    'Long Frog programs should scroll horizontally');
  for (const [width, height] of [[320, 568], [640, 360], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const controls = await page.locator('#controls-row button:visible').evaluateAll(
      buttons => buttons.map(b => b.getBoundingClientRect().toJSON()),
    );
    assert.equal(controls.length, 6);
    await page.tap('#btn-frog-edit');
    assert.equal(await page.locator('#controls-row button:visible').count(), 7);
    await page.tap('#btn-frog-edit');
    const picker = await page.locator('#play-mode').boundingBox();
    assert.ok(picker.x > width / 2 && picker.x + picker.width <= width && picker.y < 20);
    assert.ok(controls.every(b => b.left >= 0 && b.right <= width && b.bottom <= height
      && b.top === controls[0].top), `Undo, cards and Run must fit in one row at ${width}px`);
    await capture(page, `frog-${width}`);
  }
} finally {
  await browser.close();
}
