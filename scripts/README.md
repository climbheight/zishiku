# scripts 命令索引

规则：**一个脚本一件事**，命令只从这里走，不在会话里重复手写。所有逻辑集中在 `tools.ps1`，`.bat` 只是薄封装（ASCII 输出，避免 cmd 编码问题）。

| 命令 | 作用 | 用法 |
| --- | --- | --- |
| `tree.bat` | 生成 `docs/STRUCTURE.md`（目录树 + 分层职责 + 结构指纹） | 目录有增删后跑一次 |
| `verify.bat` | 按 `docs/REVIEW-STANDARD.md` A 节做结构体检，红/黄/绿 | `verify.bat`，红灯返回 exit 1 |
| `review.bat` | 轻审：对比上次快照，列新增/改动/删除，追加一条 `docs/reviews/REVIEW-LOG.md` | 每 10 分钟由计划任务调用 |
| `dev.bat` | `npm run dev`，缺 `package.json` 直接报错退出 | `dev.bat` |
| `build.bat` | `npm run build`（tsc 类型检查 + vite build） | `build.bat` |
| `test.bat` | `npm run test`（vitest run） | `test.bat` |
| `git-pull.bat` | `git pull --ff-only`，不产生意外合并 | `git-pull.bat` |
| `git-commit.bat` | `git add -A` + 带前缀的提交信息 | `git-commit.bat "feat(catalog): 加筛选"` |
| `deploy.bat` | 部署占位：托管方案未定，当前返回 `[SKIP]`（exit 2） | 待定后在此补构建 + 上传步骤 |

## 维护约定

- 新增脚本必须：① 放进 `scripts/`；② 在本表登记；③ 逻辑写进 `tools.ps1` 的子命令，`.bat` 只保留 3 行调用。
- `tools.ps1` 含中文，文件必须保存为 **UTF-8 with BOM**（Windows PowerShell 5.1 否则会乱码）。批量改脚本后用 `[System.IO.File]::WriteAllText($p,$t,(New-Object System.Text.UTF8Encoding($true)))` 重新加 BOM。
- 快照与缓存落在 `scripts\.cache\`（已 gitignore），不进版本库。
