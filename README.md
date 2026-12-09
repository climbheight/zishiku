# 字食库（zishiku）

对标 `https://posewear.pages.dev/`（衣姿 PoseWear）的姿势 / 服装参考图库复刻：卡片网格、分类筛选、搜索、详情抽屉、收藏与托盘的纯前端实现。当前交付范围：**姿势库 + 服装库 + 详情与筛选**。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 前端框架 | React 19 + TypeScript |
| 构建 | Vite 7（`@vitejs/plugin-react`） |
| 样式 | Tailwind CSS 4（`@tailwindcss/vite`）+ CSS 变量令牌 |
| 组件 | Radix UI（Dialog / Slot）+ 本地 `components/ui` + Lucide 图标 |
| 状态 | Zustand 5（`persist` 键 `zsk.ui`） |
| 数据校验 | Zod 3 |
| 虚拟滚动 | TanStack Virtual（行虚拟化） |
| 测试 | Vitest + jsdom（单测）；Playwright-core + 系统 Chrome headless（UI 冒烟） |

## 本地运行

```powershell
npm install            # 依赖装在项目内，不落 C 盘
npm run dev            # 开发服务器（默认 5173，被占则顺延）
npm run assets:download  # 抓原站 o/t 两档图到 assets/source（本地开发用，不入库）；-- --limit 10 可小批量
npm run assets:manifest # 按 assets/source 实存文件生成 manifest（license=owner + ownerRef）
npm run release:gate   # 对外发布前的授权复核门禁（当前未批准，按设计 exit 1）
npm run assets:build   # 按 manifests/assets.json 的 license 门槛产出 public/img（webp + 缩略 + 占位）
npm run build          # assets:build → tsc --noEmit → vite build → verify → dist/
npm run preview        # 预览生产包
npm run verify         # 交付断言：dist 无原站外链 / 卡图覆盖 / 缩略图 / 尺寸比例
npm run validate:data  # 数据契约校验（条数/唯一键/图片字段）
npm run test           # domain 纯逻辑单测（vitest）
npm run smoke          # UI 交互冒烟（先 npm run dev，默认打 http://localhost:5177/）
```

`smoke` 使用系统 Chrome（`C:\Program Files\Google\Chrome\Application\chrome.exe`）headless，不额外下载 Chromium；仅断言 DOM 与状态，截图只用于版式核对。

## 目录导航

| 目录 | 用途 |
| --- | --- |
| `src/app/` | 应用装配：只做组合，不放业务判断 |
| `src/features/catalog/` | service（分组/筛选/排序）、`useCatalog`、卡片、网格、详情抽屉 |
| `src/features/shell/` | 顶栏、栏目 tabs、工具条、分类 chips |
| `src/components/ui/` | 通用原子组件（不含业务） |
| `src/domain/` | zod 契约与领域类型（纯逻辑，可单测） |
| `src/lib/repository/` | 取数 + 校验 + 内存缓存 |
| `src/stores/` | UI 状态（主题、收藏、托盘、排序） |
| `src/styles/` | 设计令牌与全局样式 |
| `public/data/` | 运行时数据（`poses.json` 288 行 → 288 张卡，`costumes.json` 1,407 条） |
| `docs/` | 需求、架构、接口、数据模型与验证记录 |
| `scripts/` | 工具链：`download-assets.mjs`、`assets-build.mjs`、`verify.mjs`、`validate-data.mjs`、`smoke.mjs`、`shots.mjs`（命令表见 `scripts/README.md`） |
| `reference/` | **逆向证据，只读，不进交付包** |

## 数据与版权边界

- `public/data/*.json` 为结构化条目数据（字段契约见 `docs/api/data-contract.md`），文案归老板所有，不再改写。
- 原站图片只留在 `assets/source`（本地开发缓存，已 gitignore）：列表读 `thumbs` 的 webp 缩略，详情读 `raw` 的 PNG 原图。
- 构建产物不引用原站外链：`public/img` 由 `assets:build` 产出（当前无 license 归类的图先落占位），`verify` 仍会拦 `pwimg.0vo.pro`。
- 不做内容分级（老板 2026-12-09 决策）：全量可见，分类只作筛选维度；如需收敛，在数据层加白名单裁剪，不改组件。

## 已知边界

- 构建产物用正式图：`manifests/assets.json` 2,846 条按 `license: owner` + `ownerRef` 归类，`public/img` 5,692 个 webp（63 MB，不入库）。
- 对外交付 / 上线 / 开放注册前必须跑 `npm run release:gate`：`manifests/authorization.json` 需补齐期限并置 `releaseApproved: true`，未过门禁不得出交付包。
- 姿势粒度：288 张单卡（一行一卡），卡内 5 角度可切换；暂不按 `no` 聚合（无图源时聚合无视觉增益）。
- 原站导出、对比、无限画布等模块不在本轮范围（tabs 中标灰）。

## 文档索引

- 需求与范围：`docs/business/prd.md`、`docs/business/user-flow.md`、`docs/business/information-architecture.md`
- 架构：`docs/architecture/site-map.md`、`component-inventory.md`、`design-tokens.md`、`asset-pipeline.md`、`technical-report.md`
- 实现与验证：`docs/architecture/verification.md`
- 接口：`docs/api/data-contract.md`；数据模型：`docs/db/local-data-model.md`
