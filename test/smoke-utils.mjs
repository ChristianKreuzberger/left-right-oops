import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

export function launchBrowser() {
  return chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
}

export async function capture(page, name) {
  if (!process.env.SCREENSHOT_DIR) return;
  await page.screenshot({ path: resolve(process.env.SCREENSHOT_DIR, `${name}.png`) });
}
