// 前端交互冒烟测试：断言 DOM / 状态，而非仅截图
// 依赖 playwright-core（复用 E:\code\rea 已装的那份），浏览器用系统 Chrome headless
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';

const requireRea = createRequire('E:/code/rea/package.json');
const { chromium } = requireRea('playwright-core');

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].find((p) => existsSync(p));

const BASE = process.env.SMOKE_BASE ?? 'http://localhost:5177/';
const results = [];
function check(name, ok, extra = '') {
  results.push({ name, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' :: ' + extra : ''}`);
}

if (!CHROME) {
  console.log('FAIL  找不到系统 Chrome');
  process.exit(1);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

try {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('article', { timeout: 15000 });

  const countText = () => page.locator('span:has-text("共 ")').first().innerText();
  const parseCount = async () => {
    const t = await page.locator('span:has-text("项 · 当前")').first().innerText();
    const m = t.match(/共\s*(\d+)\s*项\s*·\s*当前\s*(\d+)/);
    return { total: Number(m?.[1] ?? -1), shown: Number(m?.[2] ?? -1) };
  };

  const c0 = await parseCount();
  check('姿势总数=80 组', c0.total === 80, JSON.stringify(c0));
  check('默认已隐藏 sensitive（当前数 < 总数）', c0.shown < c0.total, JSON.stringify(c0));

  const cards = page.locator('article');
  check('首屏渲染出卡片', (await cards.count()) >= 8, `cards=${await cards.count()}`);

  // 详情抽屉
  const firstCard = cards.first();
  const firstLabel = (await firstCard.locator('button[aria-label^="查看"]').getAttribute('aria-label')) ?? '';
  await firstCard.locator('button[aria-label^="查看"]').click();
  await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
  const dlg = page.getByRole('dialog');
  check('抽屉打开', await dlg.isVisible());
  check('抽屉含中文提示词区', await dlg.locator('h3:has-text("中文提示词")').count() > 0);
  check('抽屉标题含条目编号', (await dlg.innerText()).includes(firstLabel.replace(/^查看\s*|\s*详情$/g, '').slice(0, 2)));

  // 角度 chips 切换选中态
  const chips = dlg.locator('button[aria-pressed]');
  const chipCount = await chips.count();
  check('角度 chips >= 5', chipCount >= 5, `chips=${chipCount}`);
  await chips.nth(1).click();
  check('点击第 2 个视角后 aria-pressed 切换', (await chips.nth(1).getAttribute('aria-pressed')) === 'true');

  // 复制按钮存在（不真正断言剪贴板内容，headless 权限不稳定）
  check('复制按钮存在', await dlg.locator('button:has-text("复制")').count() >= 2);

  // 收藏
  await dlg.locator('button:has-text("收藏")').first().click();
  const favStore = await page.evaluate(() => localStorage.getItem('zsk.ui'));
  check('收藏写入 zsk.ui', Boolean(favStore && JSON.parse(favStore).state.favorites.length > 0), (favStore ?? '').slice(0, 80));

  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5000 });
  check('ESC 关闭抽屉', true);

  // 搜索（250ms 防抖）
  await page.getByLabel('搜索').fill('坐姿');
  await page.waitForTimeout(600);
  const c1 = await parseCount();
  check('搜索"坐姿"后当前数收窄', c1.shown > 0 && c1.shown < c0.shown, JSON.stringify(c1));
  const firstText = await cards.first().innerText();
  check('搜索结果命中坐姿分类', firstText.includes('坐姿') || firstText.includes('Sitting'), firstText.slice(0, 30));

  await page.getByLabel('清空搜索').click();
  await page.waitForTimeout(400);
  const c2 = await parseCount();
  check('清空搜索恢复', c2.shown === c0.shown, JSON.stringify(c2));

  // 分类 chip 筛选
  const chip = page.locator('button[aria-pressed]').filter({ hasText: '坐姿' }).first();
  await chip.click();
  await page.waitForTimeout(400);
  const c3 = await parseCount();
  check('分类 chip 生效', c3.shown > 0 && c3.shown < c0.shown, JSON.stringify(c3));
  await page.locator('button:has-text("清空筛选")').click().catch(() => {});
  await page.waitForTimeout(400);

  // 只看收藏
  await page.locator('button:has-text("只看收藏")').click();
  await page.waitForTimeout(300);
  const c4 = await parseCount();
  check('只看收藏只显示 1 项', c4.shown === 1, JSON.stringify(c4));
  await page.locator('button:has-text("只看收藏")').click();
  await page.waitForTimeout(300);

  // 主题切换
  await page.locator('button[aria-label*="主题"]').first().click();
  await page.waitForTimeout(200);
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check('主题切到 dark', theme === 'dark', String(theme));

  // 分级开关：解锁后应显示全部
  await page.locator('button[aria-label*="分级"]').first().click();
  await page.waitForTimeout(300);
  const c5 = await parseCount();
  check('解锁分级后显示全部姿势', c5.shown === c5.total, JSON.stringify(c5));

  // 切换服装栏目
  await page.locator('button:has-text("服装")').first().click();
  await page.waitForTimeout(600);
  const c6 = await parseCount();
  check('服装栏目 1407 项', c6.total === 1407, JSON.stringify(c6));
  const costumeLabel = await cards.first().innerText();
  check('服装卡片有内容', costumeLabel.length > 0, costumeLabel.slice(0, 30));

  // 严格模式下的虚拟列表：滚动到底不报错
  await page.locator('div.overflow-y-auto').first().evaluate((el) => { el.scrollTop = el.scrollHeight * 0.5; });
  await page.waitForTimeout(500);
  check('滚动中段仍有卡片渲染', (await cards.count()) > 0, `cards=${await cards.count()}`);

  check('无运行时报错', errors.length === 0, errors.slice(0, 3).join(' | '));

  await page.screenshot({ path: 'E:/code/zishiku/.smoke-list.png' });
} catch (e) {
  check('异常中断', false, String(e).slice(0, 300));
  await page.screenshot({ path: 'E:/code/zishiku/.smoke-fail.png' }).catch(() => {});
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
