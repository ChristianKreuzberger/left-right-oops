import assert from 'node:assert/strict';
import { launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en', viewport: { width: 390, height: 844 } });
  await page.goto(`${process.env.BASE_URL ?? 'http://localhost:5173'}/?unlockAll=1`);
  await page.locator('.level-btn', { hasText: 'Frog Replay' }).click();
  await page.click('#coder-intro button');
  const program = page.locator('#program-line');
  const chips = program.locator('.chip');
  const add = count => page.locator('#palette .card-forward').evaluate((button, n) => {
    for (let i = 0; i < n; i++) button.click();
  }, count);
  const widths = () => page.locator('#program-line, #frog-line').evaluateAll(rows => rows.map(row => row.clientWidth));
  const empty = await widths();
  await page.click('#frog-label');
  await add(8);
  assert.deepEqual(await widths(), empty, 'editing Frog keeps both targets stable');
  await page.click('#btn-frog-edit');
  const forward = page.locator('#palette .card-forward');
  await forward.dragTo(program, { force: true, targetPosition: { x: 30, y: -8 } });
  assert.equal(await chips.count(), 1, 'accept a drop just above the program');
  await forward.dragTo(page.locator('#frog-line'), { force: true, targetPosition: { x: 30, y: -1 } });
  assert.equal(await page.locator('#frog-line .chip').count(), 9, 'gap drop goes to the nearer row');
  await add(10);
  assert.deepEqual(await widths(), empty, 'adding cards keeps both targets stable');
  const secondRow = await chips.evaluateAll(items => items.findIndex(el => el.offsetTop > items[0].offsetTop));
  assert.ok(secondRow > 0, 'program wraps onto another row');
  await page.locator('#palette .card-right').dragTo(chips.nth(secondRow), { targetPosition: { x: 5, y: 20 } });
  assert.ok(await chips.nth(secondRow).evaluate(el => el.classList.contains('card-right')));
  await add(30);
  assert.ok(await program.evaluate(el => el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1));
  for (const [width, height] of [[320, 568], [640, 360], [1100, 800]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await program.evaluate(el => el.scrollWidth === el.clientWidth), `horizontal overflow at ${width}px`);
    const bottom = await page.locator('#bottom-bar').boundingBox();
    const top = await page.locator('#top-bar').boundingBox();
    assert.ok(bottom.y - top.y - top.height >= height / 4, `not enough board space at ${width}px`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await program.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await page.click('#btn-run');
  await page.waitForSelector('#program-line .active-card:first-child');
  assert.equal(await program.evaluate(el => el.scrollTop), 0, 'playback returns to the first row');
} finally {
  await browser.close();
}
