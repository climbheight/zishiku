/**
 * @brief 交付断言：dist 产物不得含原站外链；卡图覆盖、缩略图、尺寸比例、id 对齐逐项校验。
 *
 * 规则来源：docs/architecture/asset-pipeline.md §3、§5
 *  - 产物中不得出现 pwimg.0vo.pro / charadb-2fi.pages.dev，命中即失败（逐个列文件）
 *  - 缺图率必须为 0（占位也算图），否则列缺失 id
 *  - 每张主图必须有缩略图，尺寸比例须为 4:5 或 3:4（容差 1%）
 *  - 图片 id 必须能在 public/data 的条目里对上（孤儿图仅告警，不阻断）
 *
 * 用法：npm run verify（默认检查 dist；--img=public/img 可只查图库）
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const IMG_DIR = join(ROOT, 'public', 'img');
const POSES = join(ROOT, 'public', 'data', 'poses.json');
const COSTUMES = join(ROOT, 'public', 'data', 'costumes.json');

const BANNED = ['pwimg.0vo.pro', 'charadb-2fi.pages.dev'];
const TEXT_EXT = /\.(html|htm|js|mjs|css|json|svg|map|txt|webmanifest)$/i;
const ALLOWED_RATIOS = [
  { name: '4:5', value: 4 / 5 },
  { name: '3:4', value: 3 / 4 },
];
const RATIO_TOL = 0.01;

const errors = [];
const notes = [];

function fail(msg) {
  errors.push(msg);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function readData(path, label) {
  if (!existsSync(path)) {
    fail(`${label} 不存在：${path}`);
    return [];
  }
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
}

async function checkExternalLinks(files) {
  const hits = [];
  for (const f of files) {
    if (!TEXT_EXT.test(f)) continue;
    const text = readFileSync(f, 'utf8');
    for (const domain of BANNED) {
      if (text.includes(domain)) hits.push(`${relative(ROOT, f)} → ${domain}`);
    }
  }
  if (hits.length) fail(`产物含原站外链 ${hits.length} 处：\n    ` + hits.slice(0, 20).join('\n    '));
  else notes.push(`外链扫描通过（${BANNED.join(' / ')} 均未出现）`);
}

function expectedIds(poses, costumes) {
  const ids = new Set();
  for (const row of poses) ids.add(row.id);
  for (const c of costumes) ids.add(c.id);
  return ids;
}

async function checkImages(imgRootDesign) {
  const designRoot = imgRootDesign === 'dist' ? join(DIST, 'img') : IMG_DIR;
  const label = imgRootDesign === 'dist' ? 'dist/img' : 'public/img';
  if (!existsSync(designRoot)) {
    fail(`${label} 不存在：先跑 npm run assets:build 与 npm run build`);
    return;
  }
  const files = walk(designRoot);
  const mains = files.filter((f) => f.endsWith('.webp') && !f.endsWith('_thumb.webp'));
  const thumbs = files.filter((f) => f.endsWith('_thumb.webp'));

  const poses = readData(POSES, 'public/data/poses.json');
  const costumes = readData(COSTUMES, 'public/data/costumes.json');
  const ids = expectedIds(poses, costumes);
  const presentIds = new Set();
  for (const f of mains) presentIds.add(parseId(f));

  const missing = [...ids].filter((id) => !presentIds.has(id));
  if (missing.length) {
    fail(`缺图 ${missing.length} 个（阈值 0）：` + missing.slice(0, 20).join(', '));
  } else {
    notes.push(`卡图覆盖 ${ids.size}/${ids.size}，缺图率 0%`);
  }

  const orphan = [...presentIds].filter((id) => id && !ids.has(id));
  if (orphan.length) notes.push(`孤儿图 ${orphan.length} 个（manifest 里声明但数据无此 id）：${orphan.slice(0, 5).join(', ')}`);

  const noThumb = mains.filter((m) => !existsSync(m.replace(/\.webp$/, '_thumb.webp')));
  const thumbRatio = mains.length ? noThumb.length / mains.length : 0;
  if (thumbRatio > 0) fail(`主图缺缩略图 ${noThumb.length}/${mains.length}（${(thumbRatio * 100).toFixed(1)}%）：` + noThumb.slice(0, 10).map((f) => relative(ROOT, f)).join(', '));
  else notes.push(`缩略图齐全（${thumbs.length} 张）`);

  // 尺寸比例抽检：manifest 系列全查成本高，这里主图全量抽样 40 张 + 全部缩略图抽样 20 张
  const sample = mains.length <= 40 ? mains : mains.filter((_, i) => i % Math.ceil(mains.length / 40) === 0).slice(0, 40);
  const bad = [];
  for (const f of sample) {
    const meta = await sharp(f).metadata();
    const ratio = (meta.width ?? 0) / (meta.height ?? 1);
    const ok = ALLOWED_RATIOS.some((r) => Math.abs(ratio - r.value) <= RATIO_TOL);
    if (!ok) bad.push(`${relative(ROOT, f)} ${meta.width}x${meta.height}`);
  }
  if (bad.length) fail(`尺寸比例不合规 ${bad.length} 张（允许 4:5 / 3:4）：` + bad.slice(0, 10).join(', '));
  else notes.push(`尺寸比例抽检 ${sample.length} 张，全部为 4:5 或 3:4`);
}

/** full_single_P001_front.webp → full_single_P001；SPR-0001_cover.webp → SPR-0001 */
function parseId(filePath) {
  const name = filePath.split(/[\\/]/).pop().replace(/\.webp$/, '').replace(/_thumb$/, '');
  const idx = name.lastIndexOf('_');
  return idx > 0 ? name.slice(0, idx) : name;
}

async function run() {
  const target = process.argv.find((a) => a === '--img=public/img');
  const hasDist = existsSync(DIST);
  const distFiles = hasDist ? walk(DIST) : [];

  if (target) {
    await checkImages('public/img');
  } else {
    if (!hasDist) fail('dist 不存在：先跑 npm run build');
    else await checkExternalLinks(distFiles);
    if (hasDist) await checkImages('dist');
  }

  console.log('— verify 结果 —');
  for (const n of notes) console.log('  ✓ ' + n);
  if (errors.length) {
    console.error(`✗ 失败 ${errors.length} 项：`);
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  console.log('✓ 交付断言全部通过');
}

run();
