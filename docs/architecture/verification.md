# 验证记录与复现步骤

> 记录时间：2026-12-09 · 环境：Windows 11 / Node 20.20.2 / Chrome 系统安装版
> 原则：**交互结论只认 DOM 与状态断言**，截图仅用于核对版式。

## 1. 一次性检查（不依赖运行中的服务）

```powershell
npm run validate:data   # 数据契约
npm run test            # domain 纯逻辑单测（vitest）
npm run assets:build    # 素材构建（license 门槛 + 占位）
npm run build           # assets:build → tsc → vite → verify
```

最近一次结果：

- `validate-data`：`poses.json` 288 条 / 唯一 `no` 80 个；`costumes.json` 1,407 条 / 唯一 `id` 1,407 个；缺图字段 0。
- `test`：3 个测试文件、28 条用例全通过（filter 12 / schema 9 / favorites 7）。
- `assets:build`：manifest 0 条 → 期望 1695 个卡图，生成占位 1695（首跑 56.4 s，二次命中缓存）。
- `build`：1672 模块，`dist/index.html` 0.71 kB、`index-*.css` 20.6 kB（gzip 4.7）、`data-vendor-*.js` 106 kB（gzip 28.1）、`index-*.js` 296.8 kB（gzip 96.4）；verify 四项断言全过（外链 0、覆盖 1695/1695、缩略图齐全、比例抽检 40 张合规）。

## 2. UI 冒烟（需要 dev server）

```powershell
# 终端 A
npm run dev -- --port 5177 --strictPort
# 终端 B
$env:SMOKE_BASE = 'http://localhost:5177/'
npm run smoke
```

- 浏览器：`C:/Program Files/Google/Chrome/Application/chrome.exe`，headless；复用 `E:\code\rea\node_modules\playwright-core`，**不下载 Chromium**。
- 注意：Vite 默认只监听 IPv6 时，`http://127.0.0.1:5177` 会连不上，用 `localhost` 或 `[::1]`。
- 退出码非 0 即视为失败；失败时落 `.smoke-fail.png`。

最近一次结果：**25/25 通过**（总数 288 全可见 · 抽屉/5 角度 · 收藏 · 搜索 32 · chips 29 · 只看收藏 1 · dark · 无分级按钮 · 服装 1407 · 滚动中段 40 卡 · 零运行时报错）。

## 3. 覆盖到的关键路径

| 路径 | 断言点 |
|---|---|
| 首屏 | 姿势总数 = 288、全部可见（不做分级） |
| 详情抽屉 | 打开可见、含"中文提示词"、标题带编号、5 个角度 chip 切换后 `aria-pressed` 迁移 |
| 收藏 | `zsk.ui` 中 `favorites` 长度 = 1（值为 `no-line`）且 `tray` 仍为空 |
| 搜索 | 250ms 防抖后当前数收窄到 32，首条命中"坐姿"；清空后复原 288 |
| 分类筛选 | chip 选中后当前数 = 29 |
| 只看收藏 | 当前数 = 1 |
| 主题 | `documentElement.dataset.theme === 'dark'` |
| 内容分级 | 顶栏不存在「内容分级」按钮（按决策已移除） |
| 栏目切换 | 服装总数 = 1,407，卡片有标题 |
| 虚拟滚动 | 滚到中段仍有卡片渲染（无空白） |
| 运行时 | 无 `pageerror`、无 console error（含 404） |

## 4. 未覆盖 / 已知缺口

- 单元测试（`tests/`）为空，service 的分组、筛选、排序逻辑目前只被冒烟间接覆盖。
- 未验证 < 768px 移动端布局与触屏手势。
- 剪贴板内容未断言（headless 权限不稳定，只断言复制入口存在）。
- 真图接入后需补：图片加载失败兜底、外链断言（`dist` 内不得出现 `pwimg.0vo.pro`）。
