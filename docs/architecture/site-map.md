# 站点结构图与模块职责（PoseWear 逆向）

> 证据来源：`reference/site-capture/`（HTML/CSS/17 个 JS/12 个 JSON）。本文只记录**观察到的事实**与据此推导的结构，推断项标注「推断」。

## 1. 页面骨架（来自 index.html 的 id 与顺序）

```mermaid
flowchart TD
  A[header#top 顶栏<br/>品牌 / 语言 / 主题 / 收藏 / 个人菜单] --> B[nav.tabs 栏目切换]
  B --> C[section#bar 工具条<br/>搜索 / 排序 / 计数 / 视图]
  C --> D[div#filters 筛选栏<br/>分类 chips]
  D --> E[main#grid 卡片网格<br/>auto-fill minmax 232px]
  E --> F[section#studio 试穿台<br/>5 步 + 左素材栏 + 中画布 + 右参数]
  F --> G[div#pk 素材选择弹层]
  F --> H[div#cfg 服务商/模型配置弹层]
  E --> I[div#workspaceDock 悬浮工作台]
  I --> J[aside#tray 素材托盘]
  J --> K[div#drawerBg 详情抽屉遮罩]
  E --> L[section#histSec 生成记录]
  E --> M[div#sketch 速写练习]
  E --> N[div#recipeBox 配方]
  E --> O[div#cmdPal 命令面板]
```

DOM 事实：顶层依次是 `header#top` → `nav.tabs` → `section#bar` → `div#filters` → `main#grid` → `section#studio` → 各类弹层（`#pk`/`#cfg`/`#tray`/`#drawerBg`/`#toast`/`#histSec`/`#sketch`/`#recipeBox`/`#cmdPal`），除 `#grid` 外默认 `hidden`，按需切换。

## 2. 栏目 → 数据源映射

| 栏目 | 数据文件 | 条数 | 关键字段 |
|---|---|---|---|
| 姿势 | `poses.json` | 288 条 / 80 个编号 / 24 类 / 4 条线 | `no,cat,line,angles[5]` |
| 服装 | `costumes.json` | 1,407 条 / 8 类 | `id,cat,kw,zh,en,ti` |
| 动画服装 | `anime.json` | 1,760 条 | `id,cat,kw,ti` |
| 人像 | `portraits.json` | 1,499 条 | `sec,len,st,rk,rc,w,h` |
| 表情 | `expressions.json` | 95 条 | `emo,int,code` |
| 发型 | `hair.json` | 122 条 | `ext` |
| 历代服饰 | `dynasties.json` | 57 条 | `era,gender` |
| 场景 | `scenes.json` | 64 条 | `light` |
| 光影 | `lights.json` | 50 条 | `setting` |
| 道具 | `props.json` | 32 条 | `cat` |
| 家具 | `furniture.json` | 41 条 | `dims` |
| 深度姿势 | `depths.json` | 1 个 pack + items | `pack,items` |

站内文案自称「98 组姿势 / 1,068 套服装」，与 JSON 实测条数（288 / 1,407）不一致；以 JSON 为准，文案差异记入 `docs/business/information-architecture.md` 的待确认项。

## 3. 模块职责（按文件名 + 代码内引用推导）

| 模块 | 职责 | 依赖 |
|---|---|---|
| `theme` | `data-theme` 切换、`localStorage.theme` | — |
| `i18n` | 中英词条与 `data-lang` 切换 | `localStorage.pwUiLocale` |
| `catalog` | 12 个 JSON 的并发加载 + 索引 | `app` 调用 |
| `references` | 角度/参考位定义（正面/俯拍/仰拍/侧面/斜侧） | `catalog` |
| `palette` | 分类色板，写 CSS 变量 `--cat-color` | — |
| `app` | 栏目装配、卡片渲染、筛选、排序、详情抽屉 | 上述全部 |
| `extras` | 表情/发型/历代/场景/光影/道具/家具七个栏目 | `catalog` |
| `command-palette` | `#cmdPal` 命令面板（键盘唤起） | `app` |
| `compare` | 左右对比视图 | `references` |
| `zip` / `board-export` | 批量打包与画板导出 | 素材选择 |
| `sketch` | 速写计时练习（`#sketch`，帧播放） | — |
| `recipes` | 提示词配方存取（`#recipeBox`） | — |
| `history` | 生成记录（`#histSec`，`metadata.json`） | 存储层未定位 |
| `image-providers` | 生图服务商/模型/密钥配置（`#cfg`、`reply.json`） | 外部 API（本次不复刻） |
| `canvas` | 无限画布（平移/缩放/连线/输出节点） | `studio` |
| `studio` | 试穿台 5 步流程 + 生成队列 | `canvas`、`image-providers` |

## 4. 核心三块（本轮范围）的边界

1. **姿势库**：`#top` + `nav.tabs` + `#bar` + `#filters` + `#grid` + 详情抽屉，数据源 `poses.json`
2. **服装库**：同一套外壳，数据源 `costumes.json`，卡片为单图 + 中英描述 + 关键词
3. **详情/筛选**：分类 chips、搜索、排序、收藏、抽屉内多角度切换与文案复制

`studio` / `canvas` / `history` / `image-providers` 属后续阶段，本轮只保留入口占位，不做功能。
