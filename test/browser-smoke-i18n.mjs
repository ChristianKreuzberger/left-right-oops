import assert from 'node:assert/strict';
import { launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ locale: 'de-AT', viewport: { width: 320, height: 568 } });
  await page.goto('http://localhost:5173/');
  await page.getByRole('button', { name: 'Ente', exact: true }).click();
  await page.waitForSelector('#moves-intro');
  assert.equal(await page.textContent('#moves-title'), 'Deine ersten Züge');
  assert.equal(await page.inputValue('#intro-language'), 'de');
  await page.selectOption('#intro-language', 'it');
  assert.equal(await page.textContent('#moves-title'), 'Le tue prime mosse');
  await page.click('#moves-intro button');
  await page.waitForSelector('#toast');
  assert.match(await page.textContent('#toast'), /pentola d’oro/);
  await page.click('#palette .card-forward');
  await page.selectOption('#hud-language', 'de');
  assert.equal(await page.locator('#program-line .chip').count(), 1);
  assert.equal(await page.textContent('#palette .card-forward .card-name'), 'Vorwärts');
  await page.selectOption('#hud-language', 'it');
  await page.reload();
  await page.getByRole('button', { name: 'Ripristina le carte' }).click();
  await page.waitForSelector('#program-line .card-forward');
  await page.click('#btn-character');
  await page.getByRole('button', { name: 'Anatra', exact: true }).click();
  await page.waitForSelector('#hud');
  assert.match(await page.textContent('#level-title'), /Primi passi/);
  assert.equal(await page.getAttribute('html', 'lang'), 'it');

  await page.goto('http://localhost:5173/?unlockAll=1');
  const balloon = page.locator('.level-btn').nth(1);
  assert.match(await balloon.textContent(), /Palloncini/);
  await page.selectOption('#menu-language', 'de');
  assert.match(await balloon.textContent(), /Ballons/);
  await page.locator('.level-btn', { hasText: 'Doppelschloss' }).click();
  await page.click('#coder-intro button');
  assert.match(await page.getAttribute('#palette .card-pull', 'title'), /Ziehen/);
  await page.waitForSelector('#toast');
  assert.match(await page.textContent('#toast'), /Kiste/);
  await page.click('#btn-home');
  await page.selectOption('#menu-language', 'en');
  assert.match(await balloon.textContent(), /Balloons/);
  assert.equal(await page.locator('[data-text]:empty, [data-title]:not([title])').count(), 0);
} finally {
  await browser.close();
}
