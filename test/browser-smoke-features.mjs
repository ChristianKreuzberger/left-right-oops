// Headless smoke: character selection, difficulty toggle and coder mode.
// Run: node test/browser-smoke-features.mjs  (dev server must run on :5173)
import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

await page.addInitScript(() => {
  localStorage.setItem('leftRightOops.difficulty', 'easy');
  localStorage.setItem('leftRightOops.unlocked', '9');
});
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.click('#character-options [value=duck]');
assert.equal(await page.isVisible('#play-mode'), false);
await page.click('#btn-home');
assert.equal(await page.locator('.seg-btn').count(), 0);

assert.equal(await page.locator('.voice-btn, #btn-voice').count(), 0);

// Level 6 defaults to Coder despite the old Easy preference.
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.locator('.level-btn').nth(5).click();
await page.waitForSelector('#coder-intro button:focus');
assert.equal(await page.locator('#coder-intro').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
await page.keyboard.press('Escape');
await page.waitForSelector('#coder-intro', { state: 'hidden' });
await page.waitForSelector('#btn-run');

const fwd = '.card-btn.card-forward';
const right = '.card-btn.card-right';
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(120); }
await page.click(right); await page.waitForTimeout(120);
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(120); }
const chips = await page.locator('#program-line .chip').count();
assert.equal(chips, 9);
await capture(page, 'rt-coder-pre');
console.log('chips before run:', chips);

// run the program — turtle should now execute all cards, then win
await page.click('#btn-run');
await page.waitForSelector('#screen-win');
await capture(page, 'rt-coder-win');
await page.click('#btn-win-home');
assert.match(await page.textContent('.seg-btn.on'), /Coder/);
await capture(page, 'rt-select2');

// Even maps authored as basic use Coder after the first five levels.
for (const idx of [8, 9]) {
  await page.locator('.level-btn').nth(idx).click();
  await page.waitForSelector('#btn-run');
  assert.equal(await page.isVisible('#coder-intro'), false);
  await page.click('#btn-home');
}
await page.locator('.seg-btn').first().click();
await page.reload();
await page.click('#character-options [value=duck][aria-pressed=true]');
await page.click('#btn-home');
assert.match(await page.textContent('.seg-btn.on'), /Easy/);
await page.locator('.level-btn').nth(5).click();
await page.waitForSelector('#hud');
assert.equal(await page.isVisible('#btn-run'), false);

const mode = page.locator('#play-mode');
assert.equal(await mode.inputValue(), 'easy');
await mode.selectOption('coder');
await page.waitForSelector('#btn-run');
await page.click(fwd);
const question = page.getByRole('dialog', { name: /Switch modes/ });
for (const cancel of ['No', 'Escape']) {
  await mode.selectOption('easy');
  assert.equal(await question.isVisible(), true);
  if (cancel === 'Escape') await page.keyboard.press('Escape');
  else await question.getByRole('button', { name: 'No' }).click();
  await question.waitFor({ state: 'hidden' });
  assert.equal(await mode.inputValue(), 'coder');
  assert.equal(await page.locator('#program-line .chip').count(), 1);
}
await mode.selectOption('easy');
await question.getByRole('button', { name: 'Yes' }).click();
await page.waitForSelector('#btn-run', { state: 'hidden' });
assert.equal(await mode.inputValue(), 'easy');
assert.equal(await page.isVisible('#btn-run'), false);
assert.equal(await page.locator('#program-line .chip').count(), 0);
await capture(page, 'desktop-easy');
await page.click('#btn-home');
assert.match(await page.textContent('.seg-btn.on'), /Easy/);

console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
