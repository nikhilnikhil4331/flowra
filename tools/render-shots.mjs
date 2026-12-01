import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import fs from 'node:fs';

const exe = await chromium.executablePath();
const browser = await puppeteer.launch({
  args: [...chromium.args, '--font-render-hinting=none', '--disable-dev-shm-usage', '--no-sandbox'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2 },
  executablePath: exe,
  headless: 'shell'
});
const page = await browser.newPage();
await page.goto('http://127.0.0.1:5173/index.html', { waitUntil: 'networkidle0', timeout: 25000 });
console.log('title:', await page.title());
await page.screenshot({ path: '/tmp/shot.png' });
console.log('saved /tmp/shot.png');
await browser.close();
