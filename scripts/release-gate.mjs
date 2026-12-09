/**
 * @brief 发布前置「授权复核」门禁：没留证 / 复核过期 / 未批准，一律 exit 1。
 *
 * 规则来源：docs/architecture/asset-pipeline.md §2 + docs/reviews/DECISION-2026-12-09-02.md（N3）
 *  - 必须存在 manifests/authorization.json（凭证文件本身也要在仓库里）
 *  - 必填：holder / scope / credential / reviewedAt / validUntil / releaseApproved
 *  - validUntil 必须是未来日期；releaseApproved 必须为 true
 *  - manifest 里 license=owner 的条目必须全部带 ownerRef
 *
 * 用法：npm run release:gate（对外交付 / 上线 / 开放注册前跑；本地测试与内部演示不需要）
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const AUTH = join(ROOT, 'manifests', 'authorization.json');
const MANIFEST = join(ROOT, 'manifests', 'assets.json');

const errors = [];
const notes = [];

function load(path, label) {
  if (!existsSync(path)) {
    errors.push(`${label} 不存在：${path}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    errors.push(`${label} 不是合法 JSON：${e.message}`);
    return null;
  }
}

function run() {
  const auth = load(AUTH, 'manifests/authorization.json');
  if (auth) {
    for (const key of ['holder', 'scope', 'credential', 'reviewedAt', 'validUntil']) {
      if (!auth[key]) errors.push(`authorization.json 缺 ${key}`);
    }
    if (auth.releaseApproved !== true) errors.push('authorization.json releaseApproved 不为 true（授权复核未批准，禁止对外发布）');
    if (auth.validUntil) {
      const t = Date.parse(`${auth.validUntil}T23:59:59`);
      if (Number.isNaN(t)) errors.push(`validUntil 不是合法日期：${auth.validUntil}`);
      else if (t < Date.now()) errors.push(`授权复核已过期：validUntil=${auth.validUntil}`);
      else notes.push(`授权有效期至 ${auth.validUntil}`);
    }
    if (auth.credential) {
      const credPath = join(ROOT, auth.credential.replace(/^\.\//, ''));
      if (!existsSync(credPath)) errors.push(`授权凭证文件不存在：${auth.credential}`);
      else notes.push(`凭证在库：${auth.credential}`);
    }
  }

  const manifest = load(MANIFEST, 'manifests/assets.json');
  const items = manifest ? (Array.isArray(manifest) ? manifest : manifest.items ?? []) : [];
  const owner = items.filter((i) => i && i.license === 'owner');
  const noRef = owner.filter((i) => !i.ownerRef);
  if (noRef.length) {
    errors.push(`license=owner 缺 ownerRef 的条目 ${noRef.length} 个（例：${noRef.slice(0, 5).map((i) => i.id).join(', ')}）`);
  } else if (owner.length) {
    notes.push(`owner 条目 ${owner.length} 个，ownerRef 齐全`);
  }

  if (errors.length) {
    console.error('✗ release gate 未通过：');
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  for (const n of notes) console.log('  ✓ ' + n);
  console.log('✓ release gate 通过（授权复核已留证，可对外发布）');
}

run();
