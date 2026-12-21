# Changelog / 更新日志

本文件简要记录 **GRAPH（Ge-group Research Archive & Publication Hub）** 自上线以来的每次重要更新。  
*All notable changes to the **GRAPH** repository and live site (`https://xiang-ge-gzu.github.io/GRAPH/`) are documented below.*

---

## [v2.0.0] - 2026-12-21（全量 40 篇入库 · 交互与移动端全面升级）

### 中文更新摘要
- **全量 40 篇论文补齐**：在首批 9 篇试点基础上，逐篇精读剩余 31 篇 PDF，补齐 GZU 29 篇 + Before GZU 11 篇（共 **40 篇**，与 X-MOL 主页完全对齐），构建 **83 条**按时间由老到新指向的演进脉络关系与 **8 篇**跨领域交界桥梁论文。
- **实时学术引用数更新**：通过 OpenAlex / Crossref / Semantic Scholar 自动补齐全部 40 篇引用数，点亮 **9 篇** `🔥 被引 50+` 论文（含 `2022 黄凤愉 ACS Omega` 三徽章炫彩流光卡）。
- **底部统一可点击徽章栏**：移除顶部重复徽章筛选按钮，将底部徽章栏升级为直接可点击的一键筛选条（再点一次还原全部），主画布视野更开阔。
- **40 篇大容量排布与连线降噪**：
  - 研究主题四大圆圈按篇数动态扩容（3 列自适应网格 + 52px 醒目领域标题），40 张卡片零重叠、零溢出。
  - 材料体系与核心方法视图右侧改为按大类聚类排序的 **3 列紧凑矩阵**。
  - 新增顶部 **`🔗 连线：智能降噪 / 全部显示`** 开关，默认淡化背景连线、悬停/点选任意卡片或分类即时高亮专属脉络。
- **手机 / 微信端全面适配**：新增单指拖拽平移、双指捏合缩放与窄屏横滑顶栏/底栏。
- **异步免注册访问统计**：顶部徽标旁新增双源容错访客计数器（`👁️ 访问 PV · 访客 UV`，Vercount 主源 + 不蒜子自动兜底，本地预览不触发、加载失败自动隐藏、零阻塞）。
- **自动化部署修复**：修复半年定时刷新引用工作流（`refresh-citations.yml`），确保自动更新引用数后同步重新部署 GitHub Pages；新增 `CHANGELOG.md` 与双语快捷导航版 `README.md`。

### English Summary
- **Full 40-Paper Knowledge Graph**: Added progressive-disclosure Obsidian notes for all remaining 31 PDFs (40/40 matching X-MOL, spanning 2013–2026), with 83 chronological lineage edges and 8 cross-domain bridge papers.
- **Live Citation Enrichment**: Fetched real citation counts across all 40 DOIs via Crossref/OpenAlex/Semantic Scholar, lighting up 9 `🔥 Cited 50+` papers.
- **Unified Bottom Clickable Badge Bar**: Removed redundant top badge pills and made the bottom badge legend directly clickable to filter papers.
- **40-Paper Layout & Smart Edge Decluttering**: Dynamic theme-circle auto-sizing, 3-column clustered paper matrix in Materials/Methods views, and a `Smart / All` edge toggle with zero-lag hover highlighting.
- **Mobile & WeChat Touch Support**: Added single-finger pan, two-finger pinch-zoom, and responsive scrollable narrow-screen bars.
- **Resilient Visit Counter**: Added a non-blocking header visit pill (`PV / UV`) powered by Vercount with automatic Busuanzi fallback (live web only, gracefully hidden if blocked).
- **CI & Docs**: Added automatic GitHub Pages deployment to `refresh-citations.yml`, TLS 1.2 hardening in `refresh_citations.ps1`, `CHANGELOG.md`, and quick-nav bilingual `README.md`.

---

## [v1.0.0] - 2026-12-21（首次发布上线 / Initial Public Release）

### 中文更新摘要
- 正式建立 `Xiang-Ge-gzu/GRAPH` 公开仓库并上线 GitHub Pages（`https://xiang-ge-gzu.github.io/GRAPH/`），实现国内免翻墙零外部 CDN 直连访问。
- 上线首批 9 篇试点论文（覆盖四大研究领域圈与跨领域交界区）、四视图切换（研究主题 / 时间轴 / 5 大材料类 / 5 大方法类按需展开小类）、渐进式披露阅读抽屉与多徽章复合视觉特效。
- 打通本地 `E:\个人知识库\01_已发表论文` Obsidian 目录联接、`%% ... %%` 私人备注自动剥离、GitHub Actions 每次推送自动编译部署，以及导师（葛翔、杨绿野）直编与学生 Issue/PR 协同批注流程。

### English Summary
- Initialized public repository `Xiang-Ge-gzu/GRAPH` and deployed the zero-CDN static site to GitHub Pages (`https://xiang-ge-gzu.github.io/GRAPH/`).
- Launched 9 pilot papers across 4 research themes, 4 interactive views with 2-level expandable Material/Method trees, progressive-disclosure reading drawer, composable badge FX, Obsidian vault junction integration, private `%% ... %%` stripping, and web-based advisor/student annotation workflows.
