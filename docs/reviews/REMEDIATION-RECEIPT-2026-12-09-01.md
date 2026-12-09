# 整改回执 ZSK-2026-12-09-01

> 执行方：构建方 · 执行时间 2026-12-09 21:40–21:50 · 对应整改单 `REMEDIATION-2026-12-09-01.md`
> 红线遵守：未改 `public/data/*.json`（D1 待老板决策）；未改 `docs/architecture/asset-pipeline.md` 与 `docs/REVIEW-STANDARD.md` 的规则文本。

## R2（P0）assets:build / verify 落地

| 项 | 文件 | 说明 |
|---|---|---|
| 素材构建 | `scripts/assets-build.mjs`（新增） | 读 `manifests/assets.json`，license 仅允许 `self/licensed/cc0/cc-by`；`licensed` 缺 `licenseRef`、`cc0|cc-by` 缺 `sourceUrl|author` 即失败并逐条列出；源图走 sharp 转 512×640 webp + 256×320 缩略；缺图按分类色生成占位（渐变 + 编号 + 角度角标）；结果缓存 `scripts/.cache/assets-build.json`，二次构建命中缓存 |
| 交付断言 | `scripts/verify.mjs`（新增） | ① dist 全文扫 `pwimg.0vo.pro` / `charadb-2fi.pages.dev`，命中列文件；② 卡图覆盖 1695/1695、缺图率阈值 0；③ 每张主图必须有 `_thumb.webp`；④ 抽检 40 张尺寸比例须为 4:5 或 3:4（容差 1%）；⑤ 图片 id 与 data 对齐（孤儿图告警） |
| 命令注册 | `package.json` | 新增 `assets:build`、`verify`；`build` 改为 `npm run assets:build && tsc --noEmit && vite build && npm run verify` |
| 素材清单 | `manifests/assets.json`（新增）、`assets/source/.gitkeep`（新增） | 初始 items 为空；`.gitignore` 增加 `public/img/`（构建产物不入库） |

**正例**：`scripts\build.bat` → exit 0，`dist` 生成，verify 输出「外链扫描通过 / 卡图覆盖 1695/1695 / 缩略图齐全 1695 / 尺寸比例抽检 40 张全部合规」。

**反例 A（无 license）**：临时把 manifest 改成两条（一条无 `license`，一条 `licensed` 无 `licenseRef`）→
`node scripts/assets-build.mjs` 退出码 1，输出：
```
- manifests/assets.json[0] (TEST-NO-LICENSE) 缺 license（拒绝"先放进去再说"）
- manifests/assets.json[1] (TEST-LICENSED) licensed 缺 licenseRef
```
验证后已还原 manifest（回读确认 `"items": []`）。

**反例 B（外链）**：在 `dist/index.html` 注入 `https://pwimg.0vo.pro/x.webp` →
`node scripts/verify.mjs` 退出码 1，输出「产物含原站外链 1 处：dist\index.html → pwimg.0vo.pro」；还原后复跑 verify 通过。

**顺带修的健壮性问题**：Windows 工具写出的 manifest 带 UTF-8 BOM 时 `JSON.parse` 直接报 Unexpected token，已在两个脚本里统一剥 BOM 后再解析。

## R1（P1）domain 测试基座

| 项 | 文件 | 说明 |
|---|---|---|
| 纯逻辑抽取 | `src/domain/filter.ts`（新增） | `keyOf / textOf / applyFilters / countByCat`，签名为 `(items, criteria)`，不依赖 React/localStorage/window |
| 纯逻辑抽取 | `src/domain/favorites.ts`（新增） | `toggleId / isFavorite`，幂等、不改入参 |
| 调用方改造 | `src/features/catalog/service.ts`、`useCatalog.ts`、`CatalogCard.tsx`、`CardGrid.tsx`、`src/app/App.tsx`、`src/stores/ui.ts` | service 只留取数与卡映射；hook 调 `applyFilters(base, criteria)`；store 用 `toggleId`；`keyOf` 一律从 `@/domain/filter` 引入 |
| 用例 | `tests/domain/filter.test.ts`（12）、`schema.test.ts`（9）、`favorites.test.ts`（7） | 覆盖分类筛选单/多选、关键词命中标题/分类/大小写、只看收藏、按分类排序、收藏优先、入参不可变、countByCat、schema 缺字段/类型错/空 angles/可选字段归一、收藏增删幂等 |

**验证**：`scripts\test.bat` → exit 0，`Test Files 3 passed / Tests 28 passed`（> 10 条要求）。
`scripts\verify.bat` → `[PASS] S9 测试文件 3 个`。

## R3（P2）运行期产物迁出根目录

| 动作 | 结果 |
|---|---|
| 删除根目录 `.dev.log` / `.dev.err` / `.shot-1024.png` / `.shot-drawer.png` / `.smoke-fail.png` / `.smoke-list.png` | 逐个 `Test-Path` 回读均为 `False`；根目录现存仅 `README.md`、`.gitignore`、`index.html`、`package.json`、`package-lock.json`、`tsconfig.json`、`vite.config.ts` |
| 删除一次性脚本 `scripts/diag.mjs` / `diag2.mjs` / `shot-light.mjs` | 已删（shot-light 能力并入 `shots.mjs`） |
| 命令输出重定向 | `dev.bat` / `build.bat` / `test.bat` 统一写 `scripts\.cache\logs\<cmd>-<yyyyMMdd-HHmmss>.log`，控制台只回显 log 路径 + 尾部 30 行（UTF-8） |
| 截图产物 | `smoke.mjs` / `shots.mjs` 输出改到 `scripts/.cache/screenshots/`；`docs/assets/` 里现有 4 张文档配图保留未动 |
| 命令登记 | `scripts/README.md` 补 `smoke.mjs / shots.mjs / assets-build.mjs / verify.mjs / validate-data.mjs` 与日志约定 |

## 复核命令与当前结果

```
scripts\tree.bat     → docs/STRUCTURE.md 重写
scripts\verify.bat   → GREEN  (FAIL 0 / WARN 0)   S9 PASS、S10 PASS、S8 PASS
scripts\test.bat     → exit 0，28 passed          log: scripts\.cache\logs\test-20261209-214557.log
scripts\build.bat    → exit 0（assets→tsc→vite→verify） log: scripts\.cache\logs\build-20261209-214602.log
npm run smoke        → 25/25 passed（重构后 UI 行为无回归）
```

## 未动 / 待老板决策

- **D1**：`public/data/poses.json` 与 `costumes.json` 的文案版权路径（A 改写 / B 索权 / C 收窄）未动，按红线等老板拍板；本回执结论按整改单要求标注「存在未决版权项」。

---

# 观察项回执（复核通过后追加，2026-12-09 21:55）

> 范围：复核报告 O2 / O3 / O4；O1（真素材）属产品待办，本轮不动。D1 相关 JSON 未触碰。

## O2 monitor 登记（scripts/README.md）

- 文件：`scripts/README.md`
- 动作：命令表新增一行 `monitor.bat / monitor.ps1`，写明能力（窗口位置 / 关键进程 / 5177 端口 / 开发日志尾部 / git 状态 / dist+tests 信号，快照落 `scripts\.cache\monitor\snapshot.json`），并显式标注 **只读：不注入键鼠输入、不杀进程、不改工程文件**；用法给出单次与 `-Watch -IntervalSeconds 20` 两种。
- 验证：`Select-String scripts\README.md -Pattern 'monitor'` 命中该行；脚本头注释（monitor.ps1 第 2–8 行）与登记内容一致，无夸大。

## O3 tree 只在变化时写时间戳（scripts/tools.ps1）

- 文件：`scripts/tools.ps1`（`Invoke-Tree`、`Write-TreeLevel`）
- 动作：
  1. 生成内容先用占位符 `__TREE_GENERATED_AT__` 代替时间；读现有 `docs/STRUCTURE.md`，把其时间戳归一成同一占位符后逐字符比较，**正文一致则整文件不落盘**，控制台只打印 `[tree] unchanged: fingerprint ...`；
  2. 正文不一致（目录或文件大小变了）才写盘并填入真实时间。
  3. 顺带修掉一个必然抖动的隐患：结构树会把 `docs/STRUCTURE.md` 自身的字节数也列进树里，导致「写文件 → 自身长度变 → 正文变 → 再写」的死循环；现已在 `Write-TreeLevel` 中跳过该文件自身。
- 验证（连续两次运行，取 SHA256）：
```
run1 → [tree] written ... (fingerprint 7950c36ea68b840b)   hash 变化 True（因为本轮改了 tools.ps1，正文确实变）
run2 → [tree] unchanged: fingerprint 7950c36ea68b840b，未重写文件   hash 变化 False
```
- 副作用检查：`scripts\verify.bat` 的 S8 仍 PASS（指纹未变，正文已一致）。

## O4 filter.test.ts 排序断言去半循环（tests/domain/filter.test.ts）

- 文件：`tests/domain/filter.test.ts`
- 动作：原用例把期望写成 `.slice().sort((a,b)=>a.localeCompare(b,'zh'))`，等于用被测规则验证自己。现改为**写死的期望序列**，并同时断言分类序列与 key 序列：
  - 分类：`['春季', '夏季', '站姿', '坐姿', '坐姿']`（中文拼音序 春 chūn → 夏 xià → 站 zhàn → 坐 zuò，实测 `localeCompare('zh')` 与该序一致）
  - key：`['SPR-0001', 'SPR-0002', 'P002-全身·标准', 'P001-全身·标准', 'P001-上半身']`（同分类内保持入参稳定顺序）
- 用例名同步改为「按分类排序给出明确的中文拼音序序列（春季→夏季→站姿→坐姿）」，读得出断言对象。

## 本轮复核结果

```
scripts\test.bat    → exit 0，Test Files 3 passed / Tests 28 passed
scripts\verify.bat  → GREEN（FAIL 0 / WARN 0；S1–S10 全 PASS）
scripts\tree.bat    → 首跑 written、复跑 unchanged（不再产生时间戳 diff）
```
