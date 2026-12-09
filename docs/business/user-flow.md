# 用户流程图

本轮只覆盖核心三块。图用 Mermaid，随实现推进同步更新（P3/P4 验收时补交互态细节）。

## 1. 主流程：进站 → 浏览 → 取用

```mermaid
flowchart TD
  S([打开页面]) --> L{读取本地状态}
  L -->|有 theme| T[应用亮/暗主题]
  L -->|无| T2[跟随系统主题]
  T --> T2 --> H[渲染顶栏 + 栏目 tabs]
  H --> C{点击栏目}
  C -->|姿势| P[加载 poses.json → 按 no 聚合成 80 组]
  C -->|服装| K[加载 costumes.json → 1,407 条]
  C -->|其他栏目| X[提示：后续版本]
  P --> G[渲染网格 + 计数组]
  K --> G
  G --> F1{下一步动作}
  F1 -->|筛选| F2[点分类 chip]
  F2 --> G
  F1 -->|搜索| F3[输入关键词 250ms 防抖]
  F3 --> G
  F1 -->|点卡片| D[打开详情抽屉]
```

## 2. 详情 → 取用提示词

```mermaid
flowchart TD
  A([打开详情抽屉]) --> B[加载主图 + 角度列表]
  B --> C{切换角度}
  C -->|键盘 ←/→ 或点角度点| B
  B --> D{动作}
  D -->|复制中文| E1[写剪贴板 + toast]
  D -->|复制英文| E2[写剪贴板 + toast]
  D -->|收藏| E3[切换收藏态 + 持久化]
  D -->|加入托盘| E4[写 tray + 计数徽标 +1]
  D -->|Esc / 点遮罩| F[关闭抽屉 + 焦点回到卡片]
```

## 3. 筛选与搜索的状态机（竞态要求）

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Filtering: 点 chip
  Idle --> Searching: 输入关键词
  Searching --> Searching: 继续输入（重置防抖计时）
  Searching --> Filtering: 选择分类
  Filtering --> Filtering: 增减 chip
  Filtering --> Idle: 清空全部
  Searching --> Idle: 清空输入
  Filtering --> Rendering: 组合条件变化
  Searching --> Rendering: 防抖到期
  Rendering --> Filtering: 用户又改了条件（旧结果作废）
  Rendering --> Idle: 渲染完成
```

约束：每次条件变化递增 `requestId`，异步结果回填前比对 `requestId`，旧结果直接丢弃——避免快速切栏目时旧数据覆盖新数据。

## 4. 内容分级开关

```mermaid
flowchart TD
  A([默认进入]) --> B{rating = general?}
  B -->|是| C[渲染卡片]
  B -->|否| D[从网格中排除]
  D --> E{用户点「内容分级」开关}
  E -->|取消| D
  E -->|确认已满 18 岁| F[本次会话放行 sensitive 分类]
  F --> C
  G([刷新页面]) --> A
```

开启状态不持久化，刷新即回到默认收紧。

## 5. 首次访问与空态

```mermaid
flowchart LR
  A([首次访问]) --> B[加载数据]
  B --> C{数据可用?}
  C -->|是| D[渲染骨架 → 卡片]
  C -->|否| E[空态：数据不可用 + 重试按钮]
  D --> F{筛选后结果为空?}
  F -->|是| G[空态：无匹配 + 清空筛选]
  F -->|否| H[正常网格]
```
