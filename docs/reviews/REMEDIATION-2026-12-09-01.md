# 整改单 ZSK-2026-12-09-01

| 项 | 内容 |
| --- | --- |
| 签发 | 审查监工（独立审查角色，不代写代码） |
| 接收 | 构建方（当前队列完成后由老板统一移交） |
| 签发时间 | 2026-12-09 21:05 |
| 状态 | **待移交**（未派工、未执行） |
| 依据 | `docs/REVIEW-STANDARD.md`（S1–S10 + 工程交付条目第 3、4、5、7、12 条） |
| 证据来源 | 2026-12-09 21:00–21:03 三轮 `scripts\verify.bat` / `build.bat` / `test.bat` 实测输出 |

## 0. 摘要

| 编号 | 事项 | 灯 | 优先级 | 验收命令 |
| --- | --- | --- | --- | --- |
| R1 | 补 `domain` 层测试基座（S9） | 黄 | P1 | `scripts\test.bat` + `scripts\verify.bat` |
| R2 | 补 `assets:build` / `verify` 两个脚本（S10） | 红 | P0 | `scripts\build.bat` + `scripts\verify.bat` |
| R3 | 运行期日志迁出工程根目录 | 黄 | P2 | `git status` + 根目录文件清单 |
| D1 | `poses/costumes` 数据版权风险 | — | **待老板决策，禁止擅自执行** | 无（决策前不改 JSON） |

P0 = 阻断商业交付，当天闭环；P1 = 本阶段收口前完成；P2 = 下一轮复审前完成。

---

## R1 补 `domain` 层测试基座（S9 黄）

**现状证据**
- `tests\` 下 0 个文件；`npm run test`（vitest run）输出 `No test files found, exiting with code 1`。
- `src\domain\schema.ts` 已存在但无任何用例；筛选、排序、分组这类纯逻辑目前散在 `src\features\catalog\useCatalog.ts` 与 `src\stores\ui.ts` 里，无法独立断言。

**整改要求**
1. 把筛选、排序、收藏判定的**纯计算**部分从 hook / store 抽成 `src/domain/` 下的纯函数（不依赖 React、不读 localStorage、不碰 `window`），hook 与 store 只做调用与状态承载。
2. 在 `tests\domain\` 下与源码镜像建用例，至少覆盖：
   - `schema` 对缺字段、类型错误、越界取值的拒绝行为（含姿势 `angles[5]` 与分类枚举）；
   - 分类筛选 + 关键词搜索 + 排序三者的组合结果；
   - 收藏增删与幂等（同一 id 重复加入不出重复项）。
3. 每个用例名必须能读出断言对象，不允许 `it('works')` 这类空名。

**验收标准**
- `scripts\test.bat` 退出码 0，`tests\domain\` 用例数 ≥ 10。
- `scripts\verify.bat` 的 S9 转 PASS。
- 测试全程不依赖真实数据文件以外的东西；如读 `public\data`，必须走 `lib\repository` 的同一入口，不另造读取路径。

**边界**：只加测试与必要的纯函数抽取，不改 UI 行为、不改数据契约。

---

## R2 补 `assets:build` 与 `verify` 两个脚本（S10 红）

**现状证据**
- `docs\architecture\asset-pipeline.md` 明确写了 `npm run assets:build`（第 3、5 节）与 `npm run verify`（第 5 节）。
- `package.json` 的 `scripts` 只有 `dev / build / preview / test / validate:data`，上述两个命令**不存在**；文档承诺的能力没有落地。

**整改要求**
1. `scripts\assets-build.mjs`，落地文档第 2 节的硬门槛：
   - 读 `manifests\assets.json`，每条必须有 `license`，取值只允许 `self / licensed / cc0 / cc-by`；`licensed` 必须带 `licenseRef`，`cc0/cc-by` 必须带 `sourceUrl + author`；
   - 缺 `license` 或字段不全 → **构建失败并逐个列出文件名**，不许"先放进去再说"；
   - 产出 `public\img\<id>_<angle>.webp` 与缩略图，缺图由脚本按分类色生成占位（文档第 4 节：渐变底 + 编号 + 角度角标 + 4:5/3:4 裁切）。
2. `scripts\verify.mjs`，落地第 3、5 节的断言：
   - 构建产物中**不存在** `pwimg.0vo.pro`、`charadb-2fi.pages.dev` 外链，命中即失败；
   - 缺图率、尺寸比例、`id` 与数据条目对得上，三项都要有明确阈值与失败信息。
3. 在 `package.json` 注册 `"assets:build"` 与 `"verify"`，并在 `build` 流程里按文档顺序串起来（`assets:build → tsc --noEmit && vite build → verify`）。

**验收标准**
- `scripts\verify.bat` 的 S10 转 PASS（自动比对文档提到的 npm 命令 vs `package.json`）。
- 反例测试必须做：故意放一张无 `license` 的图 → `assets:build` 非 0 退出且打印文件名；故意塞一条 `pwimg.0vo.pro` 外链 → `verify` 非 0 退出。
- 正例：干净数据跑 `assets:build` + `verify` 全绿，`dist\` 内 grep 不到原站域名。

**边界**：不改 `docs\architecture\asset-pipeline.md` 的规则本身；如果实现认为规则需要调整，先提变更说明，不自行放宽门槛。

---

## R3 运行期日志迁出工程根目录（黄）

**现状证据**
- 根目录出现 `.dev.log`（54 B）、`.dev.err`（341 B），与 `index.html`、`package.json` 混放。
- 已在 `.gitignore` 追加 `*.log`、`*.err`、`.dev.*`、`*.tmp`，因此不会入库，但**文件位置**仍不符合"工程文件夹不许杂乱"。

**整改要求**
1. 删除根目录 `.dev.log`、`.dev.err`（删除后必须回读确认不存在）。
2. `dev.bat` / `build.bat` / `test.bat` 的输出统一重定向到 `scripts\.cache\logs\<命令>-<yyyyMMdd-HHmm>.log`；`.cache\` 已在 gitignore 内。
3. 保留 `.gitignore` 里的兜底规则，作为防回归的网。

**验收标准**
- 根目录文件清单只剩：`README.md`、`.gitignore`、`index.html`、`package.json`、`package-lock.json`、`tsconfig.json`、`vite.config.ts`。
- `git status --porcelain` 干净（除构建方正在改的内容外无新增垃圾文件）。

**观察项（2026-12-09 21:06 复查时发现，并入本条一起收口，不另开单）**
- 根目录已新增运行期产物：`.diag.png`、`.shot-1024.png`、`.shot-drawer.png`、`.smoke-list.png`、`.smoke-fail.png`，以及 `scripts\diag.mjs`、`scripts\diag2.mjs`、`scripts\shots.mjs`。
- 要求：截图与诊断脚本的产物一律落 `scripts\.cache\`；一次性的 `diag*.mjs` 用完删除，仍需要保留的必须进 `scripts\README.md` 命令表，否则视同垃圾文件。
- 这些是构建方在途文件，本轮不动，等移交时一并处理。

---

## D1 `poses/costumes` 数据版权风险（**待老板决策，禁止擅自执行**）

**事实（已核对，非推断）**
- `public\data\poses.json` 与 `reference\site-capture\assets\poses.2383bf449f.json` 的 SHA256 前 12 位一致（`2383BF449FA8`）；`costumes.json` 同理（`2CEE954FB700`）。
- 两份数据分别含 288 条姿势、1,407 条服装，条目里的 `zh` / `en` 提示词文案为原站文本。
- 图片未搬运这一条守住了（`asset-pipeline.md` §2 已定义为硬规则）；风险只落在**文案数据**。

**风险描述**
- 逐字节照搬原站的提示词文案，属于对原站文本内容的直接使用；客户交付场景下需要能说清来源与授权，否则是一条真实的法律敞口，不只是"技术细节"。

**三个可选路径（供老板拍板，选一个执行）**

| 选项 | 做法 | 代价 | 适用 |
| --- | --- | --- | --- |
| A 改写 | 保留结构与分类，逐条重写 `zh/en` 文案（可用同一批字段生成新表述） | 1,695 条文案工作量，需人工复核语义 | 要干净交付、且不依赖原站文案 |
| B 索权 | 保留原样，交付前取得原站书面许可或书面免责答复 | 取决于对方是否回复 | 已能联系原站/客户接受来源说明 |
| C 收窄 | 只保留 id / 分类 / 角度等结构性字段，文案留空由运营填 | 演示期卡片无文案，体验下降 | 先把工程跑通，文案后置 |

**决策前红线**
- 任何人不得擅自改写 `public\data\*.json`（改数据会连带打断 `validate:data`、`S6` 证据核对与已完成的字段契约）。
- 决策落地时按"数据契约变更"处理：同步 `docs\api\data-contract.md`、`docs\db\local-data-model.md`，再跑 `npm run validate:data`。

**需要老板明确的两点**：① 选 A/B/C 哪条；② 若选 A，文案由构建方生成还是老板自己给口径。

---

## 移交与复核

1. 构建方当前队列跑完后，由老板统一把本单移交过去；移交前本单不派工。
2. 构建方完成后回执：逐条写"改了什么文件、怎么验证的、结果"。
3. 复核由审查监工执行，只用命令取证、不代改代码：
   - `scripts\verify.bat`（S9/S10 是否转绿）
   - `scripts\test.bat`（用例数与退出码）
   - `scripts\build.bat`（构建能否复现）
   - `scripts\tree.bat`（结构变化后刷新结构树）
4. 验收结果逐条追加到 `docs\reviews\REVIEW-LOG.md`；D1 未决期间，交付结论一律标注"存在未决版权项"。
