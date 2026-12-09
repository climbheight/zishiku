// 前端交互冒烟测试：断言 DOM / 状态，而非仅截图
// 依赖 playwright-core（复用 E:\code\rea 已装的那份），浏览器用系统 Chrome headless
import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';

const requireRea = createRequire('E:/code/rea/package.json');
const { chromium } = requireRea('playwright-core');

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].find((p) => existsSync(p));

const BASE = process.env.SMOKE_BASE ?? 'http://localhost:5177/';
// source=dev 直接读 assets/source；built=preview/dist 读 public/img 构建产物
const IMG_MODE = process.env.SMOKE_IMG_MODE ?? 'source';
// built 模式没有类别子目录：/img/<id>_<angle>.webp
const cardImgPath = (kind) => (IMG_MODE === 'built' ? '/img/' : `/assets/source/thumbs/${kind}/`);
const detailImgPath = (kind) => (IMG_MODE === 'built' ? '/img/' : `/assets/source/raw/${kind}/`);
const SHOT_DIR = 'scripts/.cache/screenshots';
mkdirSync(SHOT_DIR, { recursive: true });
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
  check('姿势总数=288 张（一行一卡）', c0.total === 288, JSON.stringify(c0));
  check('不再做内容分级：全部可见', c0.shown === c0.total, JSON.stringify(c0));

  const cards = page.locator('article');
  check('首屏渲染出卡片', (await cards.count()) >= 8, `cards=${await cards.count()}`);

  // 缩略图：读本地 assets/source/thumbs 的 webp，且真的解码成功（naturalWidth > 0）
  try {
    await page.waitForFunction(
      () => {
        const img = document.querySelector('article img');
        return img instanceof HTMLImageElement && img.naturalWidth > 0;
      },
      { timeout: 5000 },
    );
  } catch {
    /* 落到断言里报错 */
  }
  const cardImg = await cards.first().locator('img').first().evaluate((el) => ({ src: el.currentSrc, w: el.naturalWidth }));
  check(
    '首卡缩略图加载成功',
    cardImg.w > 0 && cardImg.src.includes(cardImgPath('poses')),
    `${cardImg.src} w=${cardImg.w}`,
  );

  // 详情抽屉
  const firstCard = cards.first();
  const firstLabel = (await firstCard.locator('button[aria-label^="查看"]').getAttribute('aria-label')) ?? '';
  await firstCard.locator('button[aria-label^="查看"]').click();
  await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
  const dlg = page.getByRole('dialog');
  check('抽屉打开', await dlg.isVisible());
  check('抽屉含中文提示词区', await dlg.locator('h3:has-text("中文提示词")').count() > 0);
  check('抽屉标题含条目编号', (await dlg.innerText()).includes(firstLabel.replace(/^查看\s*|\s*详情$/g, '').slice(0, 2)));

  // 详情原图：读 assets/source/raw 的 PNG，切换角度后 src 跟着换且仍能解码
  const detailImgStat = () =>
    dlg.locator('img').first().evaluate((el) => ({ src: el.currentSrc, w: el.naturalWidth }));
  try {
    await page.waitForFunction(
      () => {
        const img = document.querySelector('[role="dialog"] img');
        return img instanceof HTMLImageElement && img.naturalWidth > 0;
      },
      { timeout: 5000 },
    );
  } catch {
    /* 落到下面的断言里报错 */
  }
  const d0 = await detailImgStat();
  check('抽屉原图加载成功', d0.w > 0 && d0.src.includes(detailImgPath('poses')), `${d0.src} w=${d0.w}`);

  // 角度切换：一张卡固定 5 个角度 chip
  const stack = dlg.locator('button[aria-pressed]');
  check('可切换按钮 >= 5（角度 chips）', (await stack.count()) >= 5, `pressed-buttons=${await stack.count()}`);
  const angleChips = dlg.locator('button').filter({ hasText: /^(正面|俯拍|仰拍|侧面|斜侧)$/ });
  const angleCount = await angleChips.count();
  check('角度 chips = 5', angleCount === 5, `angles=${angleCount}`);
  if (angleCount === 5) {
    await angleChips.nth(1).click();
    check('切到第 2 个角度后选中', (await angleChips.nth(1).getAttribute('aria-pressed')) === 'true');
    check('第 1 个角度取消选中', (await angleChips.nth(0).getAttribute('aria-pressed')) === 'false');
    try {
      await page.waitForFunction(
        (prev) => {
          const img = document.querySelector('[role="dialog"] img');
          return img instanceof HTMLImageElement && img.naturalWidth > 0 && img.currentSrc !== prev;
        },
        d0.src,
        { timeout: 5000 },
      );
    } catch {
      /* 落到断言 */
    }
    const d1 = await detailImgStat();
    check('切角度后原图换图并加载', d1.w > 0 && d1.src !== d0.src && d1.src.includes(detailImgPath('poses')), `${d1.src} w=${d1.w}`);
  }

  // 复制按钮存在（不真正断言剪贴板内容，headless 权限不稳定）
  check('复制按钮存在', await dlg.locator('button:has-text("复制")').count() >= 2);

  // 收藏
  await dlg.getByRole('button', { name: '收藏', exact: true }).click();
  const favStore = await page.evaluate(() => localStorage.getItem('zsk.ui'));
  const favState = favStore ? JSON.parse(favStore).state : null;
  check('收藏写入 zsk.ui', Boolean(favState && favState.favorites.length === 1), (favStore ?? '').slice(0, 80));
  check('收藏不会误写托盘', Boolean(favState && favState.tray.length === 0), JSON.stringify(favState?.tray));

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
  await page.locator('button[aria-label^="切换到"]').first().click();
  await page.waitForTimeout(200);
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check('主题切到 dark', theme === 'dark', String(theme));

  // 顶栏不再有内容分级开关
  check('无内容分级按钮', (await page.getByRole('button', { name: '内容分级' }).count()) === 0);

  // 切换服装栏目
  await page.locator('button:has-text("服装")').first().click();
  await page.waitForTimeout(600);
  const c6 = await parseCount();
  check('服装栏目 1407 项', c6.total === 1407, JSON.stringify(c6));
  const costumeLabel = await cards.first().innerText();
  check('服装卡片有内容', costumeLabel.length > 0, costumeLabel.slice(0, 30));
  const costumeImg = await cards.first().locator('img').first().evaluate((el) => ({ src: el.currentSrc, w: el.naturalWidth }));
  check('服装首卡缩略图加载成功', costumeImg.w > 0 && costumeImg.src.includes(cardImgPath('costumes')), `${costumeImg.src} w=${costumeImg.w}`);

  // 严格模式下的虚拟列表：滚动到底不报错
  await page.locator('div.overflow-y-auto').first().evaluate((el) => { el.scrollTop = el.scrollHeight * 0.5; });
  await page.waitForTimeout(500);
  check('滚动中段仍有卡片渲染', (await cards.count()) > 0, `cards=${await cards.count()}`);

  check('无运行时报错', errors.length === 0, errors.slice(0, 3).join(' | '));

  await page.screenshot({ path: `${SHOT_DIR}/smoke-list.png` });
} catch (e) {
  check('异常中断', false, String(e).slice(0, 300));
  await page.screenshot({ path: `${SHOT_DIR}/smoke-fail.png` }).catch(() => {});
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
