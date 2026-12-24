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
1. **打开目标论文源码**：在[图谱网页](https://xiang-ge-gzu.github.io/GRAPH/)中点击目标论文卡片 → 点击详情页 **`✍️ 导师在 GitHub 提交点评`**（已有批注时也可点金色卡右上角 **`✍️ 导师补充点评`**）。
2. **写入亲笔点评（极简免记语法！）**：找到 `<!-- AUTHOR_THOUGHTS_START -->` 与 `<!-- AUTHOR_THOUGHTS_END -->` 之间，**直接像微信聊天一样写 `姓名：内容` 即可**（日期、星号、方括号全都不必敲；保留已有他人的行，每人一行）：
   ```markdown
   葛翔：这是课题组在共轭构型解耦自放电机理上的关键一步……
   杨绿野：从全纤维素水凝胶与柔性器件协同的视角看，这项工作为宽温域可穿戴储能提供了关键思路。
   ```
   > **提示**：写完后确保您的那一行**不在** `<!-- ... -->` 注释符号里面；写 `葛翔：` / `杨绿野：` 会自动识别为**暖琥珀金色导师置顶卡**；也支持顺手加日期（如 `葛翔（2026-12-21）：...`）或完全不加前缀直接写文字！
3. **保存自动上线**：点击右上角绿色 **`Commit changes...`** → 再次点击 **`Commit changes`**。
   - **GitHub Actions 会在约 30 秒内自动重新编译并更新公网网页**，全程无需手动操作。

#### 🎓 方式二：第一作者 / 在读学生提交批注或纠错（无需 GitHub 账号也能提交！）
- **方法 A：零账号网页弹窗一键提交（最推荐，完全无需 GitHub 账号！）**
  1. 在[图谱网页](https://xiang-ge-gzu.github.io/GRAPH/)点开目标论文卡片 → 点击 **`🎓 学生写点评 / 改内容`**。
  2. 在弹出的窗口中选择类型（写点评 / 改内容 / 补公众号链接），填好姓名与内容。
  3. 点击 **`📋 一键复制`** 直接粘贴发微信/QQ 给葛老师或杨老师，或点 **`📧 用邮箱发给葛老师 (xge@gzu.edu.cn)`**；导师复制那一行粘入 GitHub 约 30 秒自动上线（学生身份自动渲染为**青蓝色批注卡**）。
- **方法 B：有 GitHub 账号的同学直接提 Issue 或 Pull Request**
  1. 在弹窗底部点击 **`直接在线提交 GitHub 表单（Issue）`**，或点 **`✍️ 导师在 GitHub 提交点评`** 在 `<!-- AUTHOR_THOUGHTS_START -->` 下写一行 `姓名：内容` 并点 **`Propose changes → Create pull request`**，导师审阅点 **`Merge pull request`** 后约 30 秒自动上线。

#### 🔒 本地隐私说明
- 在本地 Obsidian 中用 `%% ... %%` 包裹的私人思考、基金号备注等仅本地可见，编译脚本会在生成公开网页数据时**自动彻底剥离**，绝不会发布到公网。

---

### 📖 二、中文项目简介

**GRAPH（Ge-group Research Archive & Publication Hub）** 是贵州大学材料与冶金学院**葛翔课题组**的交互式学术成果知识网络（已完整收录 2013–2026 年 **40 篇**代表性论文，与 X-MOL 主页完全对齐）。项目以标准 **Obsidian Markdown** 为单一事实源，结合零外部 CDN 依赖的矢量交互引擎与 **GitHub Actions** 全自动流水线，实现“本地 Obsidian 知识管理 + 课题组协同批注 + 国内外免翻墙桌面/手机直连访问”的一体化体验：

- **🎯 四大研究领域圈与跨领域交界区**：围绕 *共轭构型与超级电容器自放电调控*、*废旧锂电池绿色回收与浸出液循环*、*柔性储能器件与凝胶电解质*、*离子热与 DES 纳米材料合成* 四大方向，跨领域桥梁论文自动定位在相邻领域圈的几何重叠交界区并以双色流光高亮。
- **🧭 苹果风极简界面 + 四视图切换 + 智能交互**：采用**单行半透明毛玻璃顶栏**、顶部 4 枚立体光泽视图按钮、紧凑 `⌘K` 搜索、`? 新手引导`（游戏式 4 区聚光灯指引）与 **`···` 磨砂收纳菜单**（收纳论文索引目录、纯文本学术全览、连线智能降噪 iOS 开关与 5 大外链），画布占比达 ~90%。支持一键切换 **研究主题（默认） / 时间轴（老论文→新论文 83 条演进脉络） / 材料体系（5 大类点卡片聚焦论文 + 点「展开小类」按需展开 + 4 列宽屏矩阵） / 方法构型（同上）**，首屏即享清晰大字阅读倍率，右下角可一键切换「全览 / 阅读」。
- **✨ 悬浮毛玻璃徽章筛选与双向渐进式笔记**：长方框卡片直接展示第一作者、期刊缩写、年份与原英文标题；底部悬浮彩色徽章胶囊支持 **✍️ 亲笔点评**、**🎓 本科生一作**、**📰 媒体报道**、**🔥 被引 50+**（每半年通过 GitHub Actions 自动刷新并重部署）与 **🔀 跨领域** 一键筛选（与当前选中论文完美共存、再次点击已选论文即可反选），多徽章叠加呈现炫彩流光特效；点开卡片可渐进式阅读中英摘要、方法结论、**完整双向关联脉络（支持一键展开查看更多）**及默认折叠的实验细节。
- **📱 全端精调（大屏 / 笔记本 / 手机微信）**：电脑端支持滚轮缩放拖拽与 `⌘K` 快捷检索；手机与微信端支持单指拖拽、双指捏合缩放，点击论文自动启用**半屏详情抽屉 + 顶部居中高亮连线**。

[⬆ 返回顶部导航](#top)

---

<a id="english-section"></a>

## 🇬🇧 English Section: Guide & Project Overview

### ✍️ 1. Guide for Advisors & Group Members: How to Add Paper Insights

> Any added insight is automatically spotlighted at the very top of the paper's reading drawer and lights up the **`✍️` badge & golden aura** on the interactive knowledge graph.

#### Option 1: Direct Web Edit for Advisors / Collaborators (Zero Local Setup)
1. Click a paper card on the [Live Site](https://xiang-ge-gzu.github.io/GRAPH/) → click **`✍️ 导师在 GitHub 提交点评`** (or open any `.md` note in `content/papers/` and click the pencil icon ✏️).
2. Under `## ✍️ 课题组亲笔思考与批注`, add one simple line between `<!-- AUTHOR_THOUGHTS_START -->` and `<!-- AUTHOR_THOUGHTS_END -->` (outside `<!-- ... -->` comments; no Markdown syntax needed):
   ```markdown
   杨绿野：Key takeaway or follow-up reflection...
   ```
3. Click **`Commit changes...`** → **`Commit changes`**. GitHub Actions automatically rebuilds and publishes the live site within ~30 seconds.

#### Option 2: For First Authors & Students (No GitHub Account Needed!)
- **Method A (Built-in Zero-Account Modal — Recommended)**: Click **`🎓 学生写点评 / 改内容`** on any paper card, fill in your name and insight/correction, then click **Copy for WeChat/QQ** or **Send via Email (`xge@gzu.edu.cn`)** — no GitHub login required!
- **Method B (GitHub Issue / Pull Request)**: Students with a GitHub account can click the GitHub Issue link inside the modal or submit a web Pull Request adding `YourName：...` under `<!-- AUTHOR_THOUGHTS_START -->`.

#### 🔒 Privacy Note
- Notes wrapped in `%% ... %%` are local-only Obsidian comments and are automatically stripped at build time before publishing.

---

### 📖 2. About GRAPH

**GRAPH (Ge-group Research Archive & Publication Hub)** is an interactive publication knowledge graph and progressive-disclosure research archive for **Prof. Xiang Ge's Research Group** at the Department of Materials and Metallurgy, **Guizhou University (GZU)**, indexing **40 publications (2013–2026)** synchronized with our X-MOL group homepage.

- **Single Source of Truth**: Pure Obsidian-compatible Markdown notes (`content/papers/*.md`) with YAML metadata, wikilinks, collapsible callouts, and automatic stripping of private `%% ... %%` comments.
- **Apple-Style Frosted UI, 4 Interactive Views & Onboarding Tour**: Single-row translucent glass header (~90% full-bleed canvas), `⌘K` Spotlight search, interactive 4-zone spotlight onboarding guide, and a macOS-style `···` popover menu (paper directory, static catalog, iOS edge-mode toggle, and 5 academic profiles). Includes:
  1. **Research Themes (Default)** — 4 dynamically auto-sized overlapping domain circles with 8 cross-disciplinary bridge papers positioned at geometric intersections, opening at a crisp readable-first zoom with a floating bottom-right `全览 / 阅读` toggle.
  2. **Chronological Timeline** — 83 directed lineage arrows flowing from earlier foundational works to newer advances.
  3. **Material Systems** & **Core Methods / Architectures** — 5 major categories each (`4-Column Landscape Paper Matrix`); clicking a major card directly highlights all its papers, while a prominent stacked-deck **`展开小类`** button expands sub-categories on demand.
- **Floating Badge Filter Dock, Coexistence & Full Bidirectional Relations**: Click floating bottom badge pills to filter by Group Insights (`✍️`), Undergraduate First-Author (`🎓`), Media/WeChat Features (`📰`), High Citations 50+ (`🔥`, auto-refreshed semi-annually via Crossref/OpenAlex/Semantic Scholar), and Cross-Domain Bridges (`🔀`) — working seamlessly alongside an open selected paper (click an already-selected paper again to deselect). The reading drawer aggregates all bidirectional graph relations (`← Upstream / → Downstream / ↔ Peer`) with a 1-click expand-more toggle.
- **Zero-CDN & Multi-Device Ready**: Self-contained static bundle under `site/` with desktop mouse/keyboard controls and a mobile half-screen split drawer (simultaneously displaying paper notes and auto-framed lineage arrows), automatically built and deployed via GitHub Actions.

[⬆ 返回顶部导航](#top)

---

<a id="changelog"></a>

## 📝 更新日志 / Changelog

> 查看全部历史详细变更请打开 👉 **[CHANGELOG.md](./CHANGELOG.md)**

- **`v2.3.1` (2026-12-24)** — **修复 GitHub Pages 自动部署偶发失败 / Fix GitHub Pages Deploy Artifact Race**
  - 按 GitHub 官方规范将自动构建与部署拆分为独立的 `build` 和 `deploy` 两个 Job，彻底解决合并点评后偶发 `No artifacts named "github-pages" were found` 导致网页未更新的问题。
- **`v2.3.0` (2026-12-22)** — **苹果风极简界面重构、大屏清晰倍率、大类直连与双向脉络展开 / Apple-Style UI Overhaul, Readable Zoom & Bidirectional Relations**
  - **界面苹果化减负（画布占比 ~90%）**：合并原两行顶栏为单行半透明毛玻璃顶栏，将论文目录、学术全览、连线降噪（iOS 绿色开关）及 5 大外链收纳进右上角 `···` 磨砂弹出菜单；底部徽章与右下角缩放升级为悬浮毛玻璃胶囊，同时保留顶部 4 按钮与底部徽章的精致彩色描边/光泽特效及全部论文卡片流光特效。
  - **大屏清晰首屏倍率 + 选中/徽章共存与反选**：大屏初始倍率提升至 `0.90–0.94`（笔记本 `0.68–0.80`），打开即可清晰看清英文标题，右下角支持一键切换「全览 / 阅读」；修复选中论文后点击底部徽章无反馈的问题（命中徽章论文与选中论文同步高亮），并支持再次点击已选论文直接反选关闭。
  - **大类直接聚焦 + 完整双向关联展开**：材料体系与方法构型视图中点击大类直接高亮全部关联论文（再次点击取消），卡片新增叠层视觉与醒目彩色 **`⊞ 展开 N 个小类 ▸`** 按钮按需展开；右侧详情抽屉自动聚合图谱全部双向关联论文并标注 `← 前序 / → 后续 / ↔ 同期`，默认显示前 2 篇并提供 **`展开查看其余 N 篇关联论文`** 一键展开按钮。
- **`v2.2.0` (2026-12-22)** — **英文全称品牌标题、游戏式新手指引、手机半屏分栏与学生免账号投稿 / Brand Title, Onboarding Tour, Mobile Split-Sheet & Zero-Account Student Modal**
  - 左上角主标题升级为 `GRAPH · Ge-group Research Archive & Publication Hub`；新增游戏式 4 区 SVG 镂空新手指引；手机端升级为点击卡片直接展示“上半屏自动聚焦连线 + 下半屏 52% 可拖拽详情抽屉”；全面清理 40 篇笔记中的原始 LaTeX/Markdown 符号。
  - 新增网页内置零账号学生批注弹窗（一键复制发微信、QQ/163/贵大网页邮箱直达指引、自动带入预填字段的 GitHub Issue 链接），按钮更名为 `✍️ 导师在 GitHub 提交点评` 与 `🎓 学生写点评 / 改内容`。
- **`v2.1.1` (2026-12-21)** — **批注解析极简化 / Natural-Language Insights Syntax**
  - 升级 `build_site.ps1` 支持直接写 `葛翔：内容` / `杨绿野：内容` / `姓名：内容` 或纯文字批注，并完成 Google / Bing 站点验证。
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
