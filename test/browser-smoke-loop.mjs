import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en', viewport: { width: 360, height: 640 } });
  await page.goto('http://localhost:5173/?unlockAll=1');
  await page.locator('.level-btn', { hasText: 'Keep Going!' }).click();
  await page.click('#coder-intro button');
  const intro = page.locator('#loop-intro');
  await intro.waitFor({ timeout: 5000 });
  await capture(page, 'loop-lesson');
  await intro.getByRole('button', { name: '2', exact: true }).click();
  assert.match(await intro.locator('[role=status]').innerText(), /still clear/);
  await intro.getByRole('button', { name: '4', exact: true }).click();
  assert.match(await intro.locator('[role=status]').innerText(), /wall/);
  await intro.locator('#try-loop').click();
  await page.waitForSelector('#program-line .chip.card-loop');
  assert.equal(await page.locator('#program-line .chip').count(), 1);
  const loop = page.locator('#palette .card-loop');
  await page.click('#btn-frog-edit');
  assert.ok(await loop.isDisabled());
  await page.click('#btn-frog-edit');
  await page.click('#btn-help');
  for (const card of ['right', 'loop', 'left', 'loop']) {
    await page.click(`#palette .card-${card}`);
  }
  await capture(page, 'loop-preview');
  await page.click('#btn-run');
  await page.locator('.chip.active-card .loop-body', { hasText: '×2' }).waitFor();
  await capture(page, 'loop-running');
  await page.waitForSelector('#screen-win');
  assert.equal(await page.locator('#win-stats b').first().textContent(), '5');
  await page.click('#btn-next-level');
  await page.waitForSelector('#hud');
  await page.selectOption('#play-mode', 'easy');
  await loop.click();
  await page.locator('.chip .loop-body', { hasText: '🧱×2' }).waitFor();
  await page.waitForSelector('#palette .card-loop:enabled');
  await page.click('#btn-bug');
  await page.waitForSelector('#program-line .chip', { state: 'detached' });
  await loop.click();
  await page.locator('.chip .loop-body', { hasText: '🧱×2' }).waitFor();
} finally {
  await browser.close();
}
