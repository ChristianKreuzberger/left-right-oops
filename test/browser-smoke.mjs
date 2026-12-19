// Headless smoke test: load the game, click through level 1, watch console errors.
// Run: node test/browser-smoke.mjs  (dev server must be running on :5173)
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
await page.screenshot({ path: '/tmp/rt-levelselect.png' });

// pick level 1
await page.click('.level-btn');
await page.waitForTimeout(1000);
await page.screenshot({ path: '/tmp/rt-level1.png' });

// play: F F R F F → should hit jewel? level1 jewel at (4,4): F×4 then R then F×4
const fwd = '.card-btn.card-forward';
const right = '.card-btn.card-right';
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(450); }
await page.click(right); await page.waitForTimeout(450);
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(450); }
await page.waitForTimeout(2200);
await page.screenshot({ path: '/tmp/rt-win.png' });

const winVisible = await page.isVisible('#screen-win');
const chips = await page.locator('#program-line .chip').count();
console.log('chips:', chips, '| win screen:', winVisible);
console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
