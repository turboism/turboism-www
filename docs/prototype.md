# Turboism Site 开发文档

> Historical prototype document. It is retained for design history only. Its Vercel, DNS, repository, release-data, and manual deployment sections are retired. Use the root `README.md`, `wrangler.jsonc`, and `.github/workflows/deploy-production.yml` for current production operations.

## 1. 项目定位

`turboism.dev` 是 Turboism 的官方产品页与开发者文档站，面向 Live2D Cubism Editor 的高级用户、插件开发者与开源贡献者。

Turboism Site 的第一阶段目标是：

* 展示 Turboism 的产品定位与技术能力。
* 提供安装、使用、开发与插件 API 文档。
* 提供下载入口、更新日志与路线图。
* 为未来插件市场 `/market` 预留结构。
* 支持部署到 Vercel，并通过 Cloudflare 管理 DNS 与安全策略。

---

## 2. 技术栈

| 模块       | 选型           | 用途                    |
| -------- | ------------ | --------------------- |
| Web 框架   | Next.js      | 产品页、路由、SSR/SSG、API 预留 |
| 路由模式     | App Router   | 使用 `src/app` 目录组织页面   |
| 语言       | TypeScript   | 类型安全                  |
| 样式       | Tailwind CSS | 原子化样式                 |
| UI 组件    | shadcn/ui    | 首页组件、按钮、卡片、导航、FAQ     |
| 文档系统     | Fumadocs     | `/docs` 文档站与 MDX 内容   |
| 内容格式     | MDX          | 文档、说明、API 草案          |
| 部署       | Vercel       | Next.js 项目部署与预览环境     |
| DNS / 安全 | Cloudflare   | 域名解析、WAF、缓存与访问控制      |

Next.js 官方推荐通过 `create-next-app` 创建项目；shadcn/ui 官方提供 Next.js 安装流程；Fumadocs 支持 Next.js，并推荐使用 `next.config.mjs` 配置 MDX；Vercel 官方支持 Next.js 项目部署与自定义域名绑定。

---

## 3. 仓库规划

建议新建独立仓库：

```txt
turboism-site
```

不要与 Java Agent 主仓库混在一起。

推荐仓库职责划分：

```txt
turboism/          # Java Agent 主仓库
turboism-site/     # 产品页、文档站、下载页、未来插件市场
```

理由：

* 官网可以独立部署。
* 文档更新不影响 Java Agent 构建。
* 未来插件市场、RAG、下载统计可以单独演进。
* Vercel 项目配置更清晰。

---

## 4. 初始化项目

### 4.1 创建 Next.js 项目

```bash
pnpm create next-app@latest turboism-site --src-dir
cd turboism-site
```

推荐选择：

```txt
TypeScript: Yes
Tailwind CSS: Yes
App Router: Yes
src directory: Yes
import alias: @/*
```

---

### 4.2 初始化 shadcn/ui

```bash
pnpm dlx shadcn@latest init
```

安装第一批组件：

```bash
pnpm dlx shadcn@latest add button card badge separator tabs accordion navigation-menu sheet dropdown-menu
```

组件用途：

| 组件                | 用途                             |
| ----------------- | ------------------------------ |
| `button`          | 首页 CTA、下载按钮、GitHub 按钮          |
| `card`            | 功能卡片、下载卡片                      |
| `badge`           | Alpha、Plugin API、Java Agent 标签 |
| `tabs`            | 架构层展示                          |
| `accordion`       | FAQ                            |
| `navigation-menu` | 桌面端导航                          |
| `sheet`           | 移动端菜单                          |
| `dropdown-menu`   | 版本选择、资源菜单                      |

---

### 4.3 安装 Fumadocs

```bash
pnpm add fumadocs-ui fumadocs-core fumadocs-mdx @types/mdx
```

创建配置文件：

```bash
touch source.config.ts
touch next.config.mjs
mkdir -p content/docs
mkdir -p src/lib
```

`source.config.ts`：

```ts
import { defineDocs, defineConfig } from "fumadocs-mdx/config";

export const docs = defineDocs({
  dir: "content/docs",
});

export default defineConfig();
```

`next.config.mjs`：

```js
import { createMDX } from "fumadocs-mdx/next";

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
};

const withMDX = createMDX();

export default withMDX(config);
```

`src/lib/source.ts`：

```ts
import { docs } from "collections/server";
import { loader } from "fumadocs-core/source";

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
});
```

Fumadocs MDX 是 ESM-only，官方推荐使用 `next.config.mjs` 以保证 ESM 解析正确。

---

## 5. 推荐目录结构

```txt
turboism-site/
├─ content/
│  └─ docs/
│     ├─ index.mdx
│     ├─ quick-start.mdx
│     ├─ installation.mdx
│     ├─ architecture.mdx
│     ├─ plugin-api.mdx
│     ├─ host-api.mdx
│     ├─ mapping-layer.mdx
│     ├─ automation.mdx
│     ├─ runtime-optimization.mdx
│     └─ faq.mdx
│
├─ src/
│  ├─ app/
│  │  ├─ page.tsx
│  │  ├─ layout.tsx
│  │  ├─ globals.css
│  │  │
│  │  ├─ docs/
│  │  │  ├─ layout.tsx
│  │  │  └─ [[...slug]]/
│  │  │     └─ page.tsx
│  │  │
│  │  ├─ download/
│  │  │  └─ page.tsx
│  │  │
│  │  ├─ changelog/
│  │  │  └─ page.tsx
│  │  │
│  │  ├─ roadmap/
│  │  │  └─ page.tsx
│  │  │
│  │  └─ market/
│  │     └─ page.tsx
│  │
│  ├─ components/
│  │  ├─ site-header.tsx
│  │  ├─ site-footer.tsx
│  │  ├─ hero.tsx
│  │  ├─ feature-grid.tsx
│  │  ├─ architecture-section.tsx
│  │  ├─ download-card.tsx
│  │  ├─ roadmap-section.tsx
│  │  └─ plugin-card.tsx
│  │
│  ├─ data/
│  │  ├─ site.ts
│  │  ├─ features.ts
│  │  ├─ releases.ts
│  │  ├─ roadmap.ts
│  │  └─ plugins.ts
│  │
│  └─ lib/
│     ├─ source.ts
│     └─ utils.ts
│
├─ public/
│  ├─ logo.svg
│  ├─ og.png
│  ├─ screenshots/
│  └─ icons/
│
├─ source.config.ts
├─ next.config.mjs
├─ package.json
└─ README.md
```

---

## 6. 路由设计

### 6.1 首页

路径：

```txt
/
```

目标：

展示 Turboism 的核心价值。

首页结构：

```txt
Hero
Feature Grid
Architecture
Plugin API Preview
Runtime Optimization
Automation Preview
Download CTA
Roadmap Preview
FAQ
Footer
```

首页首屏文案建议：

```txt
Turboism

A Java Agent & Plugin Framework for Live2D Cubism Editor.

Extend, automate, inspect, and optimize Live2D Cubism Editor through a modular Java agent architecture.
```

中文备用文案：

```txt
Turboism 是面向 Live2D Cubism Editor 的 Java Agent 与插件框架。

它提供符号映射、反射桥、事件总线、Host API 与自动化能力，
用于扩展、观察与优化 Cubism Editor 的运行时行为。
```

---

### 6.2 文档页

路径：

```txt
/docs
/docs/quick-start
/docs/architecture
/docs/plugin-api
/docs/mapping-layer
```

文档第一阶段必须完成：

| 文档                         | 优先级 | 内容                                              |
| -------------------------- | --: | ----------------------------------------------- |
| `index.mdx`                |  P0 | 项目介绍                                            |
| `quick-start.mdx`          |  P0 | 快速开始                                            |
| `installation.mdx`         |  P0 | 安装方式                                            |
| `architecture.mdx`         |  P0 | 四层架构                                            |
| `mapping-layer.mdx`        |  P1 | 符号映射与反射桥                                        |
| `plugin-api.mdx`           |  P1 | 插件开发 API                                        |
| `host-api.mdx`             |  P1 | Selection / Parameter / Coordinate / Object API |
| `automation.mdx`           |  P2 | 录制重放、MCP、AI 操作                                  |
| `runtime-optimization.mdx` |  P2 | Runtime 优化方向                                    |
| `faq.mdx`                  |  P2 | 常见问题                                            |

---

### 6.3 下载页

路径：

```txt
/download
```

第一阶段只做静态下载入口。

内容：

```txt
Latest Preview
GitHub Releases
R2 Mirror
Compatibility Notes
Install Warning
```

下载页需要明确提示：

```txt
Turboism is currently in preview.
Please backup your Cubism project before using runtime modification or automation features.
```

中文：

```txt
Turboism 当前仍处于预览阶段。
在使用运行时修改、自动化或实验性功能前，请先备份 Cubism 项目。
```

---

### 6.4 更新日志

路径：

```txt
/changelog
```

第一阶段可以使用静态数据：

```ts
export const changelog = [
  {
    version: "0.1.0-preview",
    date: "2026-07-02",
    title: "Initial preview",
    changes: [
      "Initial product site",
      "Documentation structure",
      "Download page",
    ],
  },
];
```

---

### 6.5 路线图

路径：

```txt
/roadmap
```

建议分为：

```txt
Now
Next
Later
Experimental
```

示例：

```ts
export const roadmap = {
  now: [
    "Java Agent bootstrap",
    "Mapping-based reflection layer",
    "Basic Host API",
  ],
  next: [
    "Plugin SDK",
    "Automation replay",
    "Runtime inspector",
  ],
  later: [
    "Plugin marketplace",
    "MCP integration",
    "AI-assisted Cubism operation",
  ],
  experimental: [
    "Runtime frame optimization",
    "Model operation tracing",
  ],
};
```

---

### 6.6 插件市场预留

路径：

```txt
/market
```

第一阶段不要做数据库。
先用静态 JSON / TypeScript 数据展示插件卡片。

`src/data/plugins.ts`：

```ts
export const plugins = [
  {
    id: "runtime-inspector",
    name: "Runtime Inspector",
    description: "Inspect Cubism runtime state through Turboism Host API.",
    author: "Turboism",
    status: "planned",
    tags: ["runtime", "debug", "host-api"],
  },
  {
    id: "automation-replay",
    name: "Automation Replay",
    description: "Record and replay editor operations.",
    author: "Turboism",
    status: "experimental",
    tags: ["automation", "replay"],
  },
];
```

插件状态枚举：

```ts
export type PluginStatus =
  | "planned"
  | "experimental"
  | "preview"
  | "stable"
  | "deprecated";
```

---

## 7. 核心组件设计

### 7.1 `site-header.tsx`

职责：

* Logo
* 首页链接
* Docs
* Download
* Roadmap
* GitHub
* 移动端菜单

导航项：

```ts
export const navItems = [
  { title: "Docs", href: "/docs" },
  { title: "Download", href: "/download" },
  { title: "Roadmap", href: "/roadmap" },
  { title: "Market", href: "/market" },
];
```

---

### 7.2 `hero.tsx`

职责：

* 产品名
* 一句话定位
* CTA 按钮
* 状态标签

推荐 CTA：

```txt
Get Started
View Docs
GitHub
Download Preview
```

状态标签：

```txt
Preview
Java Agent
Plugin Framework
Live2D Cubism
```

---

### 7.3 `feature-grid.tsx`

推荐功能卡片：

```ts
export const features = [
  {
    title: "Java Agent Injection",
    description: "Attach Turboism to Live2D Cubism Editor without modifying the original application package.",
  },
  {
    title: "Mapping-based Reflection",
    description: "Resolve obfuscated Cubism symbols through version-aware mapping profiles.",
  },
  {
    title: "Host API",
    description: "Provide stable APIs for selection, parameters, coordinates, and model objects.",
  },
  {
    title: "Plugin Framework",
    description: "Build third-party extensions on top of Turboism framework services.",
  },
  {
    title: "Automation & Replay",
    description: "Record, replay, and automate editor operations.",
  },
  {
    title: "Runtime Optimization",
    description: "Explore runtime tracing and frame optimization for heavy editor workflows.",
  },
];
```

---

### 7.4 `architecture-section.tsx`

展示 Turboism 四层架构：

```txt
Third-party Mod Layer
Built-in Feature Layer
Turboism Framework Layer
Cubism Adaptation Layer
Live2D Cubism Editor
```

说明：

| 层级                       | 职责                                      |
| ------------------------ | --------------------------------------- |
| Cubism Adaptation Layer  | 版本差异、混淆符号、反射桥、Host 对接                   |
| Turboism Framework Layer | EventBus、Registry、ContextService、插件生命周期 |
| Built-in Feature Layer   | 官方内置功能，例如 Runtime Inspector、Automation  |
| Third-party Mod Layer    | 第三方插件、扩展、实验功能                           |

---

## 8. 内容数据文件

### 8.1 `src/data/site.ts`

```ts
export const siteConfig = {
  name: "Turboism",
  domain: "turboism.dev",
  description:
    "A Java Agent & Plugin Framework for Live2D Cubism Editor.",
  links: {
    github: "https://github.com/<owner>/turboism",
    docs: "/docs",
    download: "/download",
  },
};
```

---

### 8.2 `src/data/releases.ts`

```ts
export const releases = [
  {
    version: "0.1.0-preview",
    date: "2026-07-02",
    channel: "preview",
    downloadUrl: "https://github.com/<owner>/turboism/releases",
    notesUrl: "/changelog",
    compatibility: ["Live2D Cubism Editor 5.x"],
  },
];
```

---

## 9. 开发命令

安装依赖：

```bash
pnpm install
```

启动开发服务器：

```bash
pnpm dev
```

构建：

```bash
pnpm build
```

本地预览：

```bash
pnpm start
```

格式检查：

```bash
pnpm lint
```

推荐后续增加：

```bash
pnpm typecheck
```

对应脚本：

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit"
  }
}
```

---

## 10. 开发规范

### 10.1 文件命名

组件：

```txt
kebab-case.tsx
```

示例：

```txt
site-header.tsx
feature-grid.tsx
download-card.tsx
```

数据文件：

```txt
camelCase 或单数名词
```

示例：

```txt
site.ts
features.ts
roadmap.ts
plugins.ts
```

文档：

```txt
kebab-case.mdx
```

示例：

```txt
quick-start.mdx
mapping-layer.mdx
plugin-api.mdx
```

---

### 10.2 组件约定

默认使用 Server Component。

只有在需要以下能力时才使用 Client Component：

* 状态管理
* 事件监听
* 浏览器 API
* 动画交互
* 弹窗、菜单、移动端 Sheet

Client Component 文件顶部必须写：

```ts
"use client";
```

---

### 10.3 文案风格

Turboism 文案应保持：

```txt
准确
克制
开发者友好
强调安全边界
避免夸张营销
```

推荐表达：

```txt
Extend, automate, inspect, and optimize.
```

避免表达：

```txt
The best Live2D tool ever.
Revolutionary.
One-click magic.
```

---

## 11. 安全提示规范

由于 Turboism 涉及 Java Agent、运行时注入、反射、自动化操作，文档必须保留安全提示。

推荐统一警告块：

```mdx
> Warning:
> Turboism modifies runtime behavior through Java Agent instrumentation.
> Please backup your Cubism project before enabling experimental features.
```

中文版本：

```mdx
> 警告：
> Turboism 会通过 Java Agent 修改运行时行为。
> 启用实验性功能前，请先备份 Cubism 项目。
```

---

## 12. 部署到 Vercel

### 12.1 推送到 GitHub

```bash
git init
git add .
git commit -m "init turboism site"
git branch -M main
git remote add origin git@github.com:<owner>/turboism-site.git
git push -u origin main
```

---

### 12.2 Vercel 导入项目

步骤：

```txt
Vercel Dashboard
→ Add New Project
→ Import turboism-site
→ Framework Preset: Next.js
→ Deploy
```

Vercel 会自动识别 Next.js 项目，并为 Git 分支生成部署环境。

---

### 12.3 绑定域名

在 Vercel 项目中：

```txt
Project Settings
→ Domains
→ Add turboism.dev
→ Add www.turboism.dev
```

然后根据 Vercel 提示，在 Cloudflare DNS 中添加记录。

通常形式：

```txt
A      @      76.76.21.21
CNAME  www    cname.vercel-dns.com
```

最终以 Vercel 控制台实际提示为准。Vercel 官方说明，自定义域名需要在项目的 Domains 设置中添加并完成 DNS 配置。

---

## 13. Cloudflare DNS 建议

初期建议：

| 类型    | 名称    | 目标               | 代理状态     |
| ----- | ----- | ---------------- | -------- |
| A     | `@`   | Vercel 提供的 IP    | DNS only |
| CNAME | `www` | Vercel 提供的 CNAME | DNS only |

初期不要直接开橙云代理。
原因：

* Vercel 证书签发更容易排错。
* 避免 Cloudflare 与 Vercel 双层代理导致重定向、缓存或证书问题。
* 等部署稳定后，再评估是否开启 Cloudflare 代理。

---

## 14. 第一阶段 MVP 清单

### P0：必须完成

* [ ] 初始化 Next.js 项目
* [ ] 接入 shadcn/ui
* [ ] 接入 Fumadocs
* [ ] 完成首页 Hero
* [ ] 完成功能卡片
* [ ] 完成架构展示
* [ ] 完成 `/docs`
* [ ] 完成 `/download`
* [ ] 部署到 Vercel
* [ ] 绑定 `turboism.dev`

---

### P1：增强可信度

* [ ] 增加 GitHub 链接
* [ ] 增加截图区域
* [ ] 增加 OpenGraph 图片
* [ ] 增加 Changelog
* [ ] 增加 Roadmap
* [ ] 增加 FAQ
* [ ] 增加安装警告与兼容性说明

---

### P2：未来扩展

* [ ] `/market` 静态插件市场
* [ ] 插件 manifest 规范
* [ ] GitHub Releases 自动同步
* [ ] R2 下载镜像
* [ ] 下载统计
* [ ] RAG 文档问答
* [ ] MCP / Agent 操作入口

---

## 15. 插件市场 v0 设计

第一阶段插件市场不接数据库，只做静态展示。

插件数据结构：

```ts
export interface TurboismPlugin {
  id: string;
  name: string;
  description: string;
  author: string;
  version?: string;
  status: "planned" | "experimental" | "preview" | "stable" | "deprecated";
  tags: string[];
  repository?: string;
  documentation?: string;
  downloadUrl?: string;
}
```

未来可扩展为：

```txt
plugin manifest
GitHub release sync
manual review
download mirror
compatibility matrix
signature verification
```

插件市场页面第一版只展示：

```txt
Plugin name
Description
Status
Tags
Author
Docs link
Repository link
```

---

## 16. 下载页 v0 设计

下载页第一版不需要复杂后端。

推荐结构：

```txt
Latest Release
Preview Build
Compatibility
Installation Notes
Risk Warning
GitHub Releases
Mirror Download
```

兼容性矩阵：

| Turboism        | Cubism Editor | 状态           |
| --------------- | ------------- | ------------ |
| `0.1.0-preview` | `5.x`         | Experimental |
| `0.2.0-preview` | `5.x`         | Planned      |

---

## 17. README 首页摘要

仓库 README 可以使用以下摘要：

````md
# Turboism Site

Official product site and documentation for Turboism.

Turboism is a Java Agent & Plugin Framework for Live2D Cubism Editor.  
It provides mapping-based reflection, Host API, framework services, runtime inspection, and automation capabilities.

## Stack

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Fumadocs
- Vercel

## Development

```bash
pnpm install
pnpm dev
````

## Routes

* `/` Product landing page
* `/docs` Documentation
* `/download` Download page
* `/changelog` Release notes
* `/roadmap` Roadmap
* `/market` Plugin marketplace placeholder

````

---

## 18. 版本策略

网站版本与 Turboism Agent 版本分开。

推荐：

```txt
turboism-site: 独立迭代
turboism-agent: 按插件框架版本迭代
````

示例：

```txt
turboism-site v0.1.0
turboism-agent v0.1.0-preview
```

文档中显示 Agent 版本，而不是 Site 版本。

---

## 19. 发布流程

推荐流程：

```txt
1. main 分支保持稳定
2. feature/* 分支开发页面
3. PR 自动生成 Vercel Preview
4. 检查页面、文档、移动端显示
5. 合并 main
6. Vercel 自动部署正式站
```

每次发布前检查：

* [ ] 首页无占位文案
* [ ] Docs 可访问
* [ ] Download 链接有效
* [ ] GitHub 链接有效
* [ ] 移动端导航正常
* [ ] 暗色模式正常
* [ ] OpenGraph 信息正确
* [ ] 域名 HTTPS 正常

---

## 20. 当前建议执行顺序

```txt
Step 1: 初始化 Next.js + shadcn/ui
Step 2: 接入 Fumadocs
Step 3: 搭首页结构
Step 4: 写 /docs/index 与 /docs/quick-start
Step 5: 做 /download
Step 6: 部署到 Vercel
Step 7: 绑定 turboism.dev
Step 8: 补 Roadmap / Changelog / Market placeholder
```

---

## 21. 风险与注意事项

### 21.1 不要过早做复杂后端

第一版不要做：

```txt
用户系统
插件上传
数据库
评论系统
支付
下载统计后端
```

这些会拖慢产品页上线。

第一版应该优先做到：

```txt
可信的首页
清晰的文档
有效的下载入口
明确的路线图
```

---

### 21.2 不要夸大兼容性

Turboism 涉及 Cubism Editor 内部结构、混淆类名和反射映射。
不同版本可能出现兼容性差异。

文档必须明确：

```txt
Compatibility is version-dependent.
Always check the compatibility matrix before installation.
```

---

### 21.3 不要隐藏实验性质

首页和下载页都应保留 Preview / Experimental 标记。

推荐标记：

```txt
Preview
Experimental
Backup Required
Version-dependent
```

---

# 总结

Turboism Site 第一阶段应作为：

```txt
产品页 + 文档站 + 下载入口 + 插件市场占位
```

技术路线：

```txt
Next.js + TypeScript + Tailwind CSS + shadcn/ui + Fumadocs + Vercel
```

部署路线：

```txt
GitHub → Vercel → turboism.dev
Cloudflare → DNS / 安全 / 后续 WAF
```

第一阶段不要追求复杂 SaaS。
先让 Turboism 看起来像一个正式、可信、可安装、可阅读、可持续发展的开源开发者工具。
