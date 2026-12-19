import assert from 'node:assert/strict';
import { launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en', viewport: { width: 390, height: 844 } });
  await page.goto(`${process.env.BASE_URL ?? 'http://localhost:5173'}/?unlockAll=1`);
  await page.locator('.level-btn', { hasText: 'Frog Replay' }).click();
  await page.click('#coder-intro button');
  for (const mode of ['coder', 'easy']) {
    if (mode === 'easy') {
      await page.click('#btn-reset');
      await page.selectOption('#play-mode', mode);
    }
    await page.click('#btn-frog-edit');
    await page.click('#palette .card-forward');
    await page.click('#palette .card-forward');
    await page.click('#btn-frog-edit');
    await page.click('#palette .card-frog');
    if (mode === 'coder') {
      await page.click('#palette .card-frog');
      await page.click('#btn-run');
    }
    const steps = mode === 'coder' ? [[1, 1], [1, 2], [2, 1], [2, 2]] : [[1, 1], [1, 2]];
    for (const [call, step] of steps) {
      await page.waitForSelector(
        `#program-area:has(#program-line .card-frog.active-card:not(.taken):nth-child(${call})) ` +
        `#frog-line .active-card:nth-child(${step})`, { timeout: 3000 },
      );
    }
    await page.waitForSelector('#btn-frog-edit:enabled');
    assert.equal(await page.locator('#program-area .active-card').count(), 0);
  }
} finally {
  await browser.close();
}
