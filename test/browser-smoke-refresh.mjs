import assert from 'node:assert/strict';
import { launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en', viewport: { width: 360, height: 640 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const restore = page.locator('#restore-program');
  const play = card => page.click(`#palette .card-${card}`);
  await page.goto('http://localhost:5173/?unlockAll=1');
  await page.locator('.level-btn', { hasText: 'Frog Replay' }).click();
  await page.click('#coder-intro button');
  await page.reload();
  await page.waitForSelector('#hud', { timeout: 5000 });
  assert.match(await page.innerText('#level-title'), /Frog Replay/);
  assert.equal(await restore.isVisible(), false);
  await page.click('#btn-frog-edit');
  await play('forward');
  await page.reload();
  await restore.waitFor();
  await page.reload();
  await page.click('#restore-cards');
  await page.waitForSelector('#frog-line .card-forward');
  await play('frog');
  await play('right');
  await page.reload();
  await page.click('#restore-cards');
  await page.waitForSelector('#program-line .card-frog + .card-right');
  assert.equal(await page.locator('#frog-line .card-forward').count(), 1);
  await page.reload();
  await page.click('#start-fresh');
  await restore.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.chip').count(), 0);
  await page.reload();
  await page.waitForSelector('#hud');
  assert.equal(await restore.isVisible(), false);
  await page.click('#btn-home');
  await page.reload();
  await page.waitForSelector('#screen-levelselect');

  // Easy plays immediately: restoring must rebuild both the board and Undo.
  await page.goto('http://localhost:5173/');
  await page.click('#character-options [value=turtle]');
  await page.click('#moves-intro button');
  await play('forward');
  await play('right');
  await page.reload();
  await page.click('#restore-cards');
  await page.waitForSelector('#program-line .card-right');
  await page.click('#btn-bug');
  await page.waitForSelector('#palette .card-forward:enabled');
  assert.equal(await page.locator('#program-line .chip').count(), 1);
  for (const card of ['forward', 'forward', 'forward', 'right', 'forward', 'forward', 'forward', 'forward']) {
    await play(card);
  }
  await page.waitForSelector('#screen-win');

  // Earlier Frog calls must keep the definition they originally played.
  await page.evaluate(() => localStorage.setItem('leftRightOops.unlocked', '7'));
  await page.click('#btn-win-home');
  await page.locator('.level-btn', { hasText: 'Frog Replay' }).click();
  await page.selectOption('#play-mode', 'easy');
  await page.click('#btn-frog-edit');
  await play('forward');
  await page.click('#btn-frog-edit');
  await play('frog');
  await page.click('#btn-frog-edit');
  await page.click('#frog-line .card-forward');
  for (const card of ['right', 'forward', 'left', 'forward']) await play(card);
  await page.click('#btn-frog-edit');
  await page.reload();
  await page.click('#restore-cards');
  await page.waitForSelector('#program-line .card-frog');
  assert.equal(await page.inputValue('#play-mode'), 'easy');
  for (let i = 0; i < 6; i++) await play('frog');
  await play('right');
  await play('forward');
  await page.waitForSelector('#screen-win');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
