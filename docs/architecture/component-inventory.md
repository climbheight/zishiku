# 组件清单（核心三块：姿势库 / 服装库 / 详情筛选）

对应原站 id/class 一一列出，右侧是复刻工程的组件落点（`src/features/**`）。React 19 + TS，UI 基件走 shadcn/Radix，业务组件自研。

## 1. 顶栏与栏目切换

| 原站 | 复刻组件 | 职责 / 状态 |
|---|---|---|
| `header#top`（`brand` `nav-trigger` `languageMenu` `themeMenu` `favTools` `personalMenu` `credits`） | `AppHeader` | 品牌、语言下拉、主题切换、收藏入口、账号菜单；`theme ∈ light/dark`、`locale ∈ zh/en` |
| `nav.tabs`（`nav-count`） | `CategoryTabs` | 11 个栏目 + 每栏计数徽标；当前栏目 `active`，支持横向滚动与吸顶 |
| `section#bar`（`search` `q` `sort` `count` `rand` `fBtn` `filters`） | `ToolBar` | 搜索框、排序下拉、结果计数、随机跳转、收藏筛选开关 |
| `div#filters`（`chips` `chip`） | `FilterChips` | 分类 chips，激活态写 `--cat-color` 同色描边 |

排序项（由 `#sort` 下拉推导）：默认编号、分类、热度/收藏，具体枚举需运行时核对（记为待确认）。

## 2. 卡片网格

| 原站 | 复刻组件 | 说明 |
|---|---|---|
| `main#grid` | `CardGrid` | `repeat(auto-fill, minmax(232px,1fr))`、`gap 28px 16px`；必须接虚拟滚动（服装 1,407 条） |
| `.card`（`mark` `r` `r3` `pick-more` `tag` `tags`） | `CatalogCard` | 封面图 + 编号角标 + 标题 + 分类标签 + 角度缩略；hover 抬升走 `--out` 曲线 |
| `.skel0` | `CardSkeleton` | 首屏骨架，避免大 JSON 解析期白屏 |
| `#empty` / `#emptyGo` | `EmptyState` | 空结果与「去浏览全部」动作 |

姿势卡片特有：5 个角度小点（正面/俯拍/仰拍/侧面/斜侧），来自 `angles[].t` 缩略图。
服装卡片特有：`ti` 短标题 + `kw` 关键词行 + `zh/en` 双语描述。

## 3. 详情抽屉

| 原站 | 复刻组件 | 说明 |
|---|---|---|
| `div#drawerBg` + 抽屉容器 | `DetailDrawer` | 右侧滑出，`aria-modal`，遮罩点击关闭，Esc 关闭 |
| 大图 + 角度切换 | `AngleViewer` | 图集切换 `t/i/o` 三档（缩略/中图/原图 png），键盘 ←/→ |
| 文案区 | `PromptBlock` | 中/英双段 + 复制按钮（`copyRefs`、`trayCopyZh/En`） |
| 收藏 / 加入托盘 | `FavToggle`、`AddToTray` | 收藏状态、托盘加入与计数 |

## 4. 通用基件（shadcn/Radix 承担）

`Dialog`（`#pk`/`#cfg`/`#recipeBox`）、`Command`（`#cmdPal`）、`Tabs`、`Select`（`#sort`）、`Tooltip`、`Toast`（`#toast`）、`ScrollArea`。图标统一 Lucide。

## 5. 交互态清单（验收要断言）

- 四态：初始 / 加载中（骨架）/ 有数据 / 空结果
- 竞态：快速切换栏目与搜索词时，旧请求结果不得覆盖新结果
- 表单：搜索输入防抖、清空、回车提交
- 路由：`?t=costume&q=...` 与 `#pose` 两种入口都要能落到正确栏目与筛选
- 键盘：`/` 唤起搜索、`Esc` 关层、`←/→` 切角度

## 6. 明确不做（本轮）

`#studio`、`#canvas`、`#histSec`、`#cfg` 的真实逻辑，生图服务商、画板导出、ZIP 下载。入口保留按钮，点击走「未实现」占位提示，避免假装可用。
