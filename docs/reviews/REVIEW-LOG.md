# 审查流水

> 由 `scripts\review.bat` 每 10 分钟追加一条；只记变化与结论，不记全量目录。

## 2026-12-09 21:01  YELLOW

- 新增 85 / 修改 0 / 删除 0
- 新增：.gitignore、docs\api\data-contract.md、docs\architecture\asset-pipeline.md、docs\architecture\component-inventory.md、docs\architecture\design-tokens.md、docs\architecture\site-map.md、docs\architecture\technical-report.md、docs\business\information-architecture.md
- [WARN] S8 文件清单已变化（当前 090eb44f2cd1381a），重跑 scripts\tree.bat


## 2026-12-09 21:02  YELLOW

- 新增 3 / 修改 0 / 删除 0
- 新增：.dev.err、.dev.log、docs\reviews\REVIEW-LOG.md
- [WARN] S8 文件清单已变化（当前 aced465d6ae0ca9d），重跑 scripts\tree.bat


## 2026-12-09 21:03  RED

- 新增 1 / 修改 4 / 删除 0
- 新增：scripts\smoke.mjs
- 改动：.gitignore、docs\reviews\REVIEW-LOG.md、docs\STRUCTURE.md、scripts\tools.ps1
- [WARN] S8 文件清单已变化（当前 5aae825e1539a52a），重跑 scripts\tree.bat
- [WARN] S9 tests 下没有测试文件：核心纯逻辑必须有测试
- [FAIL] S10 文档承诺但 package.json 没有：assets:build, verify


