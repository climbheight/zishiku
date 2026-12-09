/**
 * @brief 素材构建：按 manifests/assets.json 的硬门槛产出 public/img（webp + 缩略图），缺图按分类色生成占位。
 *
 * 规则来源：docs/architecture/asset-pipeline.md（不得放宽）
 *  - 每条 asset 必须有 license，取值仅 self / licensed / cc0 / cc-by / owner
 *    · licensed 需 licenseRef
 *    · cc0 / cc-by 需 sourceUrl + author
 *    · owner（老板自有授权）需 ownerRef（凭证编号/文件名）
 *  - 缺 license 或字段不全 → 构建失败，逐个列出条目（退出码 1）
 *  - assets/source 找不到源图 → 按分类色生成占位（渐变底 + 编号 + 角度角标，4:5 裁切），不阻断
 *  - 数据里没有 manifest 条目的卡（姿势取首角度、服装取单图）也生成占位，保证页面无破图
 *
 * 用法：npm run assets:build [-- --strict]（--strict 时缺源图也判失败，供真实交付前卡口）
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = process.cwd();
const MANIFEST_PATH = join(ROOT, 'manifests', 'assets.json');
const SOURCE_DIR = join(ROOT, 'assets', 'source');
const OUT_DIR = join(ROOT, 'public', 'img');
const CACHE_PATH = join(ROOT, 'scripts', '.cache', 'assets-build.json');
const POSES = join(ROOT, 'public', 'data', 'poses.json');
const COSTUMES = join(ROOT, 'public', 'data', 'costumes.json');

const LICENSES = new Set(['self', 'licensed', 'cc0', 'cc-by', 'owner']);
const STRICT = process.argv.includes('--strict');

/** 角度中文 → 文件名 token（与 asset-pipeline.md §5 的 front/high/low/side/tq 对齐） */
const ANGLE_TOKENS = {
  正面: 'front',
  俯拍: 'high',
  仰拍: 'low',
  侧面: 'side',
  斜侧: 'tq',
};

/** 与 src/lib/utils.ts 的 CAT_COLORS 保持同一套色值（分类色占位用） */
const CAT_COLORS = [
  '#ff2442', '#ff7a45', '#ffb020', '#8fce00', '#2bb673', '#14b8a6', '#22a6b3',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
];

const errors = [];
const warnings = [];
const produced = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

/** 稳定散列取分类色，保证同一分类每次构建颜色一致 */
function catColor(cat) {
  let h = 0;
  for (const ch of String(cat)) h = (h * 31 + ch.codePointAt(0)) % 100000;
  return CAT_COLORS[h % CAT_COLORS.length];
}

function hashOf(parts) {
  return createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 12);
}

function loadJson(path, label) {
  if (!existsSync(path)) fail(`${label} 不存在：${path}`);
  if (!existsSync(path)) return null;
  try {
    // Windows 工具常写 UTF-8 BOM，解析前先剥掉
    return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    fail(`${label} 不是合法 JSON：${e.message}`);
    return null;
  }
}

/** @brief 读取并校验 manifest，返回合法条目 */
function readManifest() {
  const raw = loadJson(MANIFEST_PATH, 'manifests/assets.json');
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : raw.items;
  if (!Array.isArray(items)) {
    fail('manifests/assets.json 结构错误：应为数组或 { items: [] }');
    return [];
  }
  const valid = [];
  items.forEach((item, i) => {
    const tag = `manifests/assets.json[${i}]${item?.id ? ` (${item.id})` : ''}`;
    if (!item || typeof item !== 'object') return fail(`${tag} 不是对象`);
    if (!item.id) return fail(`${tag} 缺 id`);
    if (!item.license) return fail(`${tag} 缺 license（拒绝"先放进去再说"）`);
    if (!LICENSES.has(item.license)) return fail(`${tag} license=${item.license} 不在允许集合 self/licensed/cc0/cc-by/owner`);
    if (item.license === 'licensed' && !item.licenseRef) fail(`${tag} licensed 缺 licenseRef`);
    // owner = 老板自有授权（DECISION-2026-12-09-02）：必须留凭证引用，禁止空口自称自有
    if (item.license === 'owner' && !item.ownerRef) fail(`${tag} owner 缺 ownerRef（授权凭证编号/文件名）`);
    if ((item.license === 'cc0' || item.license === 'cc-by') && (!item.sourceUrl || !item.author)) {
      fail(`${tag} ${item.license} 缺 sourceUrl 或 author`);
    }
    if (item.file && !existsSync(join(SOURCE_DIR, item.file))) {
      if (STRICT) fail(`${tag} 声明了源文件 ${item.file}，但 assets/source 下不存在`);
      else warn(`${tag} 源文件 ${item.file} 不存在，回落占位`);
    }
    valid.push({
      id: String(item.id),
      angle: String(item.angle ?? 'cover'),
      file: item.file ?? null,
      license: item.license,
      ratio: item.ratio ?? '4:5',
    });
  });
  return valid;
}

/** @brief 生成占位图 SVG：分类色渐变 + 编号 + 角度角标（4:5） */
function placeholderSvg({ id, angleLabel, color }) {
  const text = escapeXml(id);
  const badge = escapeXml(angleLabel);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="640">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${color}"/>
      <stop offset="62%" stop-color="${color}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="512" height="640" fill="url(#g)"/>
  <rect x="24" y="24" width="${Math.min(200, 34 + badge.length * 26)}" height="44" rx="22" fill="#00000040"/>
  <text x="42" y="54" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="22" fill="#ffffff">${badge}</text>
  <text x="32" y="596" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="54" font-weight="700" fill="#ffffffCC">${text}</text>
</svg>`);
}

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** @brief 把 SVG/图片统一转成 512×640 webp + 256×320 缩略图 */
async function writeImage(input, outBase, filter) {
  const main = `${outBase}.webp`;
  const thumb = `${outBase}_thumb.webp`;
  await sharp(input).resize(512, 640, { fit: filter ?? 'cover', position: 'attention' })
    .webp({ quality: 82 }).toFile(main);
  await sharp(main).resize(256, 320, { fit: 'cover' }).webp({ quality: 78 }).toFile(thumb);
  return [main, thumb];
}

/** @brief 从数据里取需要占位的卡：姿势取首角度，服装取单图 */
function collectExpected(poses, costumes) {
  const expected = [];
  for (const row of poses) {
    const a0 = row.angles?.[0];
    if (!a0) continue;
    const token = ANGLE_TOKENS[a0.zh] ?? 'front';
    expected.push({ id: row.id, angle: token, angleLabel: a0.zh ?? '正面', cat: row.cat, kind: 'pose' });
  }
  for (const c of costumes) {
    expected.push({ id: c.id, angle: 'cover', angleLabel: '主图', cat: c.cat, kind: 'costume' });
  }
  return expected;
}

async function run() {
  const poses = loadJson(POSES, 'public/data/poses.json') ?? [];
  const costumes = loadJson(COSTUMES, 'public/data/costumes.json') ?? [];
  const manifest = existsSync(MANIFEST_PATH) ? readManifest() : (fail('manifests/assets.json 不存在'), []);

  if (errors.length) {
    console.error('✗ manifest 校验失败，逐条列出：');
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(dirname(CACHE_PATH), { recursive: true });
  const cache = existsSync(CACHE_PATH) ? JSON.parse(readFileSync(CACHE_PATH, 'utf8')) : {};
  const nextCache = {};
  const tasks = [];

  const manifestKeys = new Map();
  for (const m of manifest) {
    const key = `${m.id}_${m.angle}`;
    manifestKeys.set(key, m);
    const fromSource = m.file ? join(SOURCE_DIR, m.file) : null;
    const stamp = fromSource ? statSync(fromSource).mtimeMs : 0;
    const h = hashOf([m.id, m.angle, fromSource ? hashOf([String(stamp), m.file]) : 'placeholder', m.license]);
    const outBase = join(OUT_DIR, key);
    if (cache[key]?.hash === h && existsSync(`${outBase}.webp`)) {
      nextCache[key] = { hash: h, source: m.file ?? 'placeholder' };
      continue;
    }
    tasks.push(async () => {
      if (fromSource) {
        await writeImage(fromSource, outBase, m.ratio === '3:4' ? 'cover' : 'cover');
        nextCache[key] = { hash: h, source: m.file };
        produced.push({ key, kind: 'source' });
      } else {
        const svg = placeholderSvg({ id: m.id, angleLabel: m.angle, color: catColor(m.id) });
        await writeImage(svg, outBase);
        nextCache[key] = { hash: h, source: 'placeholder' };
        produced.push({ key, kind: 'placeholder' });
      }
    });
  }

  for (const e of collectExpected(poses, costumes)) {
    const key = `${e.id}_${e.angle}`;
    if (manifestKeys.has(key)) continue;
    const h = hashOf([e.id, e.angle, e.angleLabel, e.cat, 'placeholder']);
    const outBase = join(OUT_DIR, key);
    if (cache[key]?.hash === h && existsSync(`${outBase}.webp`)) {
      nextCache[key] = { hash: h, source: 'placeholder' };
      continue;
    }
    tasks.push(async () => {
      const svg = placeholderSvg({ id: e.id, angleLabel: e.angleLabel, color: catColor(e.cat) });
      await writeImage(svg, outBase);
      nextCache[key] = { hash: h, source: 'placeholder' };
      produced.push({ key, kind: e.kind });
    });
  }

  // 简单并发池：8 路，避免 2800+ 张图串行过慢
  const limit = 8;
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (cursor < tasks.length) {
      const i = cursor++;
      try {
        await tasks[i]();
      } catch (e) {
        fail(`生成失败 ${i}: ${e.message}`);
      }
    }
  });
  await Promise.all(workers);

  writeFileSync(CACHE_PATH, JSON.stringify(nextCache, null, 0));

  const stats = {
    manifest: manifest.length,
    expected: collectExpected(poses, costumes).length,
    generated: produced.filter((p) => p.kind === 'source').length,
    placeholders: produced.filter((p) => p.kind !== 'source').length,
    cached: Object.keys(nextCache).length - produced.length,
  };

  if (warnings.length) {
    console.warn('⚠ 提示：');
    for (const w of warnings) console.warn('  - ' + w);
  }
  if (errors.length) {
    console.error('✗ 构建失败：');
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  console.log(
    `✓ assets 构建完成：manifest ${stats.manifest} 条，期望 ${stats.expected} 个卡图，` +
      `本次生成源图 ${stats.generated}、占位 ${stats.placeholders}，命中缓存 ${Math.max(0, stats.cached)}`,
  );
}

run();
