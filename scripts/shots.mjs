/**
 * @brief 版式截图（仅用于核对版式，结论不依赖截图）：详情抽屉 / 1024 宽度 / 1440 亮色列表。
 * 产物统一落 scripts/.cache/screenshots/（不入库）；需要留档时人工拷到 docs/assets/。
 */

import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';

const requireRea = createRequire('E:/code/rea/package.json');
const { chromium } = requireRea('playwright-core');

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].find((p) => existsSync(p));

const BASE = process.env.SMOKE_BASE ?? 'http://localhost:5177/';
const OUT = 'scripts/.cache/screenshots';

if (!CHROME) {
  console.error('找不到系统 Chrome，放弃截图');
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });

// 1) 1440 亮色列表
const p1 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await p1.goto(`${BASE}?t=${Date.now()}`, { waitUntil: 'domcontentloaded' });
await p1.waitForSelector('article');
await p1.waitForTimeout(600);
await p1.screenshot({ path: `${OUT}/list-light-1440.png` });

// 2) 详情抽屉
await p1.locator('article button[aria-label^="查看"]').nth(2).click();
await p1.getByRole('dialog').waitFor();
await p1.waitForTimeout(400);
await p1.screenshot({ path: `${OUT}/detail-drawer.png` });

// 3) 1024 宽度
const p2 = await browser.newPage({ viewport: { width: 1024, height: 768 } });
await p2.goto(`${BASE}?t=${Date.now()}`, { waitUntil: 'domcontentloaded' });
await p2.waitForSelector('article');
await p2.waitForTimeout(500);
await p2.screenshot({ path: `${OUT}/list-1024.png` });

await browser.close();
console.log(`截图完成 → ${OUT}`);
