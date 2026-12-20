// Frog level smoke: teach frog [F,R,F,L], main = 7×frog, run → win at (7,7).
import assert from 'node:assert/strict';
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
await page.addInitScript(() => localStorage.setItem('leftRightOops.unlocked', '7'));
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.click('#character-options [value=bunny]');
await page.waitForTimeout(800);

await page.click('#btn-home');
await page.locator('.level-btn').nth(7).click(); // level 7 frog
await page.click('#coder-intro button');
await page.waitForTimeout(600);
console.log('frog line visible:', await page.isVisible('#frog-line-wrap'));

await page.selectOption('#play-mode', 'easy');
await page.click('#btn-frog-edit');
await page.click('.card-btn.card-forward');
assert.equal(await page.locator('#frog-line .chip').count(), 1);
assert.equal(await page.locator('#program-line .chip').count(), 0);
await page.click('#btn-reset');
await page.selectOption('#play-mode', 'coder');

// teach the frog: edit mode → F R F L
await page.click('#btn-frog-edit');
await page.click('.card-btn.card-forward');
await page.click('.card-btn.card-right');
await page.click('.card-btn.card-forward');
await page.click('.card-btn.card-left');
console.log('frog def chips:', await page.locator('#frog-line .chip').count(), '(expect 4)');
await page.click('#btn-frog-edit');
assert.equal(await page.locator('#program-line .card-frog').count(), 1);

for (let i = 1; i < 7; i++) await page.click('.card-btn.card-frog');
console.log('main chips:', await page.locator('#program-line .chip').count(), '(expect 7)');
await capture(page, 'rt-l7-program');

await page.click('#btn-run');
await page.waitForSelector('#screen-win:not(.hidden)', { timeout: 45000 });
console.log('L7 win: true');
assert.match(await page.innerText('#win-stats'), /11.*🐸.*-1.*S/s);
const stats = page.locator('#win-stats');
assert.match(await stats.innerText(), /👣\s*7.*11.*🐸 ✅.*-1.*⭐ \+10.*⭐\s*110.*S/s);
assert.doesNotMatch(await stats.innerText(), /Turns|Cards|Frog/);
assert.ok(await stats.getByRole('img', { name: /Frog used: Yes/ }).isVisible());
await capture(page, 'rt-l7-win');
await page.setViewportSize({ width: 320, height: 568 });
assert.ok(await stats.evaluate(el => el.scrollWidth <= el.clientWidth));
assert.ok(await page.locator('#btn-win-home').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
await capture(page, 'rt-l7-win-mobile');
console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
