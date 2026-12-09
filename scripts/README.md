# scripts 命令索引

规则：**一个脚本一件事**，命令只从这里走，不在会话里重复手写。所有逻辑集中在 `tools.ps1`，`.bat` 只是薄封装（ASCII 输出，避免 cmd 编码问题）。

| 命令 | 作用 | 用法 |
| --- | --- | --- |
| `tree.bat` | 生成 `docs/STRUCTURE.md`（目录树 + 分层职责 + 结构指纹） | 目录有增删后跑一次 |
| `verify.bat` | 按 `docs/REVIEW-STANDARD.md` A 节做结构体检，红/黄/绿 | `verify.bat`，红灯返回 exit 1 |
| `review.bat` | 轻审：对比上次快照，列新增/改动/删除，追加一条 `docs/reviews/REVIEW-LOG.md` | 每 10 分钟由计划任务调用 |
| `monitor.bat` / `monitor.ps1` | **只读**终端与工程状态监测：枚举窗口位置、关键进程、5177 端口、开发日志尾部、git 状态、dist/tests 信号，输出快照到 `scripts\.cache\monitor\snapshot.json`。**不注入键鼠输入、不杀进程、不改工程文件** | `monitor.bat` 单次；`monitor.bat -Watch -IntervalSeconds 20` 持续监测 |
| `dev.bat` | `npm run dev`，输出落 `scripts\.cache\logs\dev-<时间戳>.log` | `dev.bat` |
| `build.bat` | `npm run build`（assets:build → tsc → vite → verify），输出落 `.cache\logs\build-*.log` | `build.bat` |
| `test.bat` | `npm run test`（vitest run，`tests/domain` 纯逻辑用例），输出落 `.cache\logs\test-*.log` | `test.bat` |
| `smoke.mjs` | UI 交互冒烟（Playwright-core + 系统 Chrome headless，25 条 DOM/状态断言） | `npm run smoke`（先起 dev） |
| `shots.mjs` | 版式截图（1440 列表 / 详情抽屉 / 1024 列表），产物落 `.cache\screenshots` | `npm run shots`（先起 dev） |
| `assets-build.mjs` | 按 `manifests/assets.json` 的 license 门槛产出 `public/img` webp + 缩略图，缺图生成分类色占位 | `npm run assets:build`（`-- --strict` 时缺源图也失败） |
| `download-assets.mjs` | 直取原站 `o`（PNG 原图）/ `t`（webp 缩略）两档落 `assets/source`：4 路并发、每路 800ms 间隔、失败重试 3 次、校验文件头、已存在跳过；清单/缺失/体积统计落 `scripts/.cache/download` | `download-assets.bat`（或 `npm run assets:download`）；小批量 `-- --limit 10 --tag batch` |
| `manifest-from-source.mjs` | 按 `assets/source` 实存文件 + 数据条目生成 `manifests/assets.json`（license=owner + ownerRef），缺文件逐条报错 | `npm run assets:manifest` |
| `release-gate.mjs` | 发布前授权复核门禁：`manifests/authorization.json` 的范围/期限/凭证/批准位 + owner 条目 ownerRef，缺一项 exit 1 | `npm run release:gate`（对外发布前；本地/内部演示不需要） |
| `verify.mjs` | 交付断言：dist 无原站外链、卡图覆盖/缺图率、缩略图、尺寸比例、id 对齐 | `npm run verify` |
| `validate-data.mjs` | 数据契约校验（条数阈值 / 唯一键 / 图片字段） | `npm run validate:data` |
| `git-pull.bat` | `git pull --ff-only`，不产生意外合并 | `git-pull.bat` |
| `git-commit.bat` | `git add -A` + 带前缀的提交信息 | `git-commit.bat "feat(catalog): 加筛选"` |
| `deploy.bat` | 部署占位：托管方案未定，当前返回 `[SKIP]`（exit 2） | 待定后在此补构建 + 上传步骤 |

## 维护约定

- 新增脚本必须：① 放进 `scripts/`；② 在本表登记；③ 逻辑写进 `tools.ps1` 的子命令，`.bat` 只保留 3 行调用。
- `tools.ps1` 含中文，文件必须保存为 **UTF-8 with BOM**（Windows PowerShell 5.1 否则会乱码）。批量改脚本后用 `[System.IO.File]::WriteAllText($p,$t,(New-Object System.Text.UTF8Encoding($true)))` 重新加 BOM。
- 快照与缓存落在 `scripts\.cache\`（已 gitignore），不进版本库。
