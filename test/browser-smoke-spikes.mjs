import assert from 'node:assert/strict';
import { launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en', viewport: { width: 390, height: 844 } });
  await page.goto('http://localhost:5173/?unlockAll=1');
  await page.locator('.level-btn', { hasText: 'Fatal Bug' }).click();
  await page.click('#coder-intro button');
  const forward = page.locator('#palette .card-forward');
  const crash = page.locator('#crash');
  await page.click('#btn-help');
  for (let i = 0; i < 3; i++) await forward.click();
  await page.click('#btn-run');
  await crash.waitFor();
  assert.equal(await page.locator('#program-line .taken').count(), 2);
  await page.keyboard.press('Escape');
  assert.equal(await crash.isVisible(), true);
  await page.click('#btn-restart');
  assert.equal(await page.locator('#program-line .chip').count(), 0);

  await page.selectOption('#play-mode', 'easy');
  await forward.click();
  await forward.click();
  await crash.waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('leftRightOops.grades')), null);
  await page.click('#btn-crash-home');
  await page.waitForSelector('#screen-levelselect');
} finally {
  await browser.close();
}
