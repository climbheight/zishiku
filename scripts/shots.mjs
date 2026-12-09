import { createRequire } from 'node:module';
const { chromium } = createRequire('E:/code/rea/package.json')('playwright-core');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });

// 1) 详情抽屉
const p1 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await p1.goto('http://localhost:5177/?t=' + Date.now(), { waitUntil: 'domcontentloaded' });
await p1.waitForSelector('article');
await p1.locator('article button[aria-label^="查看"]').nth(2).click();
await p1.getByRole('dialog').waitFor();
await p1.waitForTimeout(400);
await p1.screenshot({ path: 'E:/code/zishiku/.shot-drawer.png' });

// 2) 1024 宽度
const p2 = await browser.newPage({ viewport: { width: 1024, height: 768 } });
await p2.goto('http://localhost:5177/?t=' + Date.now(), { waitUntil: 'domcontentloaded' });
await p2.waitForSelector('article');
await p2.waitForTimeout(500);
await p2.screenshot({ path: 'E:/code/zishiku/.shot-1024.png' });

await browser.close();
console.log('shots ok');
