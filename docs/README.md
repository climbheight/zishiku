# 文档维护规则

面向维护者。根 `README.md` 面向使用者（怎么跑），本文件只讲**文档本身怎么维护**。

## 1. 目录职责（固定，不许搬家）

| 目录 | 放什么 | 谁在什么时候更新 |
| --- | --- | --- |
| `architecture/` | 架构图、分层图、模块职责表、设计令牌、资源管线 | 结构或模块边界变化时 |
| `business/` | PRD、用户流程、信息架构、范围与验收 | 需求或范围变化时 |
| `api/` | 数据契约、字段表、错误与边界约定 | 数据字段增删时 |
| `db/` | 本地数据模型、ER 图、存储键约定 | 存储结构变化时 |
| `reviews/` | 审查流水（脚本自动追加） | 每 10 分钟由 `scripts\review.bat` 写 |
| `STRUCTURE.md` | 目录树 + 分层职责 | **只能由 `scripts\tree.bat` 生成** |

## 2. 图形规范

- 一律用 **Mermaid**（直接嵌 Markdown）。只有 Mermaid 表达不了的复杂拓扑才用 draw.io，并在同目录留 `.drawio` 源文件。
- 每张图必须带一句图注说明"这张图回答什么问题"，不画装饰性图。

## 3. 写作约定

- 结论先行：一段先给判断，再给证据；不写"随着…的发展"这类铺垫。
- 事实与推断分开：推断一律标「推断」，未取到的证据标「未知」，不猜。
- 文档里出现的路径写绝对或相对工程根的路径，不写"某文件"这种含糊指代。
- 字段表必须给出类型、取值范围、是否必填；给不出就是设计没做完。

## 4. 一致性维护

1. 改了目录结构 → 立刻 `scripts\tree.bat` 重新生成 `STRUCTURE.md`。
2. 改了数据字段 → 同步 `api/data-contract.md` 与 `db/local-data-model.md`，再跑 `npm run validate:data`。
3. 改了模块边界 → 同步 `architecture/site-map.md` 的模块职责表与 `component-inventory.md`。
4. 文档说"已实现"而代码里没有，按 **红灯** 记入 `reviews/REVIEW-LOG.md`。

## 5. 审查联动

- 标准清单：`REVIEW-STANDARD.md`（S1–S8 与工程交付条目）。
- 授权复核：对外交付 / 上线 / 开放注册前跑 `npm run release:gate`，清单在 `manifests/authorization.json`（范围 / 期限 / 凭证 / 批准位）。复核记录与凭证随 `docs/reviews/` 留档；未过门禁不许出包。
- 流水：`reviews/REVIEW-LOG.md`，一条一条追加，只记变化与结论。
- 红灯（FAIL）必须当天修；黄灯（WARN）进当天待办；绿灯只留流水，不打扰。
