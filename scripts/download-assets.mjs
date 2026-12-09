/**
 * @brief 原图下载：按 poses/costumes 数据里的 o（PNG 原图）与 t（webp 缩略）批量直取，落 assets/source。
 *
 * 规则（与 asset-pipeline 文档一致，不改管线口径）：
 *  - 只取 o / t 两档；i / m 原站 404，直接跳过不入队
 *  - 落盘命名与 manifests/assets.json 对齐：<id>_<angle token>.png（token: front/high/low/side/tq，服装统一 cover）
 *  - 已存在且非 0 字节、文件头合法 → 跳过；否则重新下载（支持断点续跑）
 *  - 4 路并发，每路请求前间隔 800ms（原站高频会限流）；失败重试 3 次，指数退避
 *  - 校验文件头：PNG 89 50 4E 47；WebP 需 RIFF + WEBP，坏文件删除并记缺失
 *  - 清单 / 缺失清单 / 体积统计写 scripts/.cache/download/
 *
 * 用法：
 *   node scripts/download-assets.mjs --limit 10 --tag batch20     # 小批量：10 个素材 = 20 个文件
 *   node scripts/download-assets.mjs                              # 全量
 *   可选：--sample head|spread  --kinds poses,costumes  --force  --dry-run
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ROOT = process.cwd();
const POSE_DATA = join(ROOT, 'public', 'data', 'poses.json');
const COSTUME_DATA = join(ROOT, 'public', 'data', 'costumes.json');
const RAW_DIR = join(ROOT, 'assets', 'source', 'raw');
const THUMB_DIR = join(ROOT, 'assets', 'source', 'thumbs');
const CACHE_DIR = join(ROOT, 'scripts', '.cache', 'download');
const IMG_BASE = 'https://pwimg.0vo.pro/';

const CONCURRENCY = 4;
const LANE_INTERVAL_MS = 800;
const MAX_RETRY = 3;
const ANGLE_TOKENS = { 正面: 'front', 俯拍: 'high', 仰拍: 'low', 侧面: 'side', 斜侧: 'tq' };

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function parseArgs(argv) {
  const opts = { limit: Infinity, sample: 'spread', kinds: ['poses', 'costumes'], force: false, dryRun: false, tag: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--limit') opts.limit = Number(argv[++i]);
    else if (a === '--sample') opts.sample = argv[++i];
    else if (a === '--kinds') opts.kinds = String(argv[++i]).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--force') opts.force = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--tag') opts.tag = argv[++i];
    else if (a.startsWith('--')) fail(`未知参数 ${a}`);
  }
  if (Number.isNaN(opts.limit) || opts.limit <= 0) fail('--limit 必须是正整数');
  return opts;
}

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

/** @brief 读 JSON（Windows 工具常写 BOM，先剥掉） */
function loadJson(path) {
  if (!existsSync(path)) fail(`数据不存在：${path}`);
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    fail(`解析失败 ${path}: ${e.message}`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** @brief 文件名里的角度 token（与 assets-build 的 ANGLE_TOKENS 同口径） */
function angleToken(angle) {
  return ANGLE_TOKENS[angle.zh] ?? 'front';
}

/** @brief 组装任务：每个素材两条（o → PNG，t → WebP） */
function buildTasks(poses, costumes) {
  const tasks = [];
  for (const row of poses) {
    for (const angle of row.angles ?? []) {
      if (!angle.o || !angle.t) continue;
      const stem = `${row.id}_${angleToken(angle)}`;
      tasks.push({
        kind: 'poses',
        id: row.id,
        angle: angleToken(angle),
        remoteOriginal: angle.o,
        remoteThumb: angle.t,
        stem,
      });
    }
  }
  for (const c of costumes) {
    if (!c.o || !c.t) continue;
    tasks.push({
      kind: 'costumes',
      id: c.id,
      angle: 'cover',
      remoteOriginal: c.o,
      remoteThumb: c.t,
      stem: `${c.id}_cover`,
    });
  }
  return tasks;
}

/** @brief 抽样：spread 按比例均摊到全量，head 取前 N */
function pick(tasks, opts) {
  if (opts.limit === Infinity) return tasks;
  const pools = new Map();
  for (const t of tasks) {
    if (!pools.has(t.kind)) pools.set(t.kind, []);
    pools.get(t.kind).push(t);
  }
  const total = tasks.length;
  const picked = [];
  let used = 0;
  const kinds = [...pools.keys()];
  kinds.forEach((kind, idx) => {
    const pool = pools.get(kind);
    const share = idx === kinds.length - 1 ? opts.limit - used : Math.min(pool.length, Math.floor((opts.limit * pool.length) / total));
    used += share;
    if (opts.sample === 'head') {
      picked.push(...pool.slice(0, share));
      return;
    }
    if (share >= pool.length) {
      picked.push(...pool);
      return;
    }
    const step = pool.length / share;
    for (let i = 0; i < share; i += 1) picked.push(pool[Math.floor(i * step)]);
  });
  return picked;
}

function headerOk(kind, buf) {
  if (kind === 'png') {
    return buf.length >= 8 && buf.subarray(0, 4).equals(PNG_MAGIC);
  }
  if (kind === 'webp') {
    return buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
}

/** @brief 已存在且体积/文件头合法 → 视为可跳过 */
function existingOk(path, kind) {
  if (!existsSync(path)) return false;
  const st = statSync(path);
  if (st.size <= 0) return false;
  try {
    const head = readFileSync(path).subarray(0, 16);
    return headerOk(kind, head);
  } catch {
    return false;
  }
}

/** @brief 单次请求；返回 { status, buf }，网络错误抛出。30s 硬超时，避免连接挂死把整路阻塞 */
async function fetchOnce(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'image/avif,image/webp,image/png,*/*' },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  });
  if (res.status !== 200) {
    await res.arrayBuffer().catch(() => {});
    return { status: res.status, buf: null };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: 200, buf };
}

/** @brief 带重试与退避的下载；404 直接算缺失不重试，其余最多 3 次 */
async function download(model, lane) {
  for (let attempt = 0; attempt <= MAX_RETRY; attempt += 1) {
    await lane.wait();
    try {
      const { status, buf } = await fetchOnce(IMG_BASE + model.remote);
      if (status === 200) {
        if (!headerOk(model.fileKind, buf)) return { ok: false, reason: `文件头不是 ${model.fileKind.toUpperCase()}` };
        mkdirSync(dirname(model.dest), { recursive: true });
        const tmp = `${model.dest}.part`;
        writeFileSync(tmp, buf);
        renameSync(tmp, model.dest);
        return { ok: true, bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex').slice(0, 16) };
      }
      if (status === 404) return { ok: false, reason: 'HTTP 404', status };
      const backoff = status === 429 || status === 403 ? 4000 : 800 * 2 ** attempt;
      if (attempt === MAX_RETRY) return { ok: false, reason: `HTTP ${status}`, status };
      console.warn(`  · ${model.url} → HTTP ${status}，${backoff}ms 后重试 ${attempt + 1}/${MAX_RETRY}`);
      await sleep(backoff + Math.random() * 300);
    } catch (e) {
      if (attempt === MAX_RETRY) return { ok: false, reason: `网络错误 ${e.message}` };
      const backoff = 800 * 2 ** attempt;
      console.warn(`  · ${model.url} → ${e.message}，${backoff}ms 后重试 ${attempt + 1}/${MAX_RETRY}`);
      await sleep(backoff + Math.random() * 300);
    }
  }
  return { ok: false, reason: '未知失败' };
}

/** @brief 每路一个节流器：保证同一路两次请求间隔 >= LANE_INTERVAL_MS */
function makeLane() {
  let last = 0;
  return {
    async wait() {
      const gap = LANE_INTERVAL_MS - (Date.now() - last);
      if (gap > 0) await sleep(gap);
      last = Date.now();
    },
  };
}

async function run() {
  const opts = parseArgs(process.argv.slice(2));
  const poses = opts.kinds.includes('poses') ? loadJson(POSE_DATA) : [];
  const costumes = opts.kinds.includes('costumes') ? loadJson(COSTUME_DATA) : [];
  const all = buildTasks(poses, costumes);
  const selected = pick(all, opts);
  const tag = opts.tag ?? (opts.limit === Infinity ? 'full' : `limit${opts.limit}`);

  console.log(`[download] 素材 ${selected.length} 个（文件 ${selected.length * 2} 个），并发 ${CONCURRENCY}，每路间隔 ${LANE_INTERVAL_MS}ms，tag=${tag}`);
  if (opts.dryRun) {
    for (const s of selected) console.log(`  - ${s.kind} ${s.stem}  ${IMG_BASE}${s.remoteOriginal}`);
    return;
  }

  mkdirSync(RAW_DIR, { recursive: true });
  mkdirSync(THUMB_DIR, { recursive: true });
  mkdirSync(CACHE_DIR, { recursive: true });

  const models = selected.flatMap((s) => [
    {
      kind: s.kind,
      id: s.id,
      angle: s.angle,
      variant: 'o',
      fileKind: 'png',
      remote: s.remoteOriginal,
      url: IMG_BASE + s.remoteOriginal,
      dest: join(RAW_DIR, s.kind, `${s.stem}.png`),
    },
    {
      kind: s.kind,
      id: s.id,
      angle: s.angle,
      variant: 't',
      fileKind: 'webp',
      remote: s.remoteThumb,
      url: IMG_BASE + s.remoteThumb,
      dest: join(THUMB_DIR, s.kind, `${s.stem}.webp`),
    },
  ]);

  const records = [];
  let cursor = 0;
  let done = 0;
  const startedAt = Date.now();
  const lanes = Array.from({ length: CONCURRENCY }, () => makeLane());

  async function worker(lane) {
    while (cursor < models.length) {
      const m = models[cursor++];
      let r;
      if (!opts.force && existingOk(m.dest, m.fileKind)) {
        const size = statSync(m.dest).size;
        r = { ok: true, skipped: true, bytes: size };
      } else {
        if (existsSync(m.dest)) rmSync(m.dest); // 0 字节/坏头文件先清掉再下
        r = await download(m, lane);
      }
      records.push({
        kind: m.kind,
        id: m.id,
        angle: m.angle,
        variant: m.variant,
        url: m.url,
        file: m.dest.replace(ROOT + '\\', '').replaceAll('\\', '/'),
        status: r.ok ? (r.skipped ? 'skipped' : 'downloaded') : 'missing',
        bytes: r.bytes ?? 0,
        sha256: r.sha256 ?? '',
        reason: r.reason ?? '',
      });
      done += 1;
      if (done % 20 === 0 || done === models.length) {
        console.log(`  [${done}/${models.length}] ${Math.round((Date.now() - startedAt) / 1000)}s`);
      }
    }
  }

  await Promise.all(lanes.map((lane) => worker(lane)));

  const downloaded = records.filter((r) => r.status === 'downloaded');
  const skipped = records.filter((r) => r.status === 'skipped');
  const missing = records.filter((r) => r.status === 'missing');
  const bytesOf = (rows) => rows.reduce((s, r) => s + r.bytes, 0);
  const byVariant = {};
  for (const r of records) {
    byVariant[r.variant] ??= { count: 0, bytes: 0, min: Infinity, max: 0 };
    const b = byVariant[r.variant];
    if (r.status === 'missing') continue;
    b.count += 1;
    b.bytes += r.bytes;
    b.min = Math.min(b.min, r.bytes);
    b.max = Math.max(b.max, r.bytes);
  }
  for (const b of Object.values(byVariant)) {
    b.min = b.count ? b.min : 0;
    b.avg = b.count ? Math.round(b.bytes / b.count) : 0;
  }

  const stats = {
    tag,
    generatedAt: new Date().toISOString(),
    durationSeconds: Math.round((Date.now() - startedAt) / 1000),
    assets: selected.length,
    filesExpected: models.length,
    downloaded: downloaded.length,
    skipped: skipped.length,
    missing: missing.length,
    bytesTotal: bytesOf(downloaded) + bytesOf(skipped),
    variants: byVariant,
    options: { limit: opts.limit === Infinity ? 'all' : opts.limit, sample: opts.sample, kinds: opts.kinds, force: opts.force },
  };

  writeFileSync(join(CACHE_DIR, `${tag}.manifest.json`), JSON.stringify({ ...stats, records }, null, 2));
  writeFileSync(join(CACHE_DIR, `${tag}.missing.json`), JSON.stringify(missing, null, 2));
  writeFileSync(join(CACHE_DIR, `${tag}.stats.json`), JSON.stringify(stats, null, 2));

  console.log(
    `✓ 完成：下载 ${stats.downloaded}、跳过 ${stats.skipped}、缺失 ${stats.missing}，合计 ${(stats.bytesTotal / 1024 / 1024).toFixed(2)} MB，${stats.durationSeconds}s`,
  );
  console.log(`  清单 scripts/.cache/download/${tag}.manifest.json`);
  if (missing.length) console.log(`  缺失 scripts/.cache/download/${tag}.missing.json`);
  process.exit(missing.length ? 2 : 0);
}

run().catch((e) => fail(e.stack ?? e.message));
