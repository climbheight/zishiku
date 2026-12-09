#!/usr/bin/env node
// 校验 public/data 下的数据集：条数、唯一键、图片字段完整性
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(process.cwd(), 'public', 'data');
const TARGETS = [
  { file: 'poses.json', min: 280, key: 'no', grouped: true, minGroups: 75 },
  { file: 'costumes.json', min: 1300, key: 'id' },
];

let failed = 0;
for (const t of TARGETS) {
  const path = join(ROOT, t.file);
  if (!existsSync(path)) {
    console.error(`✗ 缺失文件：${t.file}`);
    failed += 1;
    continue;
  }
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(raw)) {
    console.error(`✗ ${t.file} 不是数组`);
    failed += 1;
    continue;
  }
  if (raw.length < t.min) {
    console.error(`✗ ${t.file} 条数 ${raw.length} 少于阈值 ${t.min}`);
    failed += 1;
  }
  const ids = new Set();
  let dup = 0;
  let noImage = 0;
  for (const item of raw) {
    const id = item[t.key];
    if (ids.has(id)) dup += 1;
    ids.add(id);
    const hasImage = t.file === 'poses.json'
      ? Array.isArray(item.angles) && item.angles.length > 0 && Boolean(item.angles[0]?.t)
      : Boolean(item.i || item.t);
    if (!hasImage) noImage += 1;
  }
  if (dup && !t.grouped) {
    console.error(`✗ ${t.file} 存在 ${dup} 个重复 ${t.key}`);
    failed += 1;
  }
  if (t.grouped && ids.size < (t.minGroups ?? 0)) {
    console.error(`✗ ${t.file} 仅聚出 ${ids.size} 组，少于 ${t.minGroups}`);
    failed += 1;
  }
  if (noImage) {
    console.error(`✗ ${t.file} 有 ${noImage} 条缺图片字段`);
    failed += 1;
  }
  console.log(`✓ ${t.file}：${raw.length} 条，唯一 ${t.key} ${ids.size} 个`);
}
process.exit(failed ? 1 : 0);
