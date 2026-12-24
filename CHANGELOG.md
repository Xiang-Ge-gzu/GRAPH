# Changelog / 更新日志

本文件简要记录 **GRAPH（Ge-group Research Archive & Publication Hub）** 自上线以来的每次重要更新。  
*All notable changes to the **GRAPH** repository and live site (`https://xiang-ge-gzu.github.io/GRAPH/`) are documented below.*

---

## [v2.3.1] - 2026-12-24（修复 GitHub Pages 自动部署偶发 `Found 0 artifact(s)` 失败问题）

### 中文更新摘要
- **修复 GitHub Actions 自动部署竞态问题**：将 `.github/workflows/build-and-deploy.yml` 与 `refresh-citations.yml` 按 GitHub 官方 Pages 规范拆分为独立的 **`build`** 与 **`deploy`（`needs: build`）** 两个 Job，彻底消除单 Job 内 `upload-pages-artifact` 刚结束即立刻调用 `deploy-pages` 引发的 `No artifacts named "github-pages" were found` 偶发部署失败问题。

### English Summary
- **Fixed GitHub Pages Deployment Artifact Race**: Split `build-and-deploy.yml` and `refresh-citations.yml` into separate `build` and `deploy` (`needs: build`) jobs per GitHub Pages best practices, preventing transient `Found 0 artifact(s)` failures during `actions/deploy-pages@v4`.

---

## [v2.3.0] - 2026-12-22（界面“苹果化”极简重构 + 首屏清晰放大 + 选中论文/徽章筛选共存与点击反选）

### 中文更新摘要
- **苹果 HIG 风格极简界面重构（画布占比跃升至 ~90%）**：
  - 将原上下三栏、22+ 个彩色边框按钮重构为 **单行半透明毛玻璃顶栏**（`backdrop-filter: blur(22px)`）+ **居中苹果分段控制器（Segmented Control）** + **画布内悬浮毛玻璃控件**，彻底移除第二行工具栏与底部不透明长栏，释放超 `100px` 垂直画布视野；
  - 顶栏右侧精简为仅 3 个克制控件：**Spotlight 胶囊搜索框（支持 `⌘K` / `Ctrl+K`）**、**`? 引导`** 与 **`···` macOS 磨砂弹出菜单**；将不常用的**论文索引目录、纯文本学术全览、连线智能降噪 iOS 滑动开关**以及 **X-MOL / Scholar / ResearchGate / ORCID / GitHub** 五大外链统一收纳进 `···` 菜单，零功能削减、零视觉噪点；
  - **顶部四大视图按钮与底部悬浮徽章胶囊**：保留极简中文标签与悬浮毛玻璃结构，同时恢复精致彩色边框、悬停光泽与流光阴影动效；**100% 保留**所有论文卡片的 5 种徽章与多徽章复合流光特效。
- **材料体系与方法构型大类交互升级**：
  - 点击大类卡片本体直接**锁定并高亮关联该大类下的全部论文与连线**（再次点击即可反选取消），不再强制自动展开所有细分小类导致画布拉长；
  - 大类卡片新增叠层文件夹视觉提示与高对比度 **`⊞ 展开 N 个小类 ▸`** 彩色实心按钮，让访客一眼识别“点击可按需展开细分小类”。
- **详情抽屉补齐全部双向脉络关系 + 可展开更多**：
  - 修复右侧“与课题组其他论文的关系”此前仅读取单向笔记条目而漏掉反向被引用箭头的问题（如 `2017 DES 综述` 实际关联 `14` 篇、`2023 ACS Energy Lett.` 实际关联 `12` 篇、`2026 樊宇航 JPS` 实际关联 `5` 篇）；现在完整聚合图谱全部双向连线并标注 **`← 前序` / `→ 后续` / `↔ 同期`** 方向，默认精简展示前 2 篇，并提供 **`展开查看其余 N 篇关联论文（共 M 篇）▾`** 一键展开按钮。
- **首屏“清晰阅读优先”大倍率升级**：
  - 重新标定初始舒适缩放比：大屏电脑（`≥1600px`）初始倍率跃升至 **`0.90–0.94`**（较此前放大约 **1.75×**），笔记本（`1280–1536px`）跃升至 **`0.68–0.80`**，打开即能轻松看清论文英文标题、作者与期刊名，告别大屏左右大面积留白；需要鸟瞰全部 40 篇时，随时滚轮缩小或一键点右下角 **`全览`**（再点切回 **`阅读`**）。
- **修复选中论文与徽章筛选冲突 + 新增再次点击反选**：
  - 修复此前选中某篇论文后点击底部徽章筛选无视觉反馈的问题：现在**选中论文**与**徽章筛选 / 关键词搜索**和谐共存——点击任意徽章（如 `🔥 被引 50+`、`✍️ 亲笔点评`）时，所有命中徽章的论文立刻清晰高亮，**当前选中的论文及其蓝色关联脉络与详情抽屉同步保持完整显示**；先筛徽章再逐篇点击论文浏览同样丝滑不丢高亮；
  - 新增**点击反选**：在画布卡片或目录侧栏中**再次点击已选中的论文**，即可直接取消选中并收起详情抽屉；
  - 同步更新游戏式新手引导 4 区聚光灯，精准适配苹果化新布局。

### English Summary
- **Apple HIG UI Overhaul (~90% Canvas-First Layout)**: Consolidated 3 stacked bars and 22+ competing buttons into a single frosted-glass top bar with an Apple Segmented Control, compact `⌘K` Spotlight search, `?` guide trigger, and a macOS frosted `···` popover menu housing the paper directory, static catalog, iOS-style edge-mode toggle, and all 5 academic profile links; moved badge filtering and zoom controls into sleek floating glass canvas docks while preserving all composable paper-card badge FX unchanged.
- **Readable-First Initial Zoom**: Increased initial desktop zoom to `~0.90–0.94` (~1.75× larger than before) and laptop zoom to `~0.68–0.80` so English paper titles are crisp immediately on load, with 1-click `全览 / 阅读` toggle in the bottom-right zoom pill.
- **Badge Filter × Selection Coexistence & Click-Again Deselect**: Fixed badge filtering being masked while a paper is selected (matching badge papers and the selected paper + its edges now stay brightly visible together) and enabled clicking an already-selected paper again to deselect and close the drawer.

---

## [v2.2.0] - 2026-12-22（英文全称品牌标题 + 游戏式新手指引 + 笔记本/手机多端升级）

### 中文更新摘要
- **左上角主标题升级为 `GRAPH` 英文全称**：主标题改为 **`GRAPH · Ge-group Research Archive & Publication Hub`**（首字母 **G/R/A/P/H** 蓝青微高亮），第二行紧凑保留 **`贵州大学葛翔课题组`** + 论文数与实时访客徽章，在大屏、`1536px`（125% 缩放本）、`1280px` 笔记本与手机端均整洁不折行/不截断。
- **游戏式新手指引（`🧭 新手引导`）**：在工具栏新增醒目橙金色引导按钮（首次访问带柔和脉冲提示，点击后记入 `localStorage` 停止脉冲、随时可重看）。点击后背景平滑暗淡，通过纯 SVG 镂空遮罩高亮框出页面四大核心区（上方四大视图、右上学术主页与工具栏、中央交互论文区、下方徽章筛选区）并以简洁说明卡片标注玩法（桌面端默认一屏全景同时框出 4 区并支持切换分步聚光灯；手机端自动采用 1/4 → 4/4 分步引导）。
- **笔记本大视野减负**：在 `≤1560px` 笔记本屏幕下压缩顶栏/工具栏/底栏严格保持单行不折行（立刻腾出约 115px 中间画布高度），并移除底部不可点击的“✨ 多徽章 = 复合流光特效”提示；右侧详情抽屉改为 `380–520px` 自适应宽度。
- **全视图 1.35× 舒适初始放大 + 4 列宽屏矩阵**：打开网页及点击顶部 4 个分类卡片切换视图时，均自动采用约 **1.35× 舒适阅读倍率**（其中时间轴优先聚焦右侧 2022–2026 近 5 年高产区，材料与方法视图右侧升级为更贴合宽屏的 **4 列矩阵**）；点击工具栏 **`⌖ 全览`** 随时可退回 100% 全局鸟瞰视图。
- **手机端“上下分屏 + 自动聚焦连线”半屏抽屉**：手机端（≤900px）单击论文卡片不再全屏遮挡图谱，而是以类地图软件的 **52% 底部可上拉抽屉**立刻展示全文详情（**零额外点击**），同时**上半屏 48% 实时自动居中框选该论文及其高亮蓝色关联连线**；上滑顶部把手或点 **`⤢ 全屏`** 可随时展开 92% 全屏沉浸阅读，下滑或点 **`⤡ 看连线`** 即回分屏。
- **按钮微调、英文标题悬停与化学式规范化**：将工具栏 **`☰ 目录`** 调整至 **`📄 学术全览`** 之前；悬停论文卡片预览窗新增完整原版英文标题，悬停左上角 `GRAPH` 标题弹出完整英文缩写浮窗；全量排查并清理了 13 篇笔记中的原始 LaTeX 公式（统一为标准 Unicode 化学/数学符号），并在前端新增零 CDN LaTeX 兜底渲染。
- **更清晰的角色按钮与学生零账号批注弹窗**：
  - 详情页操作按钮更名为 **`✍️ 导师在 GitHub 提交点评`**、**`✍️ 导师补充点评`** 与 **`🎓 学生写点评 / 改内容`**。
  - 点击 **`🎓 学生写点评 / 改内容`** 直接在网页内弹出免账号投稿卡片（自动锁定当前论文），支持一键复制标准 `姓名：内容` 格式发微信/QQ 给葛老师或杨老师、一键打开邮箱发给 `xge@gzu.edu.cn`，同时保留 GitHub Issue 入口及腾讯问卷/金山表单一键接入配置位。
- **全端（大屏 / 笔记本 / 手机）交互深度体检与修复**：
  - 修复拖拽画布查看关联连线时误触发背景点击导致详情抽屉关闭的交互问题（桌面与手机双端均支持边看详情边自由拖动画布）；
  - 修复手机端弹出软键盘搜索/写批注触发 `resize` 重置缩放位置的问题，修复 `＋`/`－` 按钮按左上角缩放漂移的问题（改为围绕可视中心平稳缩放）；
  - 桌面/笔记本端点击靠右论文时自动左移画布避开抽屉遮挡，切换论文自动将详情页滚动回顶部；手机端从 `☰ 目录` 选论文自动收起目录、目录底部新增 `📄 学术全览` 入口、切换视图自动重新框选当前论文连线；
  - 紧凑顶栏适配延伸至 `1560px`（兼容 Windows 1080p @ 125% 缩放并预留线上实时访客数徽章宽度）；清除悬停预览窗与 `papers.html` 中残留的 `**` 原始 Markdown 符号及无日期点评的空括号 `（）`，并补齐 `papers.html` 手机端自适应排版。

### English Summary
- **Laptop Ergonomics & Reclaimed Canvas**: Enforced single-row compact top/bottom bars below `1560px` (reclaiming ~115px height even with the live visitor pill), removed the non-clickable bottom combo-FX hint, switched Materials/Methods paper matrix to 4-column landscape, and made the detail drawer responsive (`380–520px`).
- **1.35× Comfort Initial Zoom & Multi-Device Polish**: Opening the site or switching views defaults to a readable ~1.35× comfort zoom (Timeline spotlights recent 2022–2026 years; toolbar **`⌖ 全览`** restores 100% overview). Fixed drag-vs-click drawer closing, center-anchored zoom buttons, mobile soft-keyboard resize reset, mobile half-screen split bottom sheet (52% details + 48% auto-framed lineage), raw `**` Markdown in tooltips/`papers.html`, and empty date parentheses.
- **Zero-GitHub-Account Student Submission Modal**: Renamed action buttons to distinguish Advisor GitHub editing vs. Student contribution and added an in-page zero-account modal with 1-click WeChat/QQ formatted copy, pre-filled email (`xge@gzu.edu.cn`), GitHub Issue link, and optional external Chinese form URL hook.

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
