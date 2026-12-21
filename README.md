<a id="top"></a>

# GRAPH — Ge-group Research Archive & Publication Hub

**贵州大学 · 葛翔课题组 交互式论文知识图谱与渐进式研究笔记库**  
*Interactive Publication Knowledge Graph & Progressive-Disclosure Research Notes of Prof. Xiang Ge's Group (Guizhou University)*

> ### 🚀 直达交互式论文图谱网页 / Open Live Interactive Graph
> 👉 **[https://xiang-ge-gzu.github.io/GRAPH/](https://xiang-ge-gzu.github.io/GRAPH/)**  
> *(零外部 CDN · 国内外免翻墙直连 · 支持电脑端与手机微信端触控浏览 / Zero-CDN · Fast Global & China Access · Desktop & Mobile Touch Ready)*

---

### 🧭 快捷导航栏 / Quick Navigation

| 快捷入口 | 说明 / Jump To |
| :--- | :--- |
| 🌐 **[在线访问图谱网页 (Live Site)](https://xiang-ge-gzu.github.io/GRAPH/)** | 直接打开 40 篇交互式论文知识网络 |
| 🇨🇳 **[中文区：写点评步骤 & 项目简介](#chinese-section)** | 葛老师 / 杨绿野老师直编、学生投稿批注教程、中文项目介绍 |
| 🇬🇧 **[English Section: Guide & Overview](#english-section)** | Advisor/Student annotation steps & English project overview |
| 📝 **[更新日志 / Changelog](#changelog)** | 查看每次推送的重要版本更新记录（[完整 CHANGELOG.md](./CHANGELOG.md)） |
| 📁 **[仓库结构 / Repository Layout](#repo-layout)** | 笔记目录、静态网页、自动编译与半年引用刷新脚本说明 |
| ⚖️ **[许可协议 / License（严禁商用）](#license)** | `CC BY-NC-SA 4.0` 非商业学术许可说明（[查看 LICENSE](./LICENSE)） |
| 🏫 **学术主页 / Profiles** | [X-MOL 课题组主页](https://www.x-mol.com/groups/Ge_Xiang/publications) · [Google Scholar](https://scholar.google.com/citations?user=2LnFS74AAAAJ&hl=en) · [ResearchGate](https://www.researchgate.net/profile/Xiang_Ge) · [ORCID](https://orcid.org/0000-0001-7932-5606) |

---

<a id="chinese-section"></a>

## 🇨🇳 中文区：写点评操作指南与项目简介

### ✍️ 一、课题组导师与成员：如何为论文添加亲笔点评 / 批注

> 只要为某篇论文添加了亲笔思考或批注，网页会自动在**该论文详情页最顶部以醒目的金色 / 青蓝色焦点卡片优先展示**，并在关系图谱上**自动点亮 `✍️ 课题组亲笔点评` 徽章与光晕特效**！

#### 👨‍🏫 方式一：导师 / 仓库协作者直编（推荐葛老师、杨绿野老师使用，无需安装任何软件）
1. **打开目标论文源码**：在[图谱网页](https://xiang-ge-gzu.github.io/GRAPH/)中点击目标论文卡片 → 点击详情页右上角 **`✍️ 在 GitHub 写点评`** 按钮（或在本仓库 `content/papers/` 目录点开对应 `.md` 文件并点右上角铅笔图标 ✏️）。
2. **写入亲笔点评**：找到文件前部的 `## ✍️ 课题组亲笔思考与批注` 区块，在 `<!-- AUTHOR_THOUGHTS_START -->` 与 `<!-- AUTHOR_THOUGHTS_END -->` 之间新增一行（保留已有他人的行，每人一行）：
   ```markdown
   - **[导师 · 杨绿野]**（2026-12-21）：从全纤维素水凝胶与柔性器件协同的视角看，这项工作为宽温域可穿戴储能提供了关键思路。
   - **[导师 · 葛翔]**（2026-12-21）：这是课题组在共轭构型解耦自放电机理上的关键一步……
   ```
   > **提示**：写完后请确保您的那一行**不在** `<!-- ... -->` 注释符号里面；`导师` 身份会自动渲染为**暖琥珀金色置顶焦点卡**。
3. **保存自动上线**：点击右上角绿色 **`Commit changes...`** → 再次点击 **`Commit changes`**。
   - **GitHub Actions 会在约 30 秒内自动重新编译并更新公网网页**，全程无需手动操作。

#### 🎓 方式二：第一作者 / 在读学生提交批注（两种零门槛方式）
- **方法 A：在线填表（最简单，不会 Markdown 也能 1 分钟搞定）**
  1. 在[图谱网页](https://xiang-ge-gzu.github.io/GRAPH/)点开对应论文卡片 → 点击 **`💬 表单提批注`**（或点仓库顶部 **Issues → New issue → ✍️ 课题组论文点评 / 批注投稿**）。
  2. 填写论文名称、身份（`一作` / `共同作者` / `课题组成员`）、姓名以及实验心得 / 避坑记录 / 延伸思考，点击 **`Submit new issue`** 等待导师审阅合入（学生身份渲染为**青蓝色批注卡**）。
- **方法 B：网页在线编辑提交 Pull Request（推荐熟悉 GitHub 的同学）**
  1. 点击论文卡片上的 **`✍️ 在 GitHub 写点评`**，在 `<!-- AUTHOR_THOUGHTS_START -->` 下新增一行：
     ```markdown
     - **[一作 · 姓名]**（2026-12-21）：分享本篇实验最关键的工艺细节、踩坑经验或表征技巧……
     ```
  2. 点击右上角绿色 **`Commit changes...`** → **`Propose changes`** → **`Create pull request`**，导师审阅点击 **`Merge pull request`** 后约 30 秒自动上线。

#### 🔒 本地隐私说明
- 在本地 Obsidian 中用 `%% ... %%` 包裹的私人思考、基金号备注等仅本地可见，编译脚本会在生成公开网页数据时**自动彻底剥离**，绝不会发布到公网。

---

### 📖 二、中文项目简介

**GRAPH（Ge-group Research Archive & Publication Hub）** 是贵州大学材料与冶金学院**葛翔课题组**的交互式学术成果知识网络（已完整收录 2013–2026 年 **40 篇**代表性论文，与 X-MOL 主页完全对齐）。项目以标准 **Obsidian Markdown** 为单一事实源，结合零外部 CDN 依赖的矢量交互引擎与 **GitHub Actions** 全自动流水线，实现“本地 Obsidian 知识管理 + 课题组协同批注 + 国内外免翻墙桌面/手机直连访问”的一体化体验：

- **🎯 四大研究领域圈与跨领域交界区**：围绕 *共轭构型与超级电容器自放电调控*、*废旧锂电池绿色回收与浸出液循环*、*柔性储能器件与凝胶电解质*、*离子热与 DES 纳米材料合成* 四大方向，跨领域桥梁论文自动定位在相邻领域圈的几何重叠交界区并以双色流光高亮。
- **🧭 四视图多维切换 + 两级可扩展树 + 智能连线降噪**：支持一键切换 **研究主题（默认） / 发表时间轴（老论文→新论文 83 条演进脉络） / 研究材料体系（5 大类按需展开小类 + 3 列紧凑矩阵） / 核心方法与构型（5 大类按需展开小类 + 3 列紧凑矩阵）**；顶部支持「智能降噪 / 全部显示」连线切换，悬停任意卡片或分类即时高亮专属脉络。
- **✨ 底部一键徽章筛选与渐进式披露笔记**：长方框卡片直接展示第一作者、期刊缩写、年份与原英文标题；点击底部 **✍️ 课题组亲笔点评**、**🎓 本科生一作**、**📰 公众号/媒体报道**、**🔥 学术被引 50+**（每半年通过 GitHub Actions 自动刷新并重部署）与 **🔀 跨领域桥梁** 徽章即可一键筛选，多徽章叠加自动呈现炫彩流光特效；点开卡片可渐进式阅读中英摘要、方法结论、论文脉络跳转及默认折叠的实验细节。
- **📱 桌面与手机微信端全适配**：支持电脑滚轮缩放拖拽以及手机/微信内置浏览器单指拖拽与双指捏合缩放。

[⬆ 返回顶部导航](#top)

---

<a id="english-section"></a>

## 🇬🇧 English Section: Guide & Project Overview

### ✍️ 1. Guide for Advisors & Group Members: How to Add Paper Insights

> Any added insight is automatically spotlighted at the very top of the paper's reading drawer and lights up the **`✍️` badge & golden aura** on the interactive knowledge graph.

#### Option 1: Direct Web Edit for Advisors / Collaborators (Zero Local Setup)
1. Click a paper card on the [Live Site](https://xiang-ge-gzu.github.io/GRAPH/) → click **`✍️ 在 GitHub 写点评`** (or open any `.md` note in `content/papers/` and click the pencil icon ✏️).
2. Under `## ✍️ 课题组亲笔思考与批注`, add one line between `<!-- AUTHOR_THOUGHTS_START -->` and `<!-- AUTHOR_THOUGHTS_END -->` (keep existing lines intact, outside `<!-- ... -->` comments):
   ```markdown
   - **[导师 · Lvye Yang]**（2026-12-21）：Key takeaway or follow-up reflection...
   ```
3. Click **`Commit changes...`** → **`Commit changes`**. GitHub Actions automatically rebuilds and publishes the live site within ~30 seconds.

#### Option 2: For First Authors & Students (Two Easy Ways)
- **Method A (No-Code Issue Form)**: Click **`💬 表单提批注`** on the paper card (or open **Issues → New issue → ✍️ 课题组论文点评 / 批注投稿**), fill in your role, name, and experimental takeaways, and submit for advisor review.
- **Method B (Web Pull Request)**: Click **`✍️ 在 GitHub 写点评`**, append `- **[一作 · Your Name]**（YYYY-MM-DD）：...`, then click **`Commit changes...`** → **`Propose changes`** → **`Create pull request`**. Once merged by an advisor, the site updates automatically in ~30 seconds.

#### 🔒 Privacy Note
- Notes wrapped in `%% ... %%` are local-only Obsidian comments and are automatically stripped at build time before publishing.

---

### 📖 2. About GRAPH

**GRAPH (Ge-group Research Archive & Publication Hub)** is an interactive publication knowledge graph and progressive-disclosure research archive for **Prof. Xiang Ge's Research Group** at the Department of Materials and Metallurgy, **Guizhou University (GZU)**, indexing **40 publications (2013–2026)** synchronized with our X-MOL group homepage.

- **Single Source of Truth**: Pure Obsidian-compatible Markdown notes (`content/papers/*.md`) with YAML metadata, wikilinks, collapsible callouts, and automatic stripping of private `%% ... %%` comments.
- **4 Interactive Views & Smart Edge Decluttering**:
  1. **Research Themes (Default)** — 4 dynamically auto-sized overlapping domain circles with 8 cross-disciplinary bridge papers positioned at geometric intersections.
  2. **Chronological Timeline** — 83 directed lineage arrows flowing from earlier foundational works to newer advances.
  3. **Material Systems** & **Core Methods / Architectures** — 5 top-level categories each, expandable on demand into sub-categories (`Major → Sub → Clustered 3-Column Paper Matrix`) with cursor-anchored zoom preservation.
- **Unified Bottom Badge Filters & Composable FX**: Directly click bottom badges to filter by Group Insights (`✍️`), Undergraduate First-Author (`🎓`), Media/WeChat Features (`📰`), High Citations 50+ (`🔥`, auto-refreshed semi-annually via Crossref/OpenAlex/Semantic Scholar), and Cross-Domain Bridges (`🔀`), with multi-badge iridescent foil card effects.
- **Zero-CDN & Mobile-Ready**: Self-contained static bundle under `site/` with desktop mouse controls and mobile single-finger pan / two-finger pinch-zoom, automatically built and deployed via GitHub Actions.

[⬆ 返回顶部导航](#top)

---

<a id="changelog"></a>

## 📝 更新日志 / Changelog

> 查看全部历史详细变更请打开 👉 **[CHANGELOG.md](./CHANGELOG.md)**

- **`v2.1.0` (2026-12-21)** — **搜索引擎 SEO + AI 检索优化 & 媒体报道扩至 9 篇 / SEO & GEO Suite + 9 Media-Featured Papers**
  - 编译脚本全自动生成 **Schema.org JSON-LD 学者与 40 篇论文结构化图谱**、纯静态 **`papers.html`（顶栏新增「学术全览」）**、面向 AI 搜索的 **`llms.txt`**、`sitemap.xml` 与 `robots.txt`；再补齐 `2022 J. Energy Chem.` AAAS EurekAlert! 与 `2026 J. Power Sources` 生物通报道（累计 **9 篇、19 条报道直链**）；访客计数器升级为含 `cn.vercount.one` 国内优先的三源接力。
- **`v2.0.1` (2026-12-21)** — **媒体报道扩容 & 自动防缓存 / Expanded Media Links & Cache-Busting**
  - `📰 公众号 / 媒体报道` 论文由 3 篇扩充至 **7 篇（共 17 条真实报道直链）**，并新增编译期 `?v=时间戳` 防缓存机制，推送后无需强刷即刻生效。
- **`v2.0.0` (2026-12-21)** — **全量 40 篇入库与全面升级 / Full 40-Paper Release & Engine Upgrade**
  - 精读补齐剩余 31 篇 PDF（全量 **40 篇**、**83 条**演进脉络、**8 篇**跨领域桥梁）；实时拉取 Crossref / OpenAlex / Semantic Scholar 引用数并自动点亮 **9 篇 `🔥 被引 50+`**。
  - 移除顶部重复徽章，将**底部徽章栏升级为直接可点击的一键筛选条**；升级 40 篇动态大圆圈、材料/方法 3 列矩阵与 **`🔗 连线：智能降噪 / 全部显示`** 开关。
  - 新增手机 / 微信端单指拖拽与双指捏合缩放、顶栏异步免注册访问量计数器（Vercount + 不蒜子双源容错）；修复半年自动刷新引用后同步部署 GitHub Pages 的工作流；新增 `CHANGELOG.md` 与快捷导航版双语 `README.md`。
- **`v1.0.0` (2026-12-21)** — **首次公开上线 / Initial Public Release**
  - 发布 `Xiang-Ge-gzu/GRAPH` 与 GitHub Pages 主站（`https://xiang-ge-gzu.github.io/GRAPH/`），上线 9 篇试点论文、四视图图谱、渐进式披露抽屉、Obsidian 目录联接及导师/学生纯网页协同批注流程。

[⬆ 返回顶部导航](#top)

---

<a id="repo-layout"></a>

## 📁 仓库结构 / Repository Layout

```text
GRAPH/
├── content/
│   ├── index.md                     # 课题组主页简介
│   ├── _templates/                  # 渐进式披露 Markdown 笔记模板
│   └── papers/                      # 全部 40 篇论文 Obsidian 笔记（与本地 E:\个人知识库 联接）
├── site/                            # 纯静态交互图谱网页（零外部 CDN，桌面 + 移动端自适应）
│   ├── index.html / style.css / app.js   # 交互式图谱 + 自动注入 Schema.org JSON-LD & <noscript>
│   ├── papers.html                  # 自动生成的 40 篇纯静态零 JS 学术全览页（SEO/打印友好）
│   ├── llms.txt                     # 自动生成的 AI / 大模型检索知识索引文件
│   ├── sitemap.xml / robots.txt     # 自动生成的搜索引擎站点地图
│   └── data/graph_data.js           # 由 scripts/build_site.ps1 自动编译生成
├── scripts/
│   ├── build_site.ps1               # 跨平台静态数据编译脚本（Windows PS 5.1 & Linux pwsh）
│   └── refresh_citations.ps1        # 半年一次学术引用数自动刷新脚本（OpenAlex / Crossref / S2）
├── .github/
│   ├── workflows/build-and-deploy.yml    # 每次提交/合并自动重建并发布 GitHub Pages
│   ├── workflows/refresh-citations.yml   # 每年 1 月 1 日与 7 月 1 日自动刷新引用并重部署 Pages
│   └── ISSUE_TEMPLATE/paper_annotation.yml
├── CHANGELOG.md                     # 每次提交与版本更新简要记录
├── DEPLOY_GUIDE.md                  # 上线与协作指南
├── LICENSE                          # CC BY-NC-SA 4.0 非商业学术许可协议（严禁商用）
└── README.md
```

---

<a id="license"></a>

## ⚖️ 许可协议 / License（严禁商用 · Non-Commercial Only）

本项目采用 **[CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享 4.0 国际许可协议）](./LICENSE)**：

- **🚫 严禁任何商业用途**：未经贵州大学葛翔课题组（`xge@gzu.edu.cn`）书面授权，禁止将本项目源码、图谱模板、研究笔记及点评内容用于任何商业售卖、付费培训/付费知识库、商业产品集成或商业数据集打包。
- **✅ 欢迎非商业学术交流**：欢迎同行、高校课题组与学生在非商业科研与教学场景下浏览、引用、Fork 或借鉴图谱框架，使用时请保留 **“贵州大学葛翔课题组 / GRAPH”** 署名与仓库链接，并沿用相同的 **CC BY-NC-SA 4.0** 非商业协议。
- **📄 原期刊版权说明**：本仓库不含受版权保护的论文全文 PDF，所有已发表论文原文版权归属相应期刊出版商与作者，点击卡片 DOI 即可直达官方出版页。

*Licensed under **[CC BY-NC-SA 4.0](./LICENSE)** — Non-Commercial Academic & Educational Use Only. Commercial use, resale, or commercial redistribution is strictly prohibited without prior written permission from Prof. Xiang Ge (`xge@gzu.edu.cn`).*

[⬆ 返回顶部导航](#top)
