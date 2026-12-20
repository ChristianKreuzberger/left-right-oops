import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
const customization = process.env.VITE_CHARACTER_CUSTOMIZATION === 'true';
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:5173/');
  const selected = page.locator('#character-options [aria-pressed=true]');
  await page.waitForSelector('#characters[open]');
  assert.equal(await page.isVisible('#moves-intro'), false);
  assert.equal(await selected.getAttribute('value'), 'robot');
  assert.equal(await page.locator('#character-options button').count(), 9);
  await capture(page, 'characters');
  assert.equal(await page.isVisible('#btn-customize'), customization);
  let robot = await selected.locator('img').getAttribute('src');
  if (customization) {
    await page.click('#btn-customize');
    await page.click('#paint button:last-child');
    await page.click('#next-hat');
    robot = await page.getAttribute('#outfit-preview', 'src');
    await page.click('#next-hat');
    assert.equal(await page.isDisabled('#wear'), true);
    await page.click('#previous-hat');
    await page.click('#wear');
  } else {
    await selected.click();
  }
  await page.waitForSelector('#moves-intro');
  assert.equal(await page.getAttribute('#moves-intro img', 'src'), robot);
  await page.click('#moves-intro button');
  await page.click('#btn-character');
  await page.click('#character-options [value=monster]');
  assert.equal(await page.getAttribute('#btn-character img', 'src'), await selected.locator('img').getAttribute('src'));

  // Switch between moves on the nine-card shortest route, including after turning.
  const choices = ['monster', 'duck', 'smiley', 'bunny', 'robot', 'rocket', 'turtle', 'racer', 'teddy'];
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
  assert.equal(await page.isVisible('#btn-reward'), customization);
  if (customization) {
    await page.click('#btn-reward');
    assert.match(await page.textContent('#hat-name'), /Crown/);
    await page.click('#wear');
  }
  const teddy = await page.getAttribute('#btn-character img', 'src');
  await page.reload();
  await page.waitForSelector('#characters[open]');
  assert.equal(await selected.getAttribute('value'), 'teddy');
  assert.equal(await selected.locator('img').getAttribute('src'), teddy);
  assert.equal(await page.getAttribute('#character-options [value=robot] img', 'src'), robot);
  await page.keyboard.press('Enter');
  await page.click('#btn-reset');
  assert.equal(await page.isVisible('#characters'), false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
