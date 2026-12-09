# 字食库（zishiku）

对标站点 `https://posewear.pages.dev/`（衣姿 PoseWear）的**姿势 / 服装参考图库**复刻工程：卡片网格、分类筛选、搜索、详情抽屉、收藏与托盘的本地化实现。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 前端框架 | React 19 + TypeScript 5.6 |
| 构建 | Vite 7（`@vitejs/plugin-react`） |
| 样式 | Tailwind CSS 4（`@tailwindcss/vite`）+ CSS 变量令牌 |
| 组件 | Radix UI（Dialog / Slot）+ 本地 `components/ui`（shadcn 风格）+ Lucide 图标 |
| 状态 | Zustand 5 |
| 数据校验 | Zod 3 |
| 虚拟滚动 | TanStack Virtual |
| 测试 | Vitest 2 + Testing Library + jsdom |

## 本地运行

```bat
scripts\dev.bat        :: 开发服务器
scripts\build.bat      :: 类型检查 + 生产构建（输出 dist\）
scripts\test.bat       :: 单元测试
```

首次需先装依赖：`npm install`（依赖装在项目内，不落 C 盘）。

## 目录导航

| 目录 | 用途 |
| --- | --- |
| `src/app/` | 应用装配：路由、主题、i18n 初始化、全局布局 |
| `src/features/` | 按业务切分的功能模块（`catalog/` 图库、shell/ 外框） |
| `src/components/ui/` | 通用原子组件（第三方向导，不承载业务） |
| `src/domain/` | 领域模型与 schema（纯逻辑，可单测） |
| `src/lib/repository/` | 数据访问层：读取 `public/data/*.json` 并校验 |
| `src/stores/` | UI 状态（筛选、收藏、抽屉开合） |
| `src/styles/` | 设计令牌与全局样式 |
| `public/data/` | 运行时数据（姿势、服装 JSON） |
| `docs/` | 需求、架构、接口、数据模型、审查标准与流水 |
| `scripts/` | 可复用命令（tree / verify / review / dev / build / test / git） |
| `tests/` | 与 `src` 镜像的测试 |
| `reference/` | **逆向证据，只读，不进交付包** |

完整目录树见 `docs/STRUCTURE.md`（由 `scripts\tree.bat` 生成，勿手改）。

## 数据与版权边界

- `public/data/*.json` 为结构化条目数据（姿势 288 条、服装 1407 条），用于本地复刻的字段契约，见 `docs/api/data-contract.md`。
- 原站的图片资源（`https://pwimg.0vo.pro`）**一律不搬运**；`reference/site-capture/` 只作证据留档，不参与构建，也不得被 `src`、`public` 引用。
- 交付前必须按 `docs/business/information-architecture.md` 第 6 节做内容分级，默认只展示 `general`。

## 文档索引

- 需求与范围：`docs/business/prd.md`、`docs/business/user-flow.md`、`docs/business/information-architecture.md`
- 架构：`docs/architecture/site-map.md`、`component-inventory.md`、`design-tokens.md`、`asset-pipeline.md`、`technical-report.md`
- 接口：`docs/api/data-contract.md`；数据模型：`docs/db/local-data-model.md`
- 审查：`docs/REVIEW-STANDARD.md`（标准）、`docs/reviews/REVIEW-LOG.md`（流水）
