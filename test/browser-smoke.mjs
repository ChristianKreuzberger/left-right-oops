// Headless smoke test: load the game, click through level 1, watch console errors.
// Run: node test/browser-smoke.mjs  (dev server must be running on :5173)
import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
// Isolate the intentional network error from the normal launch's console checks.
const retry = await browser.newPage({ viewport: { width: 360, height: 640 } });
await retry.route('**/maps/level-1-open.json', route => route.abort(), { times: 1 });
await retry.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
await retry.waitForSelector('#btn-retry', { timeout: 5000 });
assert.equal(await retry.isVisible('#screen-levelselect'), false);
await retry.click('#btn-retry');
await retry.waitForSelector('#hud');
assert.match(await retry.textContent('#level-title'), /First Steps/);
assert.equal(await retry.isVisible('#btn-home'), false);
await retry.close();

const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForSelector('#hud');
assert.match(await page.textContent('#level-title'), /First Steps/);
assert.equal(await page.locator('#screen-levelselect:visible, #btn-home:visible, #btn-run:visible, #btn-help:visible').count(), 0);
await page.click('#character-options [value=turtle]');
await page.waitForSelector('#moves-intro button:focus');
await capture(page, 'first-moves');
await page.click('#moves-intro button');
await page.waitForSelector('.card-forward:focus');
await page.reload();
await page.click('#character-options [value=turtle]');
await page.waitForSelector('#hud');
assert.equal(await page.isVisible('#moves-intro'), false);
assert.equal(await page.isVisible('#btn-home'), false);
await capture(page, 'rt-level1');

// Level 1 jewel at (4,4): F×4 then R then F×4
const fwd = '.card-btn.card-forward';
const right = '.card-btn.card-right';
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(450); }
await page.click(right); await page.waitForTimeout(450);
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(450); }
await page.waitForSelector('#screen-win');
const stats = page.locator('#win-stats');
assert.match(await stats.innerText(), /👣\s*9.*9.*🎯\s*9.*⭐\s*100.*A\+/s);
assert.doesNotMatch(await stats.innerText(), /Turns|Cards|Frog|🐸/);
assert.ok(await stats.getByRole('img', { name: 'Cards written: 9' }).isVisible());
assert.equal(await page.innerText('#screen-win .total-score span'), '100');
await capture(page, 'rt-win');

const winVisible = await page.isVisible('#screen-win');
const chips = await page.locator('#program-line .chip').count();
console.log('chips:', chips, '| win screen:', winVisible);
// A press near the top must still land on Next Level after its press animation.
const next = await page.locator('#btn-next-level').boundingBox();
await page.mouse.move(next.x + next.width / 2, next.y + 3);
await page.mouse.down();
await page.waitForTimeout(400);
await page.mouse.move(next.x + next.width / 2, next.y + 2);
await page.mouse.up();
await page.waitForSelector('#screen-win', { state: 'hidden', timeout: 5000 });
assert.match(await page.textContent('#level-title'), /Balloon/);
await page.click('#btn-home');
assert.equal(await page.locator('.level-btn:not(.locked)').count(), 2);
assert.equal(await page.locator('.seg-btn').count(), 0);
await capture(page, 'rt-levelselect');
await page.goto('http://localhost:5173/?unlockAll=1');
assert.equal(await page.innerText('#screen-levelselect .total-score span'), '100');
assert.equal(await page.innerText('.lvl-score'), '100 pts');
await page.locator('.level-btn').nth(5).click();
await page.click('#coder-intro button');
await page.click('#btn-home');
assert.equal(await page.locator('.seg-btn').count(), 2);
await page.goto('http://localhost:5173/');
await page.click('#character-options [value=turtle]');
await page.click('#btn-home');
assert.equal(await page.locator('.seg-btn').count(), 0, 'Playtesting must not unlock mode settings');
await page.reload();
await page.waitForSelector('#btn-home');
assert.match(await page.textContent('#level-title'), /First Steps/);
console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
