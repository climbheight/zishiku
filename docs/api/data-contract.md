# 数据契约（datasets contract）

原站无后端接口，`catalog.js` 并发拉 12 个静态 JSON。复刻工程按同一契约建模，用 zod 在构建期与运行时双重校验。

## 0. 通用字段约定

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 主键，站内唯一 |
| `no` | string | 展示编号（`P001`/`F001`/`H001`/`SPR-0001`） |
| `cat` / `catEn` | string | 分类（中文/英文） |
| `line` / `lineEn` / `lineJa` | string | 线条（全身·标准 / 上半身 / 全身·性感 / 双人互动） |
| `zh` / `en` / `ja` | string | 三语文案（复刻只保留 zh/en） |
| `ti` | string | 短标题（卡片标题） |
| `kw` | string | 空格分隔关键词 |
| `t` / `m` / `i` / `o` | string | 图片路径：缩略 / 中图 / 索引图 / 原图（png/webp） |
| `angles` | array | 多角度，元素 `{zh,en,t,i,o}` |

## 1. poses.json（288 条）

```
{ id, no, line, cat, ja, zh, en, lineEn, angles[]: {zh,en,t,i,o} }
```
- 80 个唯一 `no`，24 个 `cat`，4 种 `line`，1439 个角度（287 组 5 角度 + 1 组 4 角度）
- 角度固定为：正面 / 俯拍 / 仰拍 / 侧面 / 斜侧
- 图片形如 `p/t/full_single_P001_front.webp`、`o/p/full_single_P001_front.png`（相对基址）

## 2. costumes.json（1,407 条）

```
{ id, cat, catEn, kw, zh, en, ti, t, m, i, o }
```
- 8 个 `cat`（春季/…），样例 `SPR-0001`
- 图片形如 `c/t/SPR-0001.webp`、`c/m/...`、`c/i/...`、`o/c/SPR-0001.png`

## 3. 其余数据集（本轮不实现，仅登记）

| 文件 | 条数 | 特有字段 |
|---|---|---|
| `anime.json` | 1,760 | 同 costumes 结构，`cat/catEn/kw` |
| `portraits.json` | 1,499 | `sec`（正脸/…）、`len`（短发/…）、`st`、`w/h` 像素尺寸、`rk/rc`（疑似 rank/ratio，未验证） |
| `hair.json` | 122 | `ext`（是否多色变体）；`angles[]` 的 `t/i` 是**绝对 URL**（`charadb-2fi.pages.dev/thumb|img`），`o` 常为空 |
| `expressions.json` | 95 | `emo/emoEn`、`int/intEn`、`code`（长 base64 串） |
| `dynasties.json` | 57 | `era/eraEn`、`gender` |
| `scenes.json` | 64 | `light` |
| `lights.json` | 50 | `setting` |
| `props.json` | 32 | — |
| `furniture.json` | 41 | `dims` |
| `depths.json` | 1 pack + items | `pack{id,site,author,credit,unofficial,note,referrerPolicy}` + `items[]`；**该包含 18+ 内容，默认不接入** |

## 4. 图片基址与字段语义

- 相对路径按 CSP `img-src` 推断基址 `https://pwimg.0vo.pro/`（推断项，未逐张验证）
- `t`=缩略（webp）、`m`=中图、`i`=索引图、`o`=原图（png，部分条目为空串）
- 复刻工程不直连该基址作为默认数据源，见 `asset-pipeline.md`

## 5. 复刻工程的契约实现

- `src/domain/*.schema.ts`：zod schema，字段名与原站保持一致，便于对照
- `src/lib/repository/*.ts`：`loadCatalog(kind)` 统一取数，缓存到内存 Map
- `scripts/validate-data.mjs`：CI 阶段校验 12 份 JSON 条数、唯一键、图片字段完整性
- 缺字段一律走默认值而非崩页（原站也是容错渲染，见 `app.js` 中 `||` 兜底）
