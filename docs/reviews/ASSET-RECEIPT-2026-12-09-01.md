# 真图下载与前端挂图回执（2026-12-09-01）

范围：全量下载原站 `o`（PNG 原图）/ `t`（webp 缩略）两档 → 列表卡与详情抽屉接入本地图 → 全链验证。
红线遵守：`public/data/*.json` 未改（SHA256 前 12 位 `2383BF449FA8` / `2CEE954FB700` 与整改前一致）；未写 `licenseRef/author`；未跑 `--strict`；未改 `asset-pipeline` / `REVIEW-STANDARD` 规则。

## 1. 下载脚本

- `scripts/download-assets.mjs`：Node 原生 fetch 直取 `https://pwimg.0vo.pro`，不走 Playwright。
- 队列只含 `o` / `t`；`i` / `m` 不入队（原站 404）。
- 4 路并发、每路请求前 800ms 间隔、单请求 30s 超时、失败重试 3 次（429/403 额外退避 4s）。
- 已存在且非 0 字节 + 文件头合法 → 跳过；先写 `.part` 再 rename；头不符删除并计缺失。
- 清单 / 缺失清单 / 体积统计：`scripts/.cache/download/full.{manifest,missing,stats}.json`。
- 入口：`download-assets.bat`、`npm run assets:download`，已登记 `scripts/README.md`。

## 2. 全量结果

| 组 | 数量 | 合计 | 平均 | 最小 | 最大 |
| --- | --- | --- | --- | --- | --- |
| poses · o PNG | 1,439 | 637.6 MB | 453.7 KB | 73.1 KB | 917.3 KB |
| poses · t WebP | 1,439 | 11.7 MB | 8.3 KB | 2.4 KB | 17.4 KB |
| costumes · o PNG | 1,407 | 1,331.1 MB | 968.7 KB | 506.5 KB | 1,819.5 KB |
| costumes · t WebP | 1,407 | 9.8 MB | 7.1 KB | 3.1 KB | 17.8 KB |

- 合计 **5,692 文件 / 1,990.15 MB**；下载 2,909、续跑跳过 2,783、**缺失 0**。
- 独立复核文件头：5,692/5,692 合法（PNG `89 50 4E 47`；WebP `RIFF…WEBP`），0 字节文件 0 个。
- 中途故障：2,640/5,692 时连接挂死、进度停滞（原实现无超时）；补 `AbortSignal.timeout(30_000)` 后杀进程续传，已下载文件全部跳过，最终完成。

## 3. 命名（老板已拍板）

```
assets/source/raw/poses/full_single_P001_front.png
assets/source/raw/costumes/SPR-0001_cover.png
assets/source/thumbs/poses/full_single_P001_front.webp
assets/source/thumbs/costumes/SPR-0001_cover.webp
```

- 角度 token 与 `assets-build.mjs` 的 `ANGLE_TOKENS` 同一套：正面`front`、俯拍`high`、仰拍`low`、侧面`side`、斜侧`tq`；原站 `diag` 不进入本地命名，远程 URL 仍按原路径取。
- 缩略目录用 ASCII `thumbs`，不建中文目录。

## 4. 前端挂图

| 文件 | 改动 |
| --- | --- |
| `src/domain/asset.ts` | 新增：`angleToken` / `assetStem` / `assetPath` / `assetCandidates` 纯函数 |
| `src/lib/asset-mode.ts` | 新增：`ASSET_MODE`（dev=`source`，build=`built`） |
| `src/features/catalog/CatalogCard.tsx` | 渐变占位 → `<img>` 读 thumbs webp；`onError` 回落渐变；换卡复位失败态 |
| `src/features/catalog/DetailDrawer.tsx` | 详情读 raw PNG，切角度换图；build 下沿兜底链回落首角度；失败回落渐变 |
| `tests/domain/asset.test.ts` | 新增 8 条：token 映射、stem、source/built 路径、兜底链、越界回落 |
| `scripts/smoke.mjs` | 新增 4 条真图断言：列表缩略 / 详情原图 / 切角度换图 / 服装缩略，均断言 `naturalWidth > 0` |

## 5. 验证回执

```
npx vitest run        → 4 files / 36 tests passed
npm run build         → assets:build 1695 卡图 → tsc → vite（1672 模块，38.08s）→ verify
verify                → 外链 0、卡图覆盖 1695/1695、缩略图齐全 1695、比例抽检 40 张合规 → 全部通过
node scripts/smoke.mjs → 29/29 passed（含 4 条真图断言）
```

截图（本地，不入库）：`scripts/.cache/screenshots/list-light-1440.png`、`detail-drawer.png`、`list-1024.png`。

## 6. 待办边界

- 构建产物仍用 `public/img` 占位（dev 看真图）；manifest `license` 归类待执行 `DECISION-2026-12-09-02.md` 的 N1–N4（owner 授权口径、ownerRef 必填、发布前授权复核门禁）。
- 本轮未写任何 `licenseRef/author`，未跑 `--strict`。
