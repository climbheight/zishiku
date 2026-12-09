# N1–N4 执行回执（2026-12-09-02）

依据：`docs/reviews/DECISION-2026-12-09-02.md`（D2 图片授权关闭；授权已具备，对外发布前须复核留证）。
本轮把占位换成正式图，并落地授权口径、owner 校验与发布门禁。

## 1. N1 管线口径改写

`docs/architecture/asset-pipeline.md` §2：
- 删除「原站 CDN 图片只作开发期版式对照，永不进入交付产物」的绝对禁止表述。
- 改为：授权已具备（老板方持有）→ 源图可用于本地测试、内部演示与内部交付；**对外交付 / 上线 / 开放注册前必须做一次授权复核并留证**（范围、期限、凭证、可复用边界），未过不得发布；门禁 `npm run release:gate`。
- §5 增量清单同步：自有写 `owner`，必须带 `ownerRef`。

## 2. N2 license 增加 owner

`scripts/assets-build.mjs`：
- `LICENSES` = `self / licensed / cc0 / cc-by / owner`。
- `owner` 缺 `ownerRef` → 构建失败，逐条点名。

反例（真实执行）：

```
- manifests/assets.json[0] (full_single_P001) owner 缺 ownerRef（授权凭证编号/文件名）
BUILD_EXIT=1
```

测试后已还原 manifest（`Get-FileHash` 校验 `05C19471B283`，条目 2,846、首条 ownerRef 均恢复）。

## 3. N3 发布前授权复核门禁

新增 `scripts/release-gate.mjs`（`npm run release:gate`）+ `manifests/authorization.json`：
- 必填 `holder / scope / credential / reviewedAt / validUntil`；`credential` 指向的文件必须真实存在；`validUntil` 必须是未来日期；`releaseApproved` 必须为 `true`；`license=owner` 条目 ownerRef 必须齐全。
- 当前状态（诚实记录）：`validUntil` 为空、`releaseApproved=false` → **exit 1**，即“本地/内部可用，但不许出对外交付包”。
- 反例（真实执行）：把 credential 指向不存在文件 →

```
- 授权凭证文件不存在：docs/reviews/NOT-EXIST.md
GATE_EXIT=1
```

已还原 authorization.json（`AUTH_HASH=5D2135CCACFC`）。

## 4. N4 流程文档

- `docs/REVIEW-STANDARD.md` B 节新增第 13 条「授权复核门禁」。
- `docs/README.md` §5 审查联动补 release-gate 与凭证留档说明。

## 5. 正式图落地

`scripts/manifest-from-source.mjs`（`npm run assets:manifest`）按 `assets/source` 实存文件生成清单：

| 项 | 值 |
| --- | --- |
| 条目 | 2,846（poses 1,439 + costumes 1,407） |
| license | 全部 `owner`，`ownerRef=docs/reviews/DECISION-2026-12-09-02.md` |
| 缺失文件 | 0 |
| manifest 体积 | 563,768 B |

构建：

```
assets:build  → manifest 2846 条 / 源图 2846 / 占位 0 / 103.27s
public/img    → 5,692 个 webp（main 2,846 + thumb 2,846）/ 63.0 MB
npm run build → tsc + vite 1672 模块 36.46s + verify
verify        → 外链 0 / 覆盖 1695/1695 / 缩略 2846 / 比例 40 张合规 → 全绿
```

## 6. 本地跑通

| 场景 | 命令 | 结果 |
| --- | --- | --- |
| dev（源图） | `npx vite --port 5177` + `node scripts/smoke.mjs` | 29/29（图走 `/assets/source/{thumbs,raw}`） |
| preview（正式构建图） | `npx vite preview --port 5178` + `SMOKE_BASE=http://localhost:5178/ SMOKE_IMG_MODE=built` | 29/29（图走 `/img/`，512×640 webp） |
| 单测 | `npx vitest run` | 36/36 |
| 授权门禁 | `npm run release:gate` | exit 1（未批准，符合预期） |

截图：`scripts/.cache/screenshots/list-light-1440.png`、`detail-drawer.png`、`list-1024.png`（由 preview 构建产物生成）。

## 7. 红线核对

- `public/data/poses.json` / `costumes.json`：`2383BF449FA8` / `2CEE954FB700`，与整改前一致，未改。
- 未写 `licenseRef` / `author`（owner 走 `ownerRef`，凭证指向决策记录本身）。
- 文案 JSON 未动；`assets/source/**`、`public/img/**` 均 gitignore，不入库。
