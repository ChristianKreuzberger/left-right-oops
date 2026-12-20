import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true });
  await page.goto(`${process.env.BASE_URL || 'http://localhost:5173'}/?unlockAll=1`);
  await page.locator('.level-btn').nth(5).click();
  await page.click('#coder-intro button');
  await page.tap('.card-btn.card-forward');
  const run = page.locator('#btn-run');
  const picker = page.locator('#speed-picker');
  const touch = await page.context().newCDPSession(page);
  const { x, y, width, height } = await run.boundingBox();
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
  });
  await picker.waitFor();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await page.isVisible('#bottom-bar.busy'), false);
  assert.equal(await picker.locator('[aria-pressed=true]').innerText(), '1×');
  await capture(page, 'speed-picker');

  async function playAt(speed) {
    await picker.getByText(speed).tap();
    const start = performance.now();
    await run.tap();
    await page.waitForSelector('#bottom-bar.busy');
    await page.waitForSelector('#bottom-bar.busy', { state: 'hidden' });
    assert.equal(await page.isVisible('.chip.taken'), true);
    return performance.now() - start;
  }
  const slow = await playAt('0.5×');
  await run.press('ArrowDown');
  assert.equal(await picker.locator('[aria-pressed=true]').innerText(), '0.5×');
  const fast = await playAt('4×');
  assert.ok(fast < slow, `4× took ${fast} ms, 0.5× took ${slow} ms`);
  await page.reload();
  await page.click('#restore-cards');
  await run.click({ delay: 650 });
  await picker.waitFor();
  assert.equal(await run.getAttribute('data-speed'), '4×');
  assert.equal(await picker.locator('[aria-pressed=true]').innerText(), '4×');
} finally {
  await browser.close();
}
