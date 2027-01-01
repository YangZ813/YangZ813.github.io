# 淡墨留痕

> 落笔成文，留一点痕。 —— 一个纯静态的中文文章发布站，托管于 GitHub Pages。

线上地址：<https://yangz813.github.io/>

## 特色

- **纯静态、零依赖**：Node 脚本自己完成 front matter 解析、Markdown 渲染与模板拼装，`package.json` 里没有任何第三方依赖，构建一次不到 1 秒。
- **写 Markdown 就是写文章**：`posts/` 下新增一个 `.md` 文件即可；支持标题锚点、目录、表格、代码块（带复制按钮）、引用、嵌套/任务列表、图片图注、`==高亮==`，以及 `[文章](2027-01-01-kaipian.md)` 形式的站内互链。
- **完整的站点能力**：首页分页、文章页、归档（按年）、标签云与标签页、全文搜索、关于页、404 页，以及 RSS、sitemap、robots。
- **阅读体验**：宣纸底色 + 宋体标题 + 朱砂印章，自动适配明暗两套主题（可手动切换并记住偏好），带阅读进度条、目录滚动高亮、回到顶部。
- **自动部署**：推送到 `main` 即由 GitHub Actions 构建并发布到 GitHub Pages。

## 目录结构

```
├─ posts/                文章源文件（Markdown + front matter）
├─ pages/about.md        独立页面（关于）
├─ public/               静态资源源目录（原样复制到 docs/）
│  ├─ assets/css/style.css
│  ├─ assets/js/site.js
│  ├─ assets/img/
│  └─ favicon.svg
├─ src/
│  ├─ config.mjs         站点配置（名称、标语、导航、作者、分页大小…）
│  ├─ markdown.mjs       Markdown 渲染器
│  ├─ templates.mjs      页面模板
│  ├─ util.mjs           文本 / 日期 / 转义工具
│  └─ build.mjs          构建入口：输出静态站到 docs/
├─ scripts/
│  ├─ new-post.mjs       新建文章脚手架（npm run new）
│  └─ preview.mjs        本地预览服务器（npm run dev）
├─ docs/                 构建产物（已加入 .gitignore，由 CI 生成）
└─ .github/workflows/pages.yml
```

## 写一篇文章

```bash
# 1. 新建（标题后的选项都可以省略）
npm run new -- "巷口的桂花香" --tags 随笔,岁时 --slug guihua

# 2. 本地预览：构建 + 启动 http://localhost:4173
npm run dev

# 3. 提交并推送，等待 Actions 自动发布
git add . && git commit -m "新文章：巷口的桂花香" && git push
```

### front matter 字段

| 字段 | 必填 | 说明 |
| --- | :---: | --- |
| `title` | 是 | 文章标题 |
| `date` | 是 | 发布日期 `YYYY-MM-DD`，决定排序 |
| `tags` | 否 | 标签数组，如 `[随笔, 岁时]` |
| `summary` | 否 | 摘要，用于列表、搜索与分享描述；不填则自动截取正文开头 |
| `slug` | 否 | 链接名，默认取文件名去掉 `YYYY-MM-DD-` 前缀 |
| `draft` | 否 | `true` 时正常构建会被跳过，仅 `node src/build.mjs --drafts` 可见 |
| `layout` | 否 | 填 `story` 时启用「交互长卷」版式（见下） |

文件名建议用 `YYYY-MM-DD-slug.md`，例如 `posts/2027-01-02-guihua.md` → `/posts/guihua/`。

### 交互长卷（`layout: story`）

正文用 `<story>…</story>` 包住一段**原样输出**的 HTML / SVG / CSS / JS，构建时不做 Markdown 解析，可做整屏滚动的互动文章（参考 `posts/2027-01-01-yangnian.md`）：

- front matter 里加一行 `layout: story`，页面会去掉侧栏目录与 760px 限宽，长卷铺满整屏；
- `<story>` 里的样式请统一加 `.yg` 类前缀并写成 `.yg .xxx { … }`，避免影响站点其他页面；
- 长卷内的文字不会进入搜索索引与 RSS 正文（RSS 只保留 `summary` 与原文链接），摘要请写在 `summary` 字段里。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 构建到 `docs/` |
| `npm run build -- --drafts` | 连同草稿一起构建（本地查看用） |
| `npm run dev` | 构建并启动本地预览（默认 4173 端口，可 `npm run dev -- 8080` 改端口） |
| `npm run new -- "标题"` | 新建文章 |

## 自定义

- **站点信息**：改 `src/config.mjs` 里的站名、标语、简介、作者、导航、`pageSize`、`site.url`。
- **配色与字体**：`public/assets/css/style.css` 顶部 `:root`（浅色）与 `:root[data-theme="dark"]`（深色）两组变量。
- **页面模板**：`src/templates.mjs`。
- **更换仓库名或改用子路径**：若部署在 `https://<用户名>.github.io/<仓库名>/`，需把模板与脚本中的根路径 `/assets/...`、`/posts/...` 改成带仓库前缀的路径，并把 `config.mjs` 的 `url` 改为完整地址。

## 部署到 GitHub Pages

1. 把本仓库推送到 GitHub，仓库名为 `<用户名>.github.io`（用户主页站点，访问路径为根域名）；若用其他仓库名，站点位于 `https://<用户名>.github.io/<仓库名>/`。
2. 打开仓库 **Settings → Pages**，在 **Build and deployment** 中把 **Source** 设为 **GitHub Actions**（工作流里已带 `enablement: true`，首次运行也可能自动开启）。
3. 向 `main` 分支推送（或在 **Actions** 页手动运行 *Deploy to GitHub Pages*），等待构建完成，访问 `https://<用户名>.github.io/`。

> `docs/` 是构建产物且已忽略提交，站点内容由 CI 从 `posts/` 实时生成，不需要把产物提交进仓库。

## 许可

站点文字内容版权归作者所有，转载请注明出处；构建脚本与样式可自由取用改造。
