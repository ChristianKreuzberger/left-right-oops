import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:5173/');
  const selected = page.locator('#character-options [aria-pressed=true]');
  await page.waitForSelector('#characters[open]');
  assert.equal(await page.isVisible('#moves-intro'), false);
  assert.equal(await selected.getAttribute('value'), 'turtle');
  assert.equal(await page.locator('#character-options button').count(), 7);
  await capture(page, 'characters');
  await page.click('#character-options [value=monster]');
  await page.waitForSelector('#moves-intro');
  assert.equal(await page.getAttribute('#moves-intro img', 'src'), await selected.locator('img').getAttribute('src'));
  await page.click('#moves-intro button');

  // Switch between moves on the nine-card shortest route, including after turning.
  const choices = ['monster', 'duck', 'smiley', 'bunny', 'robot', 'rocket', 'turtle', 'duck', 'monster'];
  for (const [i, id] of choices.entries()) {
    if (i > 0) {
      await page.click('#btn-character');
      await page.click(`#character-options [value=${id}]`);
    }
    assert.equal(await selected.getAttribute('value'), id);
    assert.equal(await page.locator('#program-line .chip').count(), i);
    await page.click(i === 4 ? '.card-btn.card-right' : '.card-btn.card-forward');
  }
  await page.waitForSelector('#screen-win');
  assert.equal(await page.locator('#win-stats b').first().textContent(), '9');
  await page.reload();
  await page.waitForSelector('#characters[open]');
  assert.equal(await selected.getAttribute('value'), 'monster');
  await page.keyboard.press('Enter');
  await page.click('#btn-reset');
  assert.equal(await page.isVisible('#characters'), false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
