/**
 * @brief 按 assets/source 的实际文件与数据条目生成 manifests/assets.json（license=owner）。
 *
 * 规则：
 *  - 姿势：每个角度一条，`<id>_<token>`（token 与 assets-build 同一套，斜侧 tq）
 *  - 服装：每条一条，`<id>_cover`
 *  - 只收录 assets/source/raw 下真实存在的 PNG；缺失逐条列出，不臆造条目
 *  - license 统一 `owner`，ownerRef 指向老板授权决策记录（DECISION-2026-12-09-02.md）
 *
 * 用法：node scripts/manifest-from-source.mjs [--dry-run]
 */
import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const POSE_DATA = join(ROOT, 'public', 'data', 'poses.json');
const COSTUME_DATA = join(ROOT, 'public', 'data', 'costumes.json');
const RAW_DIR = join(ROOT, 'assets', 'source', 'raw');
const OUT = join(ROOT, 'manifests', 'assets.json');

const OWNER_REF = 'docs/reviews/DECISION-2026-12-09-02.md';
const ANGLE_TOKENS = { 正面: 'front', 俯拍: 'high', 仰拍: 'low', 侧面: 'side', 斜侧: 'tq' };

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
}

const tokenOf = (angle) => ANGLE_TOKENS[angle.zh] ?? 'front';

function run() {
  const dry = process.argv.includes('--dry-run');
  const poses = loadJson(POSE_DATA);
  const costumes = loadJson(COSTUME_DATA);
  const items = [];
  const missing = [];

  for (const row of poses) {
    for (const angle of row.angles ?? []) {
      const stem = `${row.id}_${tokenOf(angle)}`;
      const rel = `raw/poses/${stem}.png`;
      const abs = join(RAW_DIR, 'poses', `${stem}.png`);
      if (!existsSync(abs) || statSync(abs).size === 0) {
        missing.push(`poses ${rel}`);
        continue;
      }
      items.push({ id: row.id, angle: tokenOf(angle), file: rel, license: 'owner', ownerRef: OWNER_REF });
    }
  }

  for (const c of costumes) {
    const stem = `${c.id}_cover`;
    const rel = `raw/costumes/${stem}.png`;
    const abs = join(RAW_DIR, 'costumes', `${stem}.png`);
    if (!existsSync(abs) || statSync(abs).size === 0) {
      missing.push(`costumes ${rel}`);
      continue;
    }
    items.push({ id: c.id, angle: 'cover', file: rel, license: 'owner', ownerRef: OWNER_REF });
  }

  console.log(`[manifest] 条目 ${items.length}（poses ${items.filter((i) => i.file.startsWith('raw/poses')).length}、costumes ${items.filter((i) => i.file.startsWith('raw/costumes')).length}），缺失 ${missing.length}`);
  if (missing.length) {
    for (const m of missing.slice(0, 10)) console.log('  ! ' + m);
    process.exit(1);
  }
  if (dry) return;

  writeFileSync(OUT, JSON.stringify({ version: 2, licenseDefault: 'owner', items }, null, 2) + '\n');
  console.log(`[manifest] 已写 ${OUT}`);
}

run();
