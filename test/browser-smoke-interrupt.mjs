// Headless smoke: Bug interrupt — turtle stops in place, taken chips marked.
// Run: node test/browser-smoke-interrupt.mjs  (dev server must run on :5173)
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

await page.goto('http://localhost:5173/?unlockAll=1', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

await page.locator('.level-btn').nth(5).click();
await page.click('#coder-intro button');
await page.waitForTimeout(800);

// lay a 9-card program
const fwd = '.card-btn.card-forward';
const right = '.card-btn.card-right';
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(100); }
await page.click(right); await page.waitForTimeout(100);
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(100); }

// run, then interrupt with 🐞 after ~2 cards have executed (slower anim now)
await page.click('#btn-run');
await page.waitForTimeout(1400);
await page.click('#btn-bug');
await page.waitForTimeout(1200);
await capture(page, 'rt-interrupt');

const taken = await page.locator('#program-line .chip.taken').count();
const total = await page.locator('#program-line .chip').count();
console.log('taken chips after interrupt:', taken, '/', total);

// resume: press ▶️ again — remaining chips run, turtle continues & wins
await page.click('#btn-run');
await page.waitForSelector('#screen-win');
const winVisible = await page.isVisible('#screen-win');
console.log('win after resume:', winVisible);
await capture(page, 'rt-resume-win');

console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length || !taken || taken >= total ? 1 : 0);
