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

1. **姿势按 `no` 聚合**：80 组成卡，组内 5 角度同屏切换。理由：原站文案按「组」计数，且同编号角度图是同一动作的不同视角，拆成 288 张会割裂语义。
2. **内容分级默认收紧**：数据层构建期派生 `rating: general | sensitive`（按压势/服装分类映射），前端默认只显示 general，sensitive 需显式开关 + 确认层。理由：交付客户时全量暴露成人向分类属合规风险。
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
| P5 收口 | 分级开关、占位管线、性能达标 | 指标表全绿 |

## 9. 变更记录

- 2026-12-09：确立技术路线、分层与范围；记录 REA CLI 版本约束与两处 unknown。
