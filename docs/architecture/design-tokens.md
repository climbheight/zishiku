# 设计 Token（从原站 style.css 实测提取）

原站 160,934 B 单文件 CSS，变量定义在 `:root` 与 `[data-theme=dark]` 两处。下面是可直接映射到 Tailwind 4 `@theme` 的取值。

## 颜色

| Token | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--bg` | `#fff` | `#111` | 页面底色 |
| `--bg2` | `#fff` | `#1b1b1b` | 卡片/面板底 |
| `--sf` | `#f5f5f5` | `#222` | 次级表面 |
| `--sf2` | `#ebebeb` | `#2c2c2c` | 三级表面/描边底 |
| `--tx` | `#111` | `#f2f2f2` | 主文字 |
| `--tx2` | `#555` | `#bbb` | 次文字 |
| `--mu` | `#6e6e6e` | `#9a9a9a` | 弱化文字 |
| `--line` | `#f0f0f0` | `#262626` | 分割线 |
| `--line2` | `#e3e3e3` | `#333` | 描边 |
| `--ac` | `#ff2442` | `#ff3b57` | 主强调（红） |
| `--ac2` | `#e61e3a` | `#ff5a72` | 强调 hover |
| `--acs` | `rgba(255,36,66,.07)` | `rgba(255,59,87,.12)` | 强调浅底 |
| `--ok` | `#21a366` | 同 | 成功 |
| `--bad` | `#e5243b` | 同 | 失败 |
| `--ph` | `#f3f3f3` | `#1e1e1e` | 占位底 |
| `--phw` | `#f4f4f4` | `#ececec` | 占位高光 |

分类色（`--cat-color`，由 `palette.js` 按分类写入）：`#a2b6bf` `#95928e` `#739e9c` `#88a48a` `#9689ae` `#be929a` `#849dbb` `#b08fad` `#968071` `#ab7870` `#c49a82` `#a2778b` `#ff9bac` 等，共 12+ 个。

## 形状与动效

| Token | 值 |
|---|---|
| `--r` | `14px` |
| 常见圆角 | `99px`（胶囊标签，36 处）、`50%`（圆形按钮）、`12/10/9/16/8px` |
| `--out` | `cubic-bezier(.2,.7,.2,1)`（卡片 rise 动画、面板过渡） |
| `--sh1` | `0 1px 3px rgba(0,0,0,.08)` |
| `--sh2` | `0 4px 20px rgba(0,0,0,.08)` / 暗色 `.5` |
| `--sh3` | `0 20px 60px rgba(0,0,0,.18)` / 暗色 `.7` |

## 字体与字号

```
--sans: -apple-system, BlinkMacSystemFont, "PingFang SC", "HarmonyOS Sans SC",
        "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif;
```

字号高频分布：`12px`(61) `13px`(43) `12.5px`(34) `11.5px`(26) `14px`(19) `11px`(17) `13.5px`(15) `15px`(13) `16px`(7) `10px`(6)。→ 中文小字号为主，正文 12–13px，标题 15–16px。

## 布局

```
.grid {
  max-width: var(--w);           /* 1680px */
  padding: 6px 24px 40px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(232px, 1fr));
  gap: 28px 16px;
  min-height: calc(100vh - 120px);
}
```

## 断点（实测出现值）

`1500px min` / `1180` / `1020` / `860`（含 portrait） / `861 min` / `760` / `761 min` / `640` / `641 min` / `520` / `480` / `420` / `390` / `365` / `360` / `530 max-height landscape`；另用 `hover: hover`、`hover: none`、`pointer: fine/coarse` 做触控与鼠标分流，`prefers-reduced-motion` 做动效降级。

→ 复刻时只保留 5 档：`≥1500` / `1021–1499` / `641–1020` / `521–640` / `≤520`，其余细粒度按组件局部处理。
