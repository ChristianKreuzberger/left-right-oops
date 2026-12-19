// Frog level smoke: teach frog [F,R,F,L], main = 4×frog, run → win at (4,4).
import { chromium } from 'playwright-core';

const exe = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell`;
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
await page.addInitScript(() => localStorage.setItem('leftRightOops.unlocked', '7'));
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

await page.locator('.level-btn').nth(7).click(); // level 7 frog
await page.waitForTimeout(600);
console.log('frog line visible:', await page.isVisible('#frog-line-wrap'));

// teach the frog: edit mode → F R F L
await page.click('#btn-frog-edit');
await page.click('.card-btn.card-forward');
await page.click('.card-btn.card-right');
await page.click('.card-btn.card-forward');
await page.click('.card-btn.card-left');
console.log('frog def chips:', await page.locator('#frog-line .chip').count(), '(expect 4)');
await page.click('#btn-frog-edit'); // back to main

// main program: frog ×4
await page.click('.card-btn.card-frog');
await page.click('.card-btn.card-frog');
await page.click('.card-btn.card-frog');
await page.click('.card-btn.card-frog');
console.log('main chips:', await page.locator('#program-line .chip').count(), '(expect 4)');
await page.screenshot({ path: '/tmp/rt-l7-program.png' });

await page.click('#btn-run');
await page.waitForSelector('#screen-win:not(.hidden)', { timeout: 25000 });
console.log('L7 win: true');
await page.screenshot({ path: '/tmp/rt-l7-win.png' });
console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
