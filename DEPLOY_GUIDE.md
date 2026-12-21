# 贵州大学葛翔课题组 · 论文知识图谱网页部署与协作指南

本指南帮助您在 **5 分钟内** 通过 **GitHub Desktop** 完成上线，实现**海外 + 国内免翻墙稳定双线访问**、**Obsidian 实时同步**、以及**杨绿野老师与学生纯网页协作批注**。

---

## 第一步：将论文库实时接入您的 `E:\个人知识库`（Obsidian）

1. 双击运行：`AGY 整理\scripts\link_obsidian_vault.bat`
   - 该脚本会自动创建目录联接：`E:\个人知识库\01_已发表论文` → 本仓库的 `content\` 文件夹。
   - **安全隔离**：您在 `E:\个人知识库` 里新建的任何其他私人目录（基金、草稿、组会等）**绝不会**被 Git 追踪或上传到 GitHub；同时论文笔记中用 `%% ... %%` 包裹的私人备注会在编译网页时自动剥离。
2. 打开 Obsidian → 选择 **打开本地仓库** → 选择 `E:\个人知识库`，即可在左侧看到 `01_已发表论文`。

---

## 第二步：用 GitHub Desktop 发布到 GitHub

1. 打开电脑上的 **GitHub Desktop**（确认已登录您的账号 `Xiang-Ge-gzu`）。
2. 点击左上角 **File → Add local repository...**
3. 选择文件夹：`e:\data and softwares\资料\自己的已发表所有文章，会议，专利整理-xmol html\AGY 整理\paper-graph-site`
   - 若提示“此目录还不是 Git 仓库”，点击提示里的 **create a repository**：
     - ⚠️ **Name 必须保持默认的 `paper-graph-site` 不要改**（改了会在外面新建一个空文件夹！GitHub 上的仓库名在下一步 Publish 时再改成 `GRAPH`）
     - 不要勾选 Initialize this repository with a README，直接点击 **Create repository**。
4. 回到主界面后左侧会出现全部文件（`content/...`、`site/...` 等），填写首次提交说明（如 `init: paper knowledge graph`），点击 **Commit to main**。
5. 点击顶部 **Publish repository**：
   - 此时把 **Name** 改为 **`GRAPH`**
   - **Description** 填入双语简介
   - **取消勾选** `Keep this code private`（公开仓库才能免费使用 GitHub Pages 并让国内外同行访问）
   - 点击 **Publish repository**！

> **提示**：仓库地址将成为 `https://github.com/Xiang-Ge-gzu/GRAPH`。如果您改用了其他仓库名，只需在 `scripts/build_site.ps1` 第 7 行把默认 `-RepoUrl` 改为新地址即可。

---

## 第三步：开启 GitHub Pages（海外极速 + 永久学术兜底）

1. 在浏览器打开刚发布的仓库：`https://github.com/Xiang-Ge-gzu/GRAPH`
2. 点击顶部 **Settings** → 左侧栏 **Pages**。
3. 在 **Build and deployment → Source** 下拉框中，选择 **GitHub Actions**。
4. 切到仓库顶部 **Actions** 标签页，等待 `Build & Deploy Paper Knowledge Graph` 跑完变绿（约 30 秒），您的主站即上线：
   - 访问地址：`https://xiang-ge-gzu.github.io/GRAPH/`

---

## 第四步（可选）：接入自定义域名 / 国内边缘镜像

由于本网站已做到**零外部 CDN 依赖**，您的 **GitHub Pages 主站（`https://xiang-ge-gzu.github.io/GRAPH/`）** 在国内不翻墙环境下已实测可直接访问，**日常无需额外配置即可永久免费使用**。

如果日后希望拥有课题组专属域名（如 `gelab-gzu.cn`，约几十元/年），可将自定义域名绑定到 **GitHub Pages**，或在完成工信部 ICP 备案后接入 **腾讯云 EdgeOne / 阿里云 ESA**（输出目录填 `site`、构建命令留空、分支选 `main`；注意国内云厂商免费默认域名仅有 3 小时限时预览，必须绑定自定义域名才能长期使用）。

---

## 第五步：给杨绿野老师与学生开通「✍️ 写点评/批注」权限

### 1. 给杨绿野老师开通直接编辑权限（Collaborator）
1. 打开 GitHub 仓库 → **Settings → Collaborators → Add people**。
2. 输入杨绿野老师的 GitHub 用户名或邮箱，点击邀请；杨老师同意后即拥有直接修改权限。
3. **杨老师操作流程（0 软件安装）**：在论文网页点击 **「✍️ 在 GitHub 写点评」** → 在 `<!-- AUTHOR_THOUGHTS_START -->` 区块下加一行：
   ```markdown
   - **[导师 · 杨绿野]**（2026-12-21）：您的联合点评内容...
   ```
   → 点击右上角绿色 **Commit changes** → GitHub Actions 约 30 秒后自动重建网页上线，该论文节点自动点亮 `✍️` 徽章并置顶金色点评卡！

### 2. 学生提交批注流程（审核制，防误改）
- 学生点击论文网页的 **「✍️ 在 GitHub 写点评」**（在线编辑后点 **Propose changes → Create pull request**），或点击 **「💬 表单提批注」** 填写 Issue 表单。
- 您在 GitHub 网页/手机端收到通知后审阅无误，点一下 **Merge pull request** 即可自动重建上线！
- 下次您打开电脑的 **GitHub Desktop** 点一下 **Pull origin**，杨老师和学生写的点评就自动同步回您本地的 `E:\个人知识库\01_已发表论文` 中。

---

## 第六步：半年一次刷新 Google Scholar / 学术引用数（更新 🔥 被引 50+ 徽章）

每半年（例如每年 6 月和 12 月），可以通过以下任一方式刷新全部论文的引用数：
- **一键自动刷新（免翻墙/无验证码）**：在 PowerShell 运行：
  ```powershell
  powershell -ExecutionPolicy Bypass -File "AGY 整理\paper-graph-site\scripts\refresh_citations.ps1"
  ```
  脚本会通过开放学术库 OpenAlex 按 DOI 自动更新每篇论文的 `citations`（取原值与新值的较大值，不会误降已有 Google Scholar 数值）并自动重编图谱网页，随后在 GitHub Desktop 点 Push 即可。
- **或直接告诉 AGY**：“帮我刷新一下论文引用数并重编图谱网页”。
