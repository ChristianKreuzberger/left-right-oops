// Headless smoke: new features — flower compass, difficulty toggle, voices, coder mode.
// Run: node test/browser-smoke-features.mjs  (dev server must run on :5173)
import { chromium } from 'playwright-core';

const exe = process.env.CHROMIUM_PATH ||
  `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell`;

const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

// settings row: 2 difficulty buttons + 5 voice buttons
const segBtns = await page.locator('.seg-btn').count();
const voiceBtns = await page.locator('.voice-btn').count();
console.log('difficulty buttons:', segBtns, '| voice buttons:', voiceBtns);

// pick a voice (puppy) — icon should be previewed & persisted
await page.locator('.voice-btn').nth(2).click();
await page.waitForTimeout(200);

// switch to Coder difficulty
await page.locator('.seg-btn').nth(1).click();
await page.waitForTimeout(200);
await page.screenshot({ path: '/tmp/rt-select2.png' });

// play level 1 in coder mode: lay 9 cards (F×4, R, F×4) — turtle must NOT move yet
await page.click('.level-btn');
await page.waitForTimeout(800);
const runVisible = await page.isVisible('#btn-run');
console.log('run button visible (coder mode):', runVisible);

const fwd = '.card-btn.card-forward';
const right = '.card-btn.card-right';
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(120); }
await page.click(right); await page.waitForTimeout(120);
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(120); }
const chips = await page.locator('#program-line .chip').count();
await page.screenshot({ path: '/tmp/rt-coder-pre.png' });
console.log('chips before run:', chips);

// run the program — turtle should now execute all cards, then win
await page.click('#btn-run');
await page.waitForTimeout(500);
// interrupt test would go here; let it complete instead
await page.waitForTimeout(8000);
const winVisible = await page.isVisible('#screen-win');
console.log('win screen after coder run:', winVisible);
await page.screenshot({ path: '/tmp/rt-coder-win.png' });

console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
