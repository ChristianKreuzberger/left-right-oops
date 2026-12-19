// Deeper smoke: laser melt (L3), Bug undo (L1), write-program run+rewind (L6).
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

const fwd = '.card-btn.card-forward';
const left = '.card-btn.card-left';
const right = '.card-btn.card-right';
const laser = '.card-btn.card-laser';
const bug = '#btn-bug';
const run = '#btn-run';
const click = async (sel, n = 1, gap = 430) => {
  for (let i = 0; i < n; i++) { await page.click(sel); await page.waitForTimeout(gap); }
};

// ---------- Level 1: Bug undo ----------
await page.click('.level-btn'); // level 1
await page.waitForTimeout(600);
await click(fwd, 2);
await page.click(bug); // undo last forward
await page.waitForTimeout(700);
let chips = await page.locator('#program-line .chip').count();
console.log('L1 after bug: chips =', chips, '(expect 1)');
await page.screenshot({ path: '/tmp/rt-l1-bug.png' });

// ---------- Level 3: laser melts ice ----------
await page.click('#btn-home');
await page.waitForTimeout(400);
await page.locator('.level-btn').nth(2).click(); // level 3
await page.waitForTimeout(600);
await click(fwd, 3);           // to (0,3); ice at (0,4)
await page.click(laser);       // melt (0,4)
await page.waitForTimeout(1200);
await page.screenshot({ path: '/tmp/rt-l3-melt.png' });
await click(fwd);              // walk onto puddle
await click(right);            // face S
await click(fwd, 4);           // to jewel (4,4)
await page.waitForSelector('#screen-win:not(.hidden)', { timeout: 10000 });
console.log('L3 win:', true);
await page.screenshot({ path: '/tmp/rt-l3-win.png' });

// ---------- Level 6: write-program, failed run + rewind, then win ----------
await page.click('#btn-win-home');
await page.waitForTimeout(400);
await page.locator('.level-btn').nth(5).click(); // level-6-write-open
await page.waitForTimeout(600);
// deliberate wrong program: F F (not enough), run → fail → bug rewind
await click(fwd, 2, 120);
await page.click(run);
await page.waitForTimeout(1600);
console.log('L6 failed run, bug attention:', await page.locator('#btn-bug.attention').count());
await page.click(bug); // rewind
await page.waitForTimeout(800);
await page.screenshot({ path: '/tmp/rt-l6-rewind.png' });
// fix program: add F F R F F F F (total FFFF R FFFF)
await click(fwd, 2, 120);
await click(right, 1, 120);
await click(fwd, 4, 120);
await page.click(run);
await page.waitForSelector('#screen-win:not(.hidden)', { timeout: 12000 });
console.log('L6 win:', true);
await page.screenshot({ path: '/tmp/rt-l6-win.png' });

// ---------- Level 5: crate push ----------
await page.click('#btn-win-home');
await page.waitForTimeout(400);
await page.locator('.level-btn').nth(4).click(); // level 5
await page.waitForTimeout(600);
await click(fwd, 3);           // → (0,3), face S next
await click(right);
await click(fwd);              // → (1,3)
await click(fwd);              // push crate (2,3)→(3,3)
await page.waitForTimeout(600);
await page.screenshot({ path: '/tmp/rt-l5-push.png' });
await click(left);             // E
await click(fwd);              // (2,4)
await click(right);            // S
await click(fwd);              // (3,4) J
await page.waitForSelector('#screen-win:not(.hidden)', { timeout: 10000 });
console.log('L5 win:', true);

console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
