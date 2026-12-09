# 技术报告：衣姿 PoseWear 逆向复刻

- 版本：v0.1（2026-12-09）
- 作者：工程侧（复刻项目）
- 状态：P0/P1 完成，待进入 P2 骨架
- 关联文档：`docs/architecture/site-map.md`、`design-tokens.md`、`component-inventory.md`、`asset-pipeline.md`、`docs/api/data-contract.md`、`docs/db/local-data-model.md`、`docs/business/prd.md`、`docs/business/user-flow.md`

## 1. 结论摘要

参考站是无框架的原生静态站：17 个顺序执行的 `<script>`、1 个 160,934 B 手写 CSS、12 个预生成 JSON、零后端接口、零 sourcemap。复刻采用 **React 19 + Vite 7 + TS 5 + Tailwind 4 + shadcn/Radix + Lucide** 的真工程路线，视觉 token 从原站 CSS 逐项提取对齐，数据按原契约用 zod 校验，交互按骨架页逐块重建。

本轮范围锁定「姿势库 + 服装库 + 详情/筛选」，其余栏目与试穿台/画布只留入口。

## 2. 逆向方法与证据链

| 手段 | 产出 | 结论 |
|---|---|---|
| HTTP 直取 | `reference/site-capture/`：1 HTML（72,786 B）+ 17 JS + 1 CSS + 13 JSON | 站点无构建产物特征，确认原生实现 |
| CSS 解析 | `design-tokens.md` | 颜色/圆角/字号/断点/网格全部可复现 |
| JSON 结构分析 | `data-contract.md` | 字段名、条数、图片路径约定全部明确 |
| DOM 结构解析 | `site-map.md` | 顶层 15 个区块与隐藏弹层顺序确定 |
| REA CLI 可行性 | `rea 7.0.0` 需 Node ≥22.23.4，本机用 `E:\apps\node24\node-v24.23.0-win-x64\node.exe` 跑通 | 运行时证据（CDP）为可选项，本次未依赖 |

未取得：`metadata.json`、`reply.json`（运行时生成或接口返回）；收藏存储位置（静态代码无对应键）。两项均记为 unknown，不据此推断。

## 3. 技术选型与理由

| 层 | 选型 | 理由 | 备选与否决原因 |
|---|---|---|---|
| 构建 | Vite 7 | 冷启动快、纯静态产物、对 Tailwind 4 一等支持 | 否决 Next.js：本站无 SSR/路由服务端需求，静态站更合适 |
| 框架 | React 19 + TS 5 strict | 老板既定偏好；类型约束能兜住 12 套异构数据集 | 否决 Vue：与既定偏好不符 |
| 样式 | Tailwind 4 + 手写 CSS 层 | token 直接映射 `@theme`，画布/动画用少量手写 CSS | 否决纯 CSS-in-JS：与对齐原站 CSS 变量的目标冲突 |
| 组件 | shadcn/Radix（按需引入） | 只借无障碍与弹层行为，视觉自绘，避免与库打架 | 否决整包 UI 库：本页信息密度高，定制成本反而更高 |
| 图标 | Lucide | 既定偏好，风格与本站线性图标一致 | — |
| 状态 | Zustand + persist | 轻量、按域切片，收藏/托盘/主题各自独立 | 否决 Redux：无跨模块复杂事务 |
| 列表 | TanStack Virtual | 服装 1,407 条必须虚拟滚动，1080p 下首屏只渲染约 40 项 | 否决一次性渲染：首屏解析+布局会卡 |
| 校验 | zod | 契约即代码，构建期与运行期双校验 | 否决手写校验：12 套 schema 维护成本高 |
| 测试 | Vitest + RTL + Playwright | 单测覆盖 repository/service，e2e 断言 DOM/状态 | 截图仅用于版式比对，不作交互结论 |

## 4. 架构分层

```mermaid
flowchart TD
  UI[features/* 页面与业务组件] --> SVC[services/* 用例编排]
  SVC --> REPO[lib/repository/* 数据访问]
  REPO --> DOM[domain/* zod schema 与实体]
  REPO --> DATA[(public/data/*.json)]
  UI --> UIKIT[components/ui/* shadcn 基件]
  UI --> STORE[stores/* zustand]
  STORE --> LS[(localStorage)]
```

硬约束：页面组件不直接 `fetch`，不直接读 `localStorage`；数据只经 repository → service 进入视图。对应老板「业务逻辑不进路由组件」的口径。

## 5. 关键设计决定

1. **姿势按「一行一卡」出 288 张**（2026-12-09 老板决策调整）：数据里 288 行 = 80 个 `no` × 2–4 条 `line`，每条 `line` 带 5 个角度。曾按 `no` 聚合成 80 组（组内跨 line 切换），但在没有可授权的图源时，聚合只把 20 个角度摊成 20 个文字 chip，视觉上不产生任何信息增益。因此改为 288 张单卡，卡内保留该 line 的 5 个角度并可在抽屉里逐角度切换；数据结构（`angles[]` + `key = no-line`）保留，接真图后可一键切回按 `no` 聚合。
2. **不做内容分级**：（2026-12-09 老板决策）取消 `rating: general | sensitive` 与顶栏分级开关，姿势 288 条、服装 1,407 条默认全量可见，收藏键用 `no-line` 保证 288 行不互相顶掉。
3. **图片默认占位**：卡片在缺图时用分类渐变占位（含编号角标），不依赖第三方 CDN；开发期可用 `VITE_IMG_BASE` 直连原站做版式对照，`build` 断言无外链。
4. **未实现功能显式化**：试穿台/画布/导出入口保留，点击给「后续版本」提示，禁止静默假可用。
5. **i18n 预留不铺全**：i18n 层按 `t(key)` 接口预留，本轮只落地 zh，en 随栏目扩展补。

## 6. 性能与质量目标

| 指标 | 目标 | 测量方式 |
|---|---|---|
| 首屏 | 冷启动 < 1.5 s（本地 dev 预热后），首屏卡片 < 800 ms | `performance.now()` 打点 |
| 大数据集 | 服装 1,407 条滚动不掉帧（≥55 fps） | 虚拟滚动 + `requestAnimationFrame` 采样 |
| 包体 | 主包 < 200 KB（gzip），不含数据 | `vite build` 报告 |
| 数据校验 | 12 份 JSON 全通过 zod，缺图率 0 或全部命中占位 | `npm run verify` |
| 可访问性 | 键盘可达、`aria-modal`、Esc 关层、焦点回收 | Playwright + 手动键盘走查 |

## 7. 风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| 原站图片版权 | 交付侵权 | manifest `license` 硬门槛 + 构建外链断言 + 占位兜底 |
| 成人向内容 | 交付合规风险 | 默认 general + 显式开关 + 确认层 |
| 数据字段语义未验证（`rk/rc`、`st`、`code`） | 后续栏目误用 | 标 unknown，不做推断使用；接入前先运行时核对 |
| 原站无收藏存储证据 | 交互对不齐 | 自研本地收藏，验收按我们自己的规格 |
| Chrome headless 曾崩 | 自动化截图不可靠 | e2e 用 Playwright + 系统 Chrome/Edge 兜底，交互结论只认断言 |

## 8. 阶段计划与验收口径

| 阶段 | 交付 | 验收 |
|---|---|---|
| P0 采集 | 证据包 + 采集索引 | 文件齐、字节数与线上一致 |
| P1 规格 | 6 份 docs | 结构树/契约/token 可落地 |
| P2 骨架 | Vite 工程、token、顶栏/tabs/网格/抽屉骨架 | `npm run build` 通过；骨架页可跑 |
| P3 栏目页 | 姿势库 + 服装库 + 筛选/搜索/排序 | Playwright 覆盖四态/竞态/表单 |
| P4 详情 | 抽屉、角度切换、复制、收藏、托盘 | 键盘可达，状态可断言 |
| P5 收口 | 占位管线、性能达标 | 指标表全绿 |

## 9. 实现落地与验证（2026-12-09，P2–P4 首轮）

**已完成实现**（`src/` 共 20 个文件）：

| 层 | 落地内容 |
|---|---|
| 契约 | `domain/schema.ts`：zod schema（缺失的可选字段用 `.optional().transform(v => v ?? '')` 归一，避免 `z.infer` 与 `z.input` 分叉） |
| 数据访问 | `lib/repository/catalog.ts`：`fetch(cache:'force-cache')` + zod safeParse + `Map` 内存缓存；泛型签名用 `z.output<S>` 而非 `z.ZodType<T>`，否则可选字段会把 T 推成输入类型 |
| 业务 | `features/catalog/service.ts`：`toPoseCards`（288 张，`key = no-line`，保留 5 角度）、`toCostumeCards`（1,407 条）、`applyFilters`（收藏/分类/搜索/排序）、`countByCat`；列表统一为 `CatalogItem = PoseCard | CostumeCard` |
| 状态 | `stores/ui.ts`：`zsk.ui` 只持久化 theme/favorites/tray/sort，`allowSensitive` 故意不持久化 |
| 视图 | 顶栏（主题）、11 栏目 tabs、工具条（搜索防抖 250ms + 排序 + 只看收藏）、分类 chips、行虚拟化网格、右侧详情抽屉（5 角度切换 + 中英提示词复制） |

**验证结果**（可复现）：

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 + 生产构建 | `npm run build` | 通过；1670 模块，`dist` 总计 gzip ≈130 KB（index 97.1 KB + data-vendor 28.1 KB + css 4.6 KB） |
| 数据契约 | `npm run validate:data` | poses 288 行 / 80 组、costumes 1,407 条 / 唯一 id 1,407，缺图 0 |
| UI 交互冒烟 | `npm run smoke`（Playwright-core + 系统 Chrome headless） | **25/25 通过**：姿势总数 288 且全部可见、抽屉开合、5 个角度 chip 切换、复制入口、收藏只写 favorites 不误写 tray、搜索"坐姿"收窄到 32、chips 筛选 29、只看收藏=1、dark 切换、无分级按钮、服装 1407、滚动中段仍有卡片、无运行时报错 |

**首轮修掉的三个真实缺陷**（均由断言发现，非目测）：

1. 网格恒为 1 列：`CardGrid` 在 `loading` 时提前 `return`，测量用的 `ResizeObserver` effect 首帧拿不到 ref，宽度永远是 0。改为容器常驻挂载 + `useLayoutEffect` 先取 `clientWidth`，并在超宽屏按 `min(width, 1680)` 计算可用宽度。
2. 搜索搜不到分类：`textOf` 漏了 `item.cat`（以及服装 `catEn`、线条文案），只能命中标题。补全后"坐姿"命中 11 组。
3. 抽屉视角 chips 一次铺 20 个占 4 行：改为"线条 chip → 角度 chip"两级切换，视觉与点击路径都短一半。

**尚未闭环**：

- 封面仍是分类色占位（`asset-pipeline.md` 的 manifest 管线只有文档、无脚本），接入真图前不能对外称"图库可用"。
- 单元测试目录 `tests/` 尚无用例（当前只有数据校验与 UI 冒烟）。
- 断点仅验证 1440 / 1024 两档；<768 的移动端布局未调。
- `docs/business/prd.md` 第 8 节：姿势粒度（288 单卡）与「不做内容分级」已由老板拍板并落地，仅「先 zh 后 en」仍待确认。

## 10. 变更记录

- 2026-12-09：确立技术路线、分层与范围；记录 REA CLI 版本约束与两处 unknown。
- 2026-12-09：P2–P4 首轮落地，构建/数据/冒烟三项验证通过，补记 3 个已修缺陷与 4 项未闭环。
- 2026-12-09：按老板决策调整——取消内容分级（全量可见），姿势粒度改为 288 张单卡（卡内 5 角度可切换），收藏键改 `no-line`；构建与冒烟（25/25）复跑通过。
