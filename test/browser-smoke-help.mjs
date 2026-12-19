// Headless smoke: 💡 help toggle — coder-mode path preview on the board.
// Run: node test/browser-smoke-help.mjs  (dev server must run on :5173)
import { capture, launchBrowser } from './smoke-utils.mjs';

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

const failures = [];
const check = (label, ok) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
  if (!ok) failures.push(label);
};
const pressed = () => page.getAttribute('#btn-help', 'aria-pressed');

await page.goto('http://localhost:5173/?unlockAll=1', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

// Easy mode (default): no help button
await page.click('.level-btn');
await page.waitForTimeout(800);
check('help button hidden in easy mode', !(await page.isVisible('#btn-help')));
await page.click('#btn-home');

// Coder mode: help button shows up, off by default
await page.locator('.level-btn').nth(5).click();
await page.click('#coder-intro button');
await page.waitForTimeout(800);
check('help button visible in coder mode', await page.isVisible('#btn-help'));
check('help is off by default', (await pressed()) === 'false');

// lay part of the winning route (F×4, R, F×2) — the turtle must not move
const fwd = '.card-btn.card-forward';
const right = '.card-btn.card-right';
for (let i = 0; i < 4; i++) { await page.click(fwd); await page.waitForTimeout(100); }
await page.click(right); await page.waitForTimeout(100);
for (let i = 0; i < 2; i++) { await page.click(fwd); await page.waitForTimeout(100); }
await capture(page, 'rt-help-off');

await page.click('#btn-help');
await page.waitForTimeout(1800); // let the toast go away
check('help toggles on', (await pressed()) === 'true');
await capture(page, 'rt-help-on');

await page.click('#btn-help');
await page.waitForTimeout(300);
check('help toggles off again', (await pressed()) === 'false');

// with help on: finish the route, run it, and still win
await page.click('#btn-help');
for (let i = 0; i < 2; i++) { await page.click(fwd); await page.waitForTimeout(100); }
await page.click('#btn-run');
check('home disabled during run', await page.isDisabled('#btn-home'));
await page.waitForTimeout(1500);
await capture(page, 'rt-help-running');
await page.waitForSelector('#screen-win');
check('program still wins with help on', await page.isVisible('#screen-win'));

// help stays on for the next attempt
await page.click('#btn-play-again');
check('home enabled after run', await page.isEnabled('#btn-home'));
await page.waitForTimeout(500);
check('help stays on after restart', (await pressed()) === 'true');

console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length || failures.length ? 1 : 0);
