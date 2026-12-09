# 本地数据模型（无后端，本地即数据库）

## 1. 事实约束

- 原站没有任何 API 调用，数据是构建期生成的 JSON，运行期只读
- 只用到 3 个 localStorage 键：`theme`、`pwUiLocale`、`wbCfg`（studio 配置）
- 收藏与历史存在哪未定位（静态代码里没有对应键），列为 unknown，复刻时设计为本地实现

## 2. 实体

```ts
type CatalogKind = 'poses' | 'costumes' | 'anime' | 'portraits'
                 | 'expressions' | 'hair' | 'dynasties' | 'scenes'
                 | 'lights' | 'props' | 'furniture';

interface CatalogItem {
  id: string;
  no: string;
  cat: string;          // 分类
  line?: string;        // 姿势/表情等才有
  ti: string;           // 卡片短标题
  zh: string; en: string;
  kw?: string[];
  angles: Angle[];
}

interface Angle {
  zh: string; en: string;
  t: string;            // 缩略
  i: string;            // 中图
  o?: string;           // 原图，可能为空
}
```

## 3. 索引

构建期生成，运行期 O(1) 取：

| 索引 | 键 | 用途 |
|---|---|---|
| `byId` | `Map<id, item>` | 详情抽屉、托盘引用 |
| `byCat` | `Map<cat, id[]>` | 筛选 chips 计数 |
| `byNo` | `Map<no, id[]>` | 同编号多线条聚合 |
| `byLine` | `Map<line, id[]>` | 姿势库的线条筛选 |
| `searchIndex` | `{ id, text }[]` | 前端全文（`zh+en+kw+no` 拼接小写） |

## 4. 本地持久化（zustand persist + localStorage）

| key | 结构 | 说明 |
|---|---|---|
| `zsk.theme` | `'light' \| 'dark'` | 对齐原站 `theme` |
| `zsk.locale` | `'zh' \| 'en'` | 对齐原站 `pwUiLocale` |
| `zsk.favorites` | `string[]`（id） | 收藏，复刻新增；原站对应键未知 |
| `zsk.tray` | `{ id, angleIndex, addedAt }[]` | 素材托盘 |
| `zsk.recent` | `{ id, at }[]`，上限 100 | 最近查看 |

容量评估：id 为主键，1,407 条全收藏约 25 KB，localStorage 5 MB 上限内；不需要 IndexedDB。

## 5. 数据一致性与降级

- JSON 缺失/损坏：`repository` 返回空数组 + 记录 console 警告，页面显示空态而非崩溃
- 图片 404：卡片回落到占位图（`public/placeholder/`），不留破图
- 数据版本：`datasetVersion` 写入构建产物元信息，便于验收比对
