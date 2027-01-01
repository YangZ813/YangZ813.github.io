/*
 * 站点构建脚本（零依赖，Node 18+）
 *   node src/build.mjs           构建到 docs/
 *   node src/build.mjs --drafts  连同草稿一起构建（本地预览用）
 * 流程：读取 posts/*.md → 解析 front matter → 渲染 Markdown → 套模板 → 输出静态站到 docs/
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from './config.mjs';
import { renderMarkdown, makePostMap } from './markdown.mjs';
import {
  renderHome,
  renderPost,
  renderArchive,
  renderTagsIndex,
  renderTagPage,
  renderSearch,
  renderPage,
  render404,
  tagUrl,
  postUrl,
} from './templates.mjs';
import {
  escapeXml,
  escapeHtml,
  makeExcerpt,
  stripMarkdown,
  countWords,
  readingMinutes,
  toRfc822,
  dateParts,
  pad2,
} from './util.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const POSTS_DIR = path.join(ROOT, 'posts');
const PAGES_DIR = path.join(ROOT, 'pages');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(ROOT, 'docs');

const args = new Set(process.argv.slice(2));
const INCLUDE_DRAFTS = args.has('--drafts');

/* ------------------------------ front matter ------------------------------ */

function unquote(s) {
  s = s.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"');
  }
  return s;
}

function parseScalar(raw) {
  const v = raw.trim();
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((x) => unquote(x));
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  return unquote(v);
}

function parseFrontMatter(raw) {
  const src = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: src };
  const data = {};
  let key = null;
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (kv) {
      key = kv[1];
      data[key] = kv[2].trim() === '' ? [] : parseScalar(kv[2]);
    } else if (/^\s*-\s+/.test(line) && key) {
      if (!Array.isArray(data[key])) data[key] = [];
      data[key].push(unquote(line.replace(/^\s*-\s+/, '')));
    }
  }
  return { data, body: src.slice(m[0].length) };
}

function normalizeDate(value, fileName) {
  let s = typeof value === 'string' ? value.trim().replace(/\//g, '-') : '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const fromName = /^(\d{4}-\d{2}-\d{2})/.exec(fileName);
    if (fromName) s = fromName[1];
  }
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) {
    throw new Error(`文章 ${fileName} 缺少合法日期（front matter 的 date 或文件名前缀 YYYY-MM-DD）`);
  }
  return s.slice(0, 10);
}

function slugFromFile(fileName) {
  return fileName.replace(/\.md$/i, '').replace(/^\d{4}-\d{2}-\d{2}-?/, '') || 'post';
}

/* ------------------------------ 输出工具 ------------------------------ */

const written = [];
function writeOut(relPath, content) {
  const target = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
  written.push(relPath);
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

/* ------------------------------ 读取文章 ------------------------------ */

function loadPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.toLowerCase().endsWith('.md'));
  const metas = [];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
    const { data, body } = parseFrontMatter(raw);
    const base = file.replace(/\.md$/i, '');
    let slug = data.slug ? String(data.slug) : slugFromFile(file);
    slug = slug.trim().replace(/\s+/g, '-');
    const date = normalizeDate(data.date, file);
    const isDraft = data.draft === true || data.draft === 'true';
    if (isDraft && !INCLUDE_DRAFTS) continue;
    const tags = Array.isArray(data.tags)
      ? data.tags.map((t) => String(t).trim()).filter(Boolean)
      : data.tags
        ? [String(data.tags).trim()]
        : [];
    metas.push({
      file,
      base,
      slug,
      url: postUrl(slug),
      title: data.title ? String(data.title) : slug,
      date,
      tags,
      summary: data.summary ? String(data.summary) : '',
      layout: data.layout ? String(data.layout) : '',
      draft: isDraft,
      body: body.replace(/^\n+/, ''),
    });
  }

  /* 重复 slug 检查 */
  const seen = new Map();
  for (const m of metas) {
    if (seen.has(m.slug)) {
      throw new Error(`文章 slug 重复：${m.file} 与 ${seen.get(m.slug)} 都得到 "${m.slug}"，请在 front matter 用 slug 字段区分`);
    }
    seen.set(m.slug, m.file);
  }

  /* 按日期倒序（同日按标题） */
  metas.sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title, 'zh') : a.date < b.date ? 1 : -1));

  const postMap = makePostMap(metas);
  return metas.map((m) => {
    const { html, toc } = renderMarkdown(m.body, { posts: postMap });
    /* 交互长卷（layout: story）的正文是 HTML/SVG，不参与字数与纯文本抽取 */
    const isStory = m.layout === 'story';
    const plain = isStory ? m.summary : stripMarkdown(m.body);
    const words = countWords(plain);
    return {
      ...m,
      html,
      toc,
      plain,
      words,
      minutes: readingMinutes(plain),
      excerpt: isStory ? makeExcerpt(m.summary, '') : makeExcerpt(m.summary, m.body),
    };
  });
}

/* ------------------------------ 页面数据收集 ------------------------------ */

function collectPages() {
  const result = [];
  if (!fs.existsSync(PAGES_DIR)) return result;
  for (const file of fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(PAGES_DIR, file), 'utf8');
    const { data, body } = parseFrontMatter(raw);
    const slug = file.replace(/\.md$/i, '');
    const { html, toc } = renderMarkdown(body.replace(/^\n+/, ''));
    result.push({
      file,
      slug,
      title: data.title ? String(data.title) : slug,
      summary: data.summary ? String(data.summary) : '',
      eyebrow: data.eyebrow ? String(data.eyebrow) : 'ABOUT',
      active: data.active ? String(data.active) : 'about',
      order: Number(data.order) || 99,
      url: slug === 'index' ? '/about/' : `/${slug}/`,
      html,
      toc,
    });
  }
  return result.sort((a, b) => a.order - b.order);
}

/* ------------------------------ 主流程 ------------------------------ */

function build() {
  const t0 = Date.now();
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const posts = loadPosts();
  const pages = collectPages();

  /* 标签统计 */
  const tagMap = new Map();
  for (const p of posts) {
    for (const t of p.tags) tagMap.set(t, (tagMap.get(t) || 0) + 1);
  }
  const tags = [...tagMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'));
  const totalTags = tags.length;
  const latestDate = posts.length ? posts[0].date : '';

  /* 首页分页 */
  const pageSize = Math.max(1, site.pageSize || 6);
  const totalPages = Math.max(1, Math.ceil(posts.length / pageSize));
  for (let page = 1; page <= totalPages; page++) {
    const slice = posts.slice((page - 1) * pageSize, page * pageSize);
    const html = renderHome({ site, posts: slice, page, totalPages, totalPosts: posts.length, tagCount: totalTags, latestDate });
    writeOut(page === 1 ? 'index.html' : `page/${page}/index.html`, html);
  }

  /* 文章页（上一篇 = 更早，下一篇 = 更新） */
  posts.forEach((post, idx) => {
    const html = renderPost({ site, post, prev: posts[idx + 1] || null, next: posts[idx - 1] || null });
    writeOut(`posts/${post.slug}/index.html`, html);
  });

  /* 归档 / 标签 / 搜索 */
  writeOut('archive/index.html', renderArchive({ site, posts }));
  writeOut('tags/index.html', renderTagsIndex({ site, tags }));
  for (const t of tags) {
    const list = posts.filter((p) => p.tags.includes(t.name));
    writeOut(`tags/${t.name}/index.html`, renderTagPage({ site, tag: t.name, posts: list, totalTags }));
  }
  writeOut('search/index.html', renderSearch({ site }));

  /* 独立页面 */
  for (const pg of pages) {
    writeOut(pg.slug === 'index' ? 'about/index.html' : `${pg.slug}/index.html`, renderPage({ site, page: pg }));
  }

  /* 404 */
  writeOut('404.html', render404({ site }));

  /* 搜索索引 */
  const searchIndex = posts.map((p) => ({
    title: p.title,
    url: p.url,
    date: p.date,
    tags: p.tags,
    minutes: p.minutes,
    summary: p.excerpt,
    text: p.plain.slice(0, 4000),
  }));
  writeOut('search-index.json', JSON.stringify(searchIndex));

  /* RSS */
  writeOut('feed.xml', renderFeed(posts));

  /* sitemap */
  const urls = [];
  const latest = latestDate || new Date().toISOString().slice(0, 10);
  urls.push({ loc: '/', lastmod: latest, priority: '1.0' });
  for (let page = 2; page <= totalPages; page++) urls.push({ loc: `/page/${page}/`, lastmod: latest, priority: '0.3' });
  for (const p of posts) urls.push({ loc: p.url, lastmod: p.date, priority: '0.8' });
  urls.push({ loc: '/archive/', lastmod: latest, priority: '0.6' });
  urls.push({ loc: '/tags/', lastmod: latest, priority: '0.5' });
  for (const t of tags) urls.push({ loc: tagUrl(t.name), lastmod: latest, priority: '0.4' });
  urls.push({ loc: '/search/', lastmod: latest, priority: '0.4' });
  for (const pg of pages) urls.push({ loc: pg.url, lastmod: latest, priority: '0.5' });
  writeOut(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${escapeXml(site.url + u.loc)}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`)
      .join('\n')}\n</urlset>\n`
  );

  writeOut('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
  writeOut('.nojekyll', '');

  /* 静态资源 */
  if (fs.existsSync(PUBLIC_DIR)) copyDir(PUBLIC_DIR, OUT_DIR);

  const ms = Date.now() - t0;
  console.log(`\n  淡墨留痕 · 构建完成（${ms} ms）`);
  console.log(`  文章 ${posts.length} 篇 · 标签 ${tags.length} 个 · 分页 ${totalPages} 页 · 文件 ${written.length} 个 → docs/\n`);
  if (!posts.length) console.log('  提示：posts/ 里还没有文章，首页会显示空列表。\n');
}

/* ------------------------------ RSS ------------------------------ */

function cdata(s) {
  return `<![CDATA[${String(s).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

function renderFeed(posts) {
  const items = posts
    .slice(0, 20)
    .map(
      (p) => `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(site.url + p.url)}</link>
      <guid isPermaLink="true">${escapeXml(site.url + p.url)}</guid>
      <pubDate>${toRfc822(p.date)}</pubDate>
      <description>${cdata(p.excerpt)}</description>
      <content:encoded>${cdata(
        p.layout === 'story'
          ? `<p>${escapeHtml(p.summary)}</p><p><a href="${escapeXml(site.url + p.url)}">打开互动长卷 →</a></p>`
          : p.html
      )}</content:encoded>
${p.tags.map((t) => `      <category>${escapeXml(t)}</category>`).join('\n')}
    </item>`
    )
    .join('\n');

  const lastBuild = posts.length ? toRfc822(posts[0].date) : toRfc822(new Date().toISOString().slice(0, 10));
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(site.title)}</title>
    <link>${escapeXml(site.url + '/')}</link>
    <atom:link href="${escapeXml(site.url)}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(site.description)}</description>
    <language>${escapeXml(site.lang)}</language>
    <copyright>© ${site.since} ${escapeXml(site.author.name)}</copyright>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <generator>danmo-liuhen static builder</generator>
${items}
  </channel>
</rss>
`;
}

build();
