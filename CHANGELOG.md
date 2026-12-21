# Changelog / 更新日志

本文件简要记录 **GRAPH（Ge-group Research Archive & Publication Hub）** 自上线以来的每次重要更新。  
*All notable changes to the **GRAPH** repository and live site (`https://xiang-ge-gzu.github.io/GRAPH/`) are documented below.*

---

## [v2.1.1] - 2026-12-21（批注解析升级为极简免符号自然写法）

### 中文更新摘要
- **批注语法大幅简化**：升级 `scripts/build_site.ps1` 的亲笔点评解析器，现在直接在批注区写 `葛翔：内容`、`杨绿野：内容`、`姓名：内容`、或完全不加前缀直接写文字，均可自动识别导师/成员身份并正确渲染金色/青蓝色置顶卡片（100% 兼容原有 `- **[导师 · 姓名]**（日期）：内容` 完整格式，也容错中文句号 `。` 与空格）；同步更新 `README.md` 协作指引。
- **补充 Google / Bing 站点验证文件**：完成 Google Search Console 与 Bing Webmaster Tools 所有权验证。

### English Summary
- **Frictionless Natural-Language Insights Parser**: Upgraded `scripts/build_site.ps1` to accept plain `Name: insight` lines (e.g., `葛翔：...`, `杨绿野：...`) and prefix-free prose while staying 100% backward-compatible with structured tags.
- **Search Verification**: Added Google Search Console & Bing Webmaster verification files.

---

## [v2.1.0] - 2026-12-21（搜索引擎 SEO + AI 检索优化 GEO 全家桶）

### 中文更新摘要
- **学者与成果结构化数据（Schema.org JSON-LD）**：自动向 `index.html` 注入 `Person`（贵州大学材料与冶金学院 · 葛翔 / Xiang Ge）+ `sameAs` 跨平台学术身份互认 + 全部 40 篇 `ScholarlyArticle` 结构化图谱，优化 `<title>`、`<meta description>` 与 OpenGraph 分享卡片，大幅提升搜索“贵州大学 葛翔”时的识别权重。
- **纯静态零 JS 学术全览页（`site/papers.html`）**：每次编译自动生成全部 40 篇论文的中英文标题、摘要、DOI、核心贡献与媒体报道静态页面（顶栏新增 **`学术全览`** 入口，每篇可一键跳回交互图谱），彻底解决纯 JS 画布对搜索引擎和 AI 爬虫“空白”的短板，同时方便同行全文搜索与打印。
- **AI 知识索引与站点地图**：自动生成面向 ChatGPT / Gemini / DeepSeek / Kimi / 豆包等大模型的 **`site/llms.txt`**，以及供 Google / Bing / 百度提交的 **`site/sitemap.xml`（43 条 URL）** 与 **`site/robots.txt`**，并附带 `<noscript>` 纯语义兜底。
- **再增 2 篇国际/中文媒体报道（`📰` 增至 9 篇、19 条真实直链）**：补齐 `2022 李太佰 J. Energy Chem.` 的 **AAAS EurekAlert! 国际科技新闻通稿**（同时集齐 `🔥 159 + 📰 + 🔀` 三徽章炫彩流光卡！）及 `2026 樊宇航 J. Power Sources` 的 **生物通**报道。
- **访客统计国内线路增强**：访问量计数器新增 `cn.vercount.one` 国内镜像作为第一顺位，构成三源自动接力（`cn.vercount.one` → `events.vercount.one` → `busuanzi`）。
- **新增非商业开源许可协议（`LICENSE`）**：正式采用 **CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享 4.0）**，明确声明本项目源码与研究笔记仅限非商业学术交流，严禁任何商业用途，并在 `README.md`、`papers.html` 与 `llms.txt` 同步展示许可声明。

### English Summary
- **SEO & Schema.org JSON-LD**: Auto-injected structured `Person` (Prof. Xiang Ge, Guizhou University), `sameAs` academic identity graph, and all 40 `ScholarlyArticle` entries into `index.html`, alongside optimized `<title>`, meta tags, OpenGraph cards, and `<noscript>` fallback.
- **Zero-JS Static Academic Catalog (`site/papers.html`)**: Auto-generated a full static HTML archive of all 40 publications (accessible via the header **学术全览** link) with deep links back into the interactive graph.
- **AI / Search Crawler Assets**: Auto-generated `site/llms.txt` for LLM/AI search engines plus `site/sitemap.xml` (43 URLs) and `site/robots.txt`.
- **Media Coverage Expanded to 9 Papers (19 verified URLs)**: Added AAAS EurekAlert! press release for 2022 *J. Energy Chem.* (unlocking a 3-badge prism foil card: `🔥 159 + 📰 + 🔀`) and eBiotrade report for 2026 *J. Power Sources*.
- **China Visit Counter Fallback**: Added `cn.vercount.one` ahead of `events.vercount.one` and Busuanzi for faster domestic loading.
- **Non-Commercial License (`LICENSE`)**: Added **CC BY-NC-SA 4.0** bilingual license strictly prohibiting commercial use while permitting non-commercial academic sharing with attribution.

---

## [v2.0.1] - 2026-12-21（补齐媒体/公众号报道 + 自动防缓存机制）

### 中文更新摘要
- **扩充公众号/媒体报道链接（3 篇 → 7 篇，共 17 条真实直链）**：新增 4 篇论文报道（`2026 郭启会 JES`、`2026 刘雄 JES`、`2023 闫小辉 Carbon Neutralization` Wiley 官方 MaterialsViewsChina、`2021 闫小辉 Energy Storage Mater.` 贵大研究生院/搜狐/网易），并为原有 3 篇补齐贵大新闻网、贵大研究生院、科路得 Canrd 与网易订阅等权威来源。
- **彻底解决浏览器旧缓存问题**：`scripts/build_site.ps1` 每次编译自动为 `style.css`、`graph_data.js`、`app.js` 附加 `?v=时间戳` 防缓存版本号，推送部署后电脑和微信端即刻刷新，不再受 GitHub Pages 10 分钟旧缓存影响。

### English Summary
- **Expanded Media/WeChat Links (3 → 7 papers, 17 verified URLs)**: Added verified media coverage for 4 more papers (2026 *J. Energy Storage* ×2, 2023 *Carbon Neutralization* via Wiley MaterialsViewsChina, 2021 *Energy Storage Mater.*) and enriched GZU/media mirrors for 3 existing papers.
- **Automatic Cache-Busting**: `scripts/build_site.ps1` now stamps `?v=<timestamp>` on CSS/JS/data references in `site/index.html` on every build so browsers load new deployments immediately without manual hard-reloads.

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
