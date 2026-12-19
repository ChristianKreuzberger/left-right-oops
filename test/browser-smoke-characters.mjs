import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:5173/');
  await page.click('#moves-intro button');
  const selected = page.locator('#character-options [aria-pressed=true]');
  assert.equal(await selected.getAttribute('value'), 'turtle');

  // Switch between moves on the nine-card shortest route, including after turning.
  const choices = ['monster', 'duck', 'smiley', 'bunny', 'robot', 'rocket', 'turtle', 'duck', 'monster'];
  for (const [i, id] of choices.entries()) {
    await page.click('#btn-character');
    if (i === 0) await capture(page, 'characters');
    await page.click(`#character-options [value=${id}]`);
    assert.equal(await selected.getAttribute('value'), id);
    assert.equal(await page.locator('#program-line .chip').count(), i);
    await page.click(i === 4 ? '.card-btn.card-right' : '.card-btn.card-forward');
  }
  await page.waitForSelector('#screen-win');
  assert.equal(await page.locator('#win-stats b').first().textContent(), '9');
  await page.reload();
  await page.waitForSelector('#hud');
  assert.equal(await selected.getAttribute('value'), 'monster');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
