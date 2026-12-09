# 工程结构树

> 本文件由 `scripts\tree.bat` 生成（最近生成：2026-12-09 21:03），**不要手改**。目录有变动就重新生成一次。
>
> 结构指纹：627bddd4a4db0be7

## 1. 目录树

```text
zishiku/
├── docs/  (14 files)
│   ├── api/  (1 files)
│   │   └── data-contract.md  (3093 B)
│   ├── architecture/  (5 files)
│   │   ├── asset-pipeline.md  (2325 B)
│   │   ├── component-inventory.md  (3191 B)
│   │   ├── design-tokens.md  (2809 B)
│   │   ├── site-map.md  (4183 B)
│   │   └── technical-report.md  (6610 B)
│   ├── business/  (3 files)
│   │   ├── information-architecture.md  (2996 B)
│   │   ├── prd.md  (4172 B)
│   │   └── user-flow.md  (2726 B)
│   ├── db/  (1 files)
│   │   └── local-data-model.md  (2258 B)
│   ├── reviews/  (1 files)
│   │   └── REVIEW-LOG.md  (787 B)
│   ├── README.md  (2227 B)
│   ├── REVIEW-STANDARD.md  (3530 B)
│   └── STRUCTURE.md  (3626 B)
├── public/  (2 files)
│   └── data/  (2 files)
│       ├── costumes.json  (595774 B)
│       └── poses.json  (276654 B)
├── reference/  (33 files)
│   └── site-capture/  (33 files)
│       ├── assets/  (30 files)
│       ├── pages/  (2 files)
│       └── README.md  (3754 B)
├── scripts/  (15 files)
│   ├── build.bat  (183 B)
│   ├── deploy.bat  (190 B)
│   ├── dev.bat  (186 B)
│   ├── git-commit.bat  (167 B)
│   ├── git-pull.bat  (53 B)
│   ├── README.md  (1696 B)
│   ├── review.bat  (97 B)
│   ├── smoke.mjs  (6709 B)
│   ├── test.bat  (182 B)
│   ├── tools.ps1  (16528 B)
│   ├── tree.bat  (95 B)
│   ├── validate-data.mjs  (1751 B)
│   └── verify.bat  (97 B)
├── src/  (18 files)
│   ├── app/  (1 files)
│   │   └── App.tsx  (3217 B)
│   ├── components/  (2 files)
│   │   └── ui/  (2 files)
│   ├── domain/  (1 files)
│   │   └── schema.ts  (1484 B)
│   ├── features/  (9 files)
│   │   ├── catalog/  (5 files)
│   │   └── shell/  (4 files)
│   ├── lib/  (2 files)
│   │   ├── repository/  (1 files)
│   │   └── utils.ts  (630 B)
│   ├── stores/  (1 files)
│   │   └── ui.ts  (2756 B)
│   ├── styles/  (1 files)
│   │   └── tokens.css  (1998 B)
│   └── main.tsx  (247 B)
├── tests/  (0 files)
├── .dev.err  (341 B)
├── .dev.log  (54 B)
├── .gitignore  (332 B)
├── index.html  (465 B)
├── package.json  (972 B)
├── package-lock.json  (181516 B)
├── README.md  (2875 B)
├── tsconfig.json  (580 B)
└── vite.config.ts  (418 B)
```

## 2. 分层职责

| 目录 | 放什么 | 禁止 |
|---|---|---|
| `src/` | 数据/领域/UI/装配 四层源码 | 把业务规则塞进 UI 或路由 |
| `scripts/` | dev/build/test/tree/verify/review 等可复用命令 | 一次性的临时命令、下载残留 |
| `tests/` | 与 src 镜像的测试，纯逻辑必须能在命令行跑 | 把测试散落到 src 里 |
| `docs/` | architecture/business/api/db 四件套 + reviews | 放代码片段文件、放临时草稿 |
| `public/` | 可交付静态资源（无版权争议） | 原始站点的版权图片 |
| `reference/` | 逆向证据，只读，不进交付包 | 被 src/public 引用、被直接拷进交付物 |

## 3. 命名与提交

- 文件名 kebab-case，中文内容；目录一律小写。
- 提交信息走 Conventional Commits：`feat|fix|docs|refactor|test|chore(scope): 说明`。
- 单个提交只做一件事；改结构必须同时更新本文件。
