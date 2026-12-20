import assert from 'node:assert/strict';
import { launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'en', viewport: { width: 390, height: 844 } });
  await page.goto('http://localhost:5173/?unlockAll=1');
  await page.locator('.level-btn', { hasText: 'Frog Replay' }).click();
  await page.click('#coder-intro button');
  const palette = card => page.locator(`#palette .card-${card}`);
  const main = page.locator('#program-line .chip');
  const frog = page.locator('#frog-line .chip');
  await palette('forward').click();
  await page.click('#btn-run');
  await page.waitForSelector('#btn-bug.attention');
  await page.click('#btn-bug');
  await page.waitForSelector('#btn-frog-edit:enabled');
  await main.first().click();
  assert.equal(await main.count(), 0, 'rewound cards must be editable');

  await palette('forward').click();
  await palette('right').click();
  await palette('frog').dragTo(main.last(), { targetPosition: { x: 34, y: 15 } });
  const frogLine = page.locator('#frog-line');
  await main.last().dragTo(frogLine);
  assert.equal(await frog.count(), 0, 'cannot teach Frog to itself');
  assert.equal(await main.count(), 3, 'invalid drag must not delete the tile');
  await main.first().dragTo(frogLine);
  assert.equal(await main.count(), 2);
  assert.equal(await frog.count(), 1);
  await palette('left').dragTo(frog.first(), { targetPosition: { x: 4, y: 15 } });
  assert.equal(await frog.count(), 2);
  assert.ok(await frog.first().evaluate(el => el.classList.contains('card-left')));
  await frog.first().dragTo(main.first(), { targetPosition: { x: 4, y: 15 } });
  assert.equal(await frog.count(), 1);
  await main.first().dragTo(main.last(), { targetPosition: { x: 34, y: 15 } });
  assert.ok(await main.last().evaluate(el => el.classList.contains('card-left')));

  await page.click('#btn-run');
  await page.waitForSelector('#program-line .active-card');
  await page.click('#btn-bug');
  await page.waitForSelector('#btn-frog-edit:enabled');
  await main.last().click();
  assert.equal(await page.locator('#program-line .taken').count(), 1, 'keep pause for future edits');
  await main.first().dragTo(frogLine);
  assert.equal(await page.locator('#program-line .taken').count(), 0, 'rewind edited history');
  assert.equal(await frog.count(), 2);
} finally {
  await browser.close();
}
