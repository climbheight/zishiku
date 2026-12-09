# 素材（图片）管线：可交付 + 不侵权 + 可增量补充

老板的要求是「最终能走客户交付、图片得好、不侵权的可以继续补」。下面这套管线把「合规」做成硬门槛，把「换图」做成一件事，不需要改代码。

## 1. 三层结构

```
assets/source/          老板后续补充的真图（原图，不入 git 大文件仓可直接放）
  manifests/assets.json  每个素材的元数据：id / 来源 / 授权 / 尺寸
        ↓ scripts/assets-build.mjs
public/img/<id>_<angle>.{webp,jpg}   构建产物（生成的缩略/中图/占位）
```

- `id` 与原站 JSON 的 `id` 或 `no` 对齐，卡片只认 id，换图不动数据
- 缺图自动回落到 `public/placeholder/`，页面不留破图

## 2. 版权门槛（硬规则）

manifest 每条必须有 `license` 字段，取值只允许：

- `self`（自有拍摄/绘制）
- `owner`（老板自有授权，需写 `ownerRef`：授权凭证编号或文件名）
- `licensed`（已购/已获书面授权，需写 `licenseRef`）
- `cc0` / `cc-by`（公共领域或署名许可，需写 `sourceUrl` + `author`）

**没有 `license` 的图，`assets-build` 直接失败并列出文件名**，不允许"先放进去再说"。

授权已具备（老板方持有，见 `docs/reviews/DECISION-2026-12-09-02.md`）：源图可用于本地测试、内部演示与内部交付。**面向用户之前（对外交付 / 上线 / 开放注册）必须走一次授权复核并留证**（范围、期限、凭证、可复用边界），复核未过不得发布；门禁命令为 `npm run release:gate`，未留证 exit 1。构建期仍断言产物不含原站 CDN 外链。

## 3. 开发期对照（可选，不影响交付）

```bash
VITE_IMG_BASE=https://pwimg.0vo.pro npm run dev   # 仅本地看版式
```

`npm run build` 时脚本断言产物中不存在 `pwimg.0vo.pro` / `charadb-2fi.pages.dev` 外链，命中即失败。

## 4. 占位图不是灰块

占位由脚本按分类色 `--cat-color` 生成：渐变底 + 编号 + 角度角标 + 4:5 / 3:4 等比裁切，视觉上接近真实卡片密度，客户演示时不掉档次。

## 5. 增量补充流程（老板的日常动作）

1. 把图丢进 `assets/source/`，按 `<id>_<angle>.png` 命名（角度：front/high/low/side/tq）
2. 在 `manifests/assets.json` 补一行：`license`（自有写 `owner`，需带 `ownerRef`）、`author`、`sourceUrl`（按需）
3. 跑 `npm run assets:build`，脚本产出 webp + 缩略并校验尺寸比例
4. 跑 `npm run verify`，缺图率、外链、尺寸全部过才算完

## 6. 明确排除

- `depths` 深度姿势包：JSON 里 `note` 写明含 18+ 内容、需确认年龄，**默认不接入**
- 人像/发型等使用第三方站点绝对 URL 的数据集，本轮不接
