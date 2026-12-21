# GRAPH — Ge-group Research Archive & Publication Hub

**贵州大学 · 葛翔课题组 交互式论文知识图谱与渐进式研究笔记库**  
*Interactive Publication Knowledge Graph & Progressive-Disclosure Research Notes of Prof. Xiang Ge's Group (Guizhou University)*

🌐 **在线访问 / Live Site**: `https://xiang-ge-gzu.github.io/GRAPH/`  
🏫 **课题组主页 / Group Homepage**: [X-MOL](https://www.x-mol.com/groups/Ge_Xiang/publications) · [Google Scholar](https://scholar.google.com/citations?user=2LnFS74AAAAJ&hl=en) · [ResearchGate](https://www.researchgate.net/profile/Xiang_Ge) · [ORCID](https://orcid.org/0000-0001-7932-5606)

---

## ✍️ 课题组导师与成员：如何为论文添加亲笔点评 / 批注
## ✍️ Guide for Advisors & Group Members: How to Add Paper Insights

> 只要为某篇论文添加了亲笔思考或批注，网页会自动在**该论文详情页最顶部以醒目的金色/青蓝色焦点卡片优先展示**，并在关系图谱上**自动点亮 `✍️ 课题组点评` 徽章与光晕特效**！  
> *Any approved insight is automatically highlighted at the very top of the paper card and lights up the `✍️` badge & visual glow on the interactive graph!*

### 👨‍🏫 方式一：导师 / 仓库协作者直编（推荐葛老师、杨绿野老师使用，无需装软件）
### Option 1: Direct Web Edit for Advisors / Collaborators (Zero Local Setup)

1. **打开对应论文**：在图谱网页中点击目标论文卡片 → 点击右上角醒目的 **`✍️ 在 GitHub 写点评`** 按钮，会直接跳转到该论文的 Markdown 源码在线编辑页（也可直接进入本仓库 `content/papers/` 目录点开对应 `.md` 文件并点右上角铅笔图标 ✏️）。
2. **写入您的点评**：找到文件前部的 `## ✍️ 课题组亲笔思考与批注` 区块，在 `<!-- AUTHOR_THOUGHTS_START -->` 与 `<!-- AUTHOR_THOUGHTS_END -->` 之间新增一行（保留已有他人的行，每人一行）：
   ```markdown
   - **[导师 · 杨绿野]**（2026-12-21）：从全纤维素水凝胶与柔性器件协同的视角看，这项工作为宽温域可穿戴储能提供了关键思路。
   - **[导师 · 葛翔]**（2026-12-21）：这是课题组在共轭构型解耦自放电机理上的关键一步……
   ```
   > **提示**：写完后请确保您的那一行**不在** `<!-- ... -->` 注释符号里面；`导师` 身份自动渲染为**暖琥珀金色置顶焦点卡**。
3. **保存上线**：点击页面右上角绿色按钮 **`Commit changes...`** → 再次点击 **`Commit changes`**。
   - **GitHub Actions 会在约 30 秒内自动重新编译并更新网站**，无需手动操作！

---

### 🎓 方式二：第一作者 / 在读学生提交批注（两种零门槛方式）
### Option 2: For First Authors & Students (Two Easy Ways)

#### 方法 A：直接在线填表（最简单，不会 Markdown 也能 1 分钟搞定）
1. 在图谱网页点开您的论文卡片 → 点击 **`💬 表单提批注`**（或点击仓库顶部的 **Issues → New issue → ✍️ 课题组论文点评 / 批注投稿**）。
2. 按表格填写：对应论文、您的身份（`一作` / `共同作者` / `课题组成员`）、姓名、以及您的实验心得 / 避坑记录 / 延伸思考。
3. 点击 **`Submit new issue`**，等待导师审阅合入后即自动展示（学生身份渲染为**青蓝色精致批注卡**）。

#### 方法 B：网页在线编辑并提交 Pull Request（推荐熟悉 GitHub 的同学）
1. 点击论文卡片上的 **`✍️ 在 GitHub 写点评`**，在 `<!-- AUTHOR_THOUGHTS_START -->` 下按如下格式添加一行：
   ```markdown
   - **[一作 · 姓名]**（2026-12-21）：分享本篇实验最关键的工艺细节、踩坑经验或表征技巧……
   ```
2. 点击右上角绿色 **`Commit changes...`** → **`Propose changes`** → **`Create pull request`**。
3. 葛老师在 GitHub 网页或手机端审阅后点一下 **`Merge pull request`**，约 30 秒即自动重建上线！

---

### 🔒 隐私说明 / Privacy Note
- 在本地 Obsidian 中用 `%% ... %%` 包裹的私人思考仅本地可见，编译脚本会在生成公开网页数据时**自动彻底剥离**，不会发布到公网。
- *Notes enclosed in `%% ... %%` are local-only Obsidian comments and are automatically stripped before publishing.*

---

## 📖 项目简介 / About GRAPH

### 中文简介
**GRAPH（Ge-group Research Archive & Publication Hub）** 是贵州大学材料与冶金学院**葛翔课题组**的交互式学术成果知识网络。项目以标准 **Obsidian Markdown** 为单一事实源，结合零外部 CDN 依赖的矢量交互网页引擎与 **GitHub Actions** 自动化工作流，实现“本地 Obsidian 知识管理 + 课题组协同批注 + 国内外免翻墙稳定访问”的一体化体验：

- **🎯 四大研究领域圈与跨领域交界区**：围绕 *共轭构型与超级电容器自放电调控*、*废旧锂电池绿色回收与浸出液循环*、*柔性储能器件与凝胶电解质*、*离子热与 DES 纳米材料合成* 四大方向，跨领域桥梁论文自动定位在领域圈几何交界重叠区并以双色环高亮。
- **🧭 四视图多维切换 + 两级可扩展树**：支持一键切换 **研究主题（默认） / 发表时间轴（老论文→新论文演进流） / 研究材料体系（5 大类按需展开小类） / 核心方法与构型（5 大类按需展开小类）**。
- **✨ 渐进式披露笔记与动态组合徽章**：长方框卡片直接展示第一作者、期刊缩写、年份与原英文标题；点击展开渐进式阅读抽屉（置顶课题组亲笔点评 → DOI/中英摘要/方法结论/论文脉络跳转 → 默认折叠的实验细节与性能数据）；支持 **✍️ 课题组点评**、**🎓 本科生一作**、**📰 公众号/媒体报道**、**🔥 学术被引 50+**（每半年通过 GitHub Actions 自动刷新）与 **🔀 跨领域桥梁** 徽章及多徽章复合流光特效。

### English Overview
**GRAPH (Ge-group Research Archive & Publication Hub)** is an interactive publication knowledge graph and progressive-disclosure research archive for **Prof. Xiang Ge's Research Group** at the Department of Materials and Metallurgy, **Guizhou University (GZU)**.

- **Single Source of Truth**: Pure Obsidian-compatible Markdown notes (`content/papers/*.md`) with YAML metadata, wikilinks, collapsible callouts, and automatic stripping of private `%% ... %%` comments.
- **4 Interactive Views**:
  1. **Research Themes (Default)** — 4 overlapping domain circles with cross-disciplinary bridge papers positioned at domain intersections.
  2. **Chronological Timeline** — Directed lineage arrows flowing from earlier foundational works to newer advances.
  3. **Material Systems** & **Core Methods / Architectures** — 5 clean top-level categories each, expandable on demand into fine-grained sub-categories (`Major → Sub → Paper`).
- **Prestige Badges & Composable Visual FX**: Automatic card badges & combinable glow effects for Group Insights (`✍️`), Undergraduate First-Author (`🎓`), Media/WeChat Features (`📰`), High Citations 50+ (`🔥`, auto-refreshed semi-annually via OpenAlex/Crossref/Semantic Scholar), and Cross-Domain Bridges (`🔀`).
- **Zero-CDN & Automated Publishing**: Self-contained static bundle under `site/` built automatically via GitHub Actions on every commit/merge, ready for dual deployment on GitHub Pages and China-accessible edge static hosting.

---

## 📁 仓库结构 / Repository Layout

```text
GRAPH/
├── content/
│   ├── index.md                     # 课题组主页简介
│   ├── _templates/                  # 渐进式披露 Markdown 笔记模板
│   └── papers/                      # 全部论文 Obsidian 笔记（与本地 E:\个人知识库 联接）
├── site/                            # 纯静态交互图谱网页（零外部 CDN，可直接托管）
│   ├── index.html / style.css / app.js
│   └── data/graph_data.js           # 由 scripts/build_site.ps1 自动编译生成
├── scripts/
│   ├── build_site.ps1               # 跨平台静态数据编译脚本（Windows PS 5.1 & Linux pwsh）
│   └── refresh_citations.ps1        # 半年一次学术引用数自动刷新脚本
├── .github/
│   ├── workflows/build-and-deploy.yml    # 每次提交/合并自动重建并发布 GitHub Pages
│   ├── workflows/refresh-citations.yml   # 每年 1 月 1 日与 7 月 1 日自动刷新引用数
│   └── ISSUE_TEMPLATE/paper_annotation.yml
├── DEPLOY_GUIDE.md                  # 上线与国内双线部署详细指南
└── README.md
```
