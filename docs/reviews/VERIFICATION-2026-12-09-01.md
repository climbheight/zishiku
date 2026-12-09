# 独立复核结论 ZSK-2026-12-09-01

| 项 | 内容 |
| --- | --- |
| 复核人 | 审查监工（独立取证，不采信回执自述） |
| 复核对象 | 回执 `docs/reviews/REMEDIATION-RECEIPT-2026-12-09-01.md`，远端 HEAD `74a8357` |
| 复核时间 | 2026-12-09 21:49–21:58 |
| 复核方式 | 亲自执行 4 条命令 + 独立复现 2 个反例（在 detached worktree 内做，未改工程工作区） |
| 结论 | **R1、R2、R3 全部通过，可关闭；D1 已于 2026-12-09 由老板拍板关闭（依据见 §8），本单无未决事项** |

## 1. 提交与远端一致性

- `git ls-remote origin HEAD` → `74a8357236638d2c29cbef8b8b944bc71062f086`
- 本地 `git rev-parse HEAD` → 同上，一致。
- 提交链：`9de7a01`(domain 抽取+28 用例) → `8ec4867`(产物迁出) → `e224895`(回执) → `6d2d67a`(依赖锁) → `74a8357`(结构树)。

## 2. 四条命令亲自取证

| 命令 | 结果 | 关键输出 |
| --- | --- | --- |
| `verify.bat` | **GREEN，exit 0** | S1–S10 全 PASS，FAIL 0 / WARN 0 |
| `test.bat` | **exit 0** | `Test Files 3 passed`、`Tests 28 passed`，938 ms，三文件 `filter/favorites/schema` |
| `build.bat` | **exit 0** | assets→tsc→vite→verify 全链；vite `1672 modules`、11.89 s；产物 `index.html 0.71 kB`、`index-*.css 20.60 kB`、`data-vendor 106.01 kB`、`index-*.js 296.75 kB`；verify 四条断言全过 |
| `tree.bat` | 重写成功 | 指纹与磁盘一致，S8 PASS |

## 3. R3 根目录核对（逐项）

根目录文件实测 **恰好 7 个**，与回执一致：

`.gitignore`、`index.html`、`package-lock.json`、`package.json`、`README.md`、`tsconfig.json`、`vite.config.ts`

失效项回读均为 `False`：`.dev.log`、`.dev.err`、`.shot-1024.png`、`.shot-drawer.png`、`.smoke-list.png`、`.smoke-fail.png`、`scripts\diag.mjs`、`scripts\diag2.mjs`、`scripts\shot-light.mjs`。

## 4. 反例 A/B 独立复现（自造证据，不采信回执截图）

做法：`git worktree add --detach 74a8357` 建独立检出，`node_modules`、`public\img` 用 junction 接入，`dist` 从主工作区复制；**主工作区一行未动**，验证后 worktree 已删除。

**反例 A（license 门禁）**：自造 3 条 manifest —— ① 无 `license` ② `licensed` 缺 `licenseRef` ③ `cc-by` 缺 `sourceUrl/author`。
实测 `node scripts/assets-build.mjs` → **exit 1**，逐条点名：
```
- manifests/assets.json[0] (TEST-NO-LICENSE) 缺 license（拒绝"先放进去再说"）
- manifests/assets.json[1] (TEST-LICENSED) licensed 缺 licenseRef
- manifests/assets.json[2] (TEST-CCBY) cc-by 缺 sourceUrl 或 author
```
第三条比回执自述多拦一种情形，门禁比回执描述更严，判定**通过**。

**反例 B（外链门禁）**：在 worktree 的 `dist\index.html` 注入 `https://pwimg.0vo.pro/x.webp`。
实测 `node scripts/verify.mjs` → **exit 1**：`产物含原站外链 1 处：dist\index.html → pwimg.0vo.pro`；还原后复跑 exit 0，判定**通过**。

## 5. 素材真实性核查（防"偷图"）

- `scripts/assets-build.mjs` 全文**无任何网络请求**（无 `fetch`、无 http 客户端、无 `pwimg`/`0vo.pro` 出现），图片只可能来自 `assets/source/` 或脚本生成。
- `public\img` 实测 3,390 个 webp（1,695 主图 + 1,695 缩略），共 35.4 MB；最大 18.5 KB、最小 6.0 KB，符合脚本生成的占位特征。
- `git check-ignore` 确认 `public\img/` 被忽略，构建产物不入库。

## 6. 观察项（不阻断，不关闭本单）

| 编号 | 观察 | 处置建议 |
| --- | --- | --- |
| O1 | 1,695 张卡图**目前全是占位**（manifest 0 条） | 交付前必须补老板自有素材，否则客户看到的是色块图库；属产品待办 |
| O2 | `scripts\monitor.bat` / `monitor.ps1` 是新增的双终端只读监测脚本，**未登记进 `scripts\README.md`** | 违反"新增脚本必须进命令表"，下一轮补登记 |
| O3 | `docs\STRUCTURE.md` 带生成时间戳，每次重跑必产生一行 diff | 建议改成"仅指纹变化时才写时间"，避免工作区长期脏 |
| O4 | `tests\domain\filter.test.ts` 的"按分类排序"用例先硬编码 multiset 再 `localeCompare` 排序后比对，属半循环断言 | 建议改成断言明确的期望顺序序列 |

## 7. 复核判定

- **R1（S9 domain 测试）**：通过。`src/domain/filter.ts`、`favorites.ts` 为纯函数（不依赖 React/localStorage/window），Doxygen 注释在位；28 条用例断言具体，覆盖分类单/多选、关键词命中字段、大小写空格、收藏幂等、入参不可变、schema 拒绝路径。
- **R2（S10 assets:build/verify）**：通过。文档承诺的两个命令已注册，`build` 串成 `assets:build → tsc → vite → verify`；两个反例均被我独立复现；比回执多拦一种 license 缺字段情形。
- **R3（产物迁出）**：通过。根目录 7 个文件；一次性脚本已删；命令输出落 `scripts\.cache\logs\`（`test-20261209-214952.log`、`build-20261209-215003.log` 实存）。
- **D1**：**已关闭**（2026-12-09 老板拍板）。依据两条：① 原站文案归老板本人所有；② 本项目仅作本地测试用途。`public\data\poses.json` 与 `costumes.json` 未改动（哈希仍为 `2383BF449FA8` / `2CEE954FB700`），按老板指示保持原样不动。关闭记录见 §8，正文中的未决标注已移除。

## 8. D1 关闭记录

| 项 | 内容 |
| --- | --- |
| 关闭时间 | 2026-12-09 22:12 |
| 决策人 | 老板（项目所有人） |
| 关闭依据 | ① 原站文案版权归老板本人所有；② 本项目定位为本地测试用途，不对外商业交付 |
| 执行约束 | `public\data\poses.json`、`costumes.json` **保持原样不动**，不改写、不收窄、不删除 |
| 复核取证 | 关闭前后两次哈希一致：`poses 2383BF449FA8` / `costumes 2CEE954FB700` |
| 连带动作 | 复核结论正文标注已移除；REVIEW-LOG 以追加式条目记录关闭，历史条目按日志追加原则不回溯删改；整改单 `REMEDIATION-2026-12-09-01.md` 作为历史签发件保留原文不改，本文件为最终状态口径 |
| 后续触发条件 | 若项目从本地测试转为对外交付，本条需重新评估并另行签发审查单 |
