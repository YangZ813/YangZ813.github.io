/* 页面模板：所有页面共用同一套骨架，输出纯静态 HTML */
import {
  escapeHtml as esc,
  formatDateCN,
  formatDateParts,
  formatMonthDay,
  formatDateDot,
  dateParts,
  pad2,
} from './util.mjs';

export const tagUrl = (tag) => '/tags/' + encodeURIComponent(tag) + '/';
export const postUrl = (slug) => '/posts/' + slug + '/';

/* ---------------- 图标（内联 SVG，无外部依赖） ---------------- */
const ICON = {
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

const BRAND_SEAL = '<span class="brand-seal" aria-hidden="true">痕</span>';

/* ---------------- 头部 <head> ---------------- */
function renderHead(site, { title, description, path, type = 'website', image = '', jsonLd = '' }) {
  const isHome = !title;
  const fullTitle = isHome ? `${site.title} · ${site.tagline}` : `${title} · ${site.title}`;
  const desc = description || site.description;
  const canonical = site.url + path;
  const ogImage = image ? (image.startsWith('http') ? image : site.url + image) : '';
  return `
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="keywords" content="${esc(site.keywords.join(','))}">
  <meta name="author" content="${esc(site.author.name)}">
  <meta name="theme-color" content="#f3f6ff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#080b16" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="alternate" type="application/rss+xml" title="${esc(site.title)}" href="/feed.xml">
  <meta property="og:site_name" content="${esc(site.title)}">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:locale" content="zh_CN">
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
  <meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${esc(fullTitle)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <link rel="stylesheet" href="/assets/css/style.css">
  <script>(function(){try{var t=localStorage.getItem('dm-theme');if(t!=='dark'&&t!=='light'){t='dark';}document.documentElement.dataset.theme=t;}catch(e){}})();</script>${jsonLd ? `\n  <script type="application/ld+json">${jsonLd}</script>` : ''}`;
}

/* ---------------- 顶部导航 ---------------- */
function renderHeader(site, active) {
  const links = site.nav
    .map(
      (n) =>
        `<a class="nav-link${n.key === active ? ' is-active' : ''}" href="${n.href}"${n.key === active ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`
    )
    .join('\n      ');
  return `
  <a class="skip" href="#main">跳到正文</a>
  <header class="site-header" id="siteHeader">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="${esc(site.title)} 首页">
        ${BRAND_SEAL}
        <span class="brand-text">
          <span class="brand-name">${esc(site.title)}</span>
          <span class="brand-sub">${esc(site.tagline)}</span>
        </span>
      </a>
      <nav class="site-nav" id="siteNav" aria-label="主导航">
      ${links}
      </nav>
      <div class="header-tools">
        <a class="icon-btn" href="/search/" aria-label="搜索文章" title="搜索">${ICON.search}</a>
        <button class="icon-btn" id="themeToggle" type="button" aria-label="切换深浅色模式" title="切换主题">
          <span class="icon-sun">${ICON.sun}</span><span class="icon-moon">${ICON.moon}</span>
        </button>
        <button class="icon-btn nav-toggle" id="navToggle" type="button" aria-label="打开菜单" aria-expanded="false" aria-controls="siteNav">${ICON.menu}</button>
      </div>
    </div>
  </header>`;
}

/* ---------------- 页脚 ---------------- */
function renderFooter(site) {
  const year = new Date().getFullYear();
  const nav = site.footerNav
    .map(
      (n) =>
        `<a href="${n.href}"${n.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(n.label)}</a>`
    )
    .join('\n        ');
  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-top">
        <div class="footer-brand">
          <a class="brand brand--footer" href="/" aria-label="${esc(site.title)} 首页">${BRAND_SEAL}<span class="brand-name">${esc(site.title)}</span></a>
          <p class="footer-motto">以字为舟，渡一段时光。</p>
        </div>
        <nav class="footer-nav" aria-label="页脚导航">
        ${nav}
        </nav>
      </div>
      <p class="footer-copy">© ${site.since}${year > site.since ? '–' + year : ''} ${esc(site.title)} · 文字版权所有，转载请注明作者与出处 · 由 <a href="https://pages.github.com" target="_blank" rel="noopener noreferrer">GitHub Pages</a> 驱动</p>
    </div>
  </footer>`;
}

/* ---------------- 全局炫酷 UI（氛围层 / 工具坞 / 浮层） ---------------- */
const FX_UI = `
  <div class="fx-bg" id="fxBg" aria-hidden="true">
    <div class="fx-aurora fx-a1"></div>
    <div class="fx-aurora fx-a2"></div>
    <div class="fx-aurora fx-a3"></div>
    <div class="fx-aurora fx-a4"></div>
    <div class="fx-grid"></div>
    <div class="fx-noise"></div>
    <div class="fx-cursor"></div>
  </div>
  <aside class="fx-dock" id="fxDock" aria-label="快捷工具">
    <button class="fx-dock-btn" data-fx="cmd" type="button" title="命令面板 (Ctrl/⌘ K)" aria-label="打开命令面板">K</button>
    <button class="fx-dock-btn" data-fx="share" type="button" title="分享当前页面" aria-label="分享当前页面">↗</button>
    <button class="fx-dock-btn fx-emoji" data-react="🎉" type="button" title="来点彩带">🎉</button>
    <button class="fx-dock-btn fx-emoji" data-react="❤️" type="button" title="点个喜欢">❤️</button>
    <button class="fx-dock-btn" data-fx="random" type="button" title="随机漫游" aria-label="随机一篇文章">◈</button>
    <button class="fx-dock-btn" data-fx="help" type="button" title="快捷键帮助 (?)" aria-label="快捷键帮助">?</button>
  </aside>
  <div class="fx-overlay" id="fxOverlay" hidden>
    <div class="fx-panel fx-cmd" id="fxCmd" hidden>
      <div class="fx-panel-head"><span class="fx-kbd">⌘ K</span><span>命令面板</span><button class="fx-close" data-fx="close" type="button" aria-label="关闭">✕</button></div>
      <input class="fx-cmd-input" id="fxCmdInput" placeholder="搜索文章、跳到某一屏、切换主题…" autocomplete="off" spellcheck="false">
      <div class="fx-cmd-list" id="fxCmdList"></div>
      <div class="fx-panel-foot">↑↓ 选择 · Enter 执行 · Esc 关闭</div>
    </div>
    <div class="fx-panel fx-share" id="fxShare" hidden>
      <div class="fx-panel-head"><span class="fx-kbd">↗</span><span>分享这一屏</span><button class="fx-close" data-fx="close" type="button" aria-label="关闭">✕</button></div>
      <div class="fx-share-body">
        <div class="fx-share-where" id="fxShareWhere">当前页面</div>
        <input class="fx-share-link" id="fxShareLink" readonly aria-label="分享链接">
        <div class="fx-share-actions">
          <button class="fx-btn fx-btn--primary" id="fxCopyLink" type="button">复制链接</button>
          <button class="fx-btn" id="fxCopyPage" type="button">复制本页链接</button>
          <button class="fx-btn" id="fxNativeShare" type="button">系统分享</button>
          <button class="fx-btn" id="fxMakeCard" type="button">生成分享卡片</button>
        </div>
        <p class="fx-share-note">链接里带着你现在看到的这一屏，对方打开会直接落到同一处；「本页链接」则不带位置。地址栏也会随滚动自动更新，直接复制地址栏同样有效。</p>
        <div class="fx-card-wrap" id="fxCardWrap" hidden>
          <img class="fx-card-img" id="fxCardImg" alt="分享卡片预览">
          <br><button class="fx-btn" id="fxDownloadCard" type="button">保存卡片图片</button>
        </div>
      </div>
    </div>
    <div class="fx-panel fx-help" id="fxHelp" hidden>
      <div class="fx-panel-head"><span class="fx-kbd">?</span><span>快捷键与玩法</span><button class="fx-close" data-fx="close" type="button" aria-label="关闭">✕</button></div>
      <div class="fx-help-body">
        <div class="fx-help-row"><span class="fx-kbd-sm">⌘ / Ctrl K</span><span>打开命令面板</span></div>
        <div class="fx-help-row"><span class="fx-kbd-sm">J / K</span><span>长卷里下一屏 / 上一屏</span></div>
        <div class="fx-help-row"><span class="fx-kbd-sm">S</span><span>分享当前这一屏</span></div>
        <div class="fx-help-row"><span class="fx-kbd-sm">R</span><span>随机漫游一篇文章</span></div>
        <div class="fx-help-row"><span class="fx-kbd-sm">/</span><span>搜索文章</span></div>
        <div class="fx-help-row"><span class="fx-kbd-sm">?</span><span>打开这个帮助</span></div>
        <div class="fx-help-row"><span class="fx-kbd-sm">↑↑↓↓←→</span><span>别问，试试看</span></div>
      </div>
    </div>
  </div>
  <div class="fx-toast" id="fxToast" role="status" aria-live="polite"></div>`;

/* ---------------- 文档骨架 ---------------- */
function layout(site, { head, active = '', body, scripts = '', progress = false, bodyClass = '' }) {
  return `<!DOCTYPE html>
<html lang="${site.lang}" data-theme="dark">
<head>${renderHead(site, head)}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
  ${FX_UI}
  ${progress ? '<div class="progress" id="progress" aria-hidden="true"></div>' : ''}${renderHeader(site, active)}
  <main id="main" class="site-main">
${body}
  </main>${renderFooter(site)}
  <button class="to-top" id="toTop" type="button" aria-label="回到顶部" title="回到顶部">${ICON.up}</button>${scripts ? `\n  ${scripts}` : ''}
  <script src="/assets/js/site.js" defer></script>
  <script src="/assets/js/fx.js" defer></script>
</body>
</html>
`;
}

/* ---------------- 重复片段 ---------------- */
function tagLinks(tags) {
  return tags.map((t) => `<a class="tag" href="${tagUrl(t)}">${esc(t)}</a>`).join('');
}

function postRow(p) {
  const { day, yearMonth } = formatDateParts(p.date);
  return `
    <article class="post-row">
      <time class="post-row-date" datetime="${p.date}"><span class="d">${day}</span><span class="ym">${yearMonth}</span></time>
      <div class="post-row-body">
        <h3 class="post-row-title"><a class="post-row-link" href="${p.url}">${esc(p.title)}</a></h3>
        <p class="post-row-excerpt">${esc(p.excerpt)}</p>
        <div class="post-row-meta">${tagLinks(p.tags)}<span class="meta-dot">·</span><span>约 ${p.minutes} 分钟</span></div>
      </div>
      <span class="post-row-arrow" aria-hidden="true">${ICON.arrowRight}</span>
    </article>`;
}

function postList(posts) {
  return `<div class="post-list">${posts.map(postRow).join('\n')}\n  </div>`;
}

function tocLinks(toc) {
  return toc
    .map((t) => `<a class="toc-link toc-l${t.level}" href="#${esc(t.id)}">${esc(t.text)}</a>`)
    .join('\n        ');
}

function pageHead({ eyebrow, title, desc = '' }) {
  return `
    <section class="page-head">
      ${eyebrow ? `<p class="page-eyebrow">${esc(eyebrow)}</p>` : ''}
      <h1 class="page-title">${title}</h1>
      ${desc ? `<p class="page-desc">${desc}</p>` : ''}
    </section>`;
}

/* ---------------- 首页（含分页） ---------------- */
export function renderHome({ site, posts, page, totalPages, totalPosts, tagCount, latestDate }) {
  const page1 = page === 1;
  const hero = page1
    ? `
    <section class="hero">
      <svg class="hero-ink" viewBox="0 0 600 600" fill="none" aria-hidden="true">
        <path d="M300 86 C 468 92 522 248 506 332 C 490 432 382 506 286 500 C 176 494 88 406 92 300 C 96 198 180 102 300 94" stroke="currentColor" stroke-width="26" stroke-linecap="round" opacity=".10"/>
        <path d="M312 128 C 442 138 482 262 468 330 C 455 404 372 462 292 459 C 200 455 132 388 134 300 C 137 220 200 138 300 134" stroke="currentColor" stroke-width="10" stroke-linecap="round" opacity=".13"/>
        <path d="M322 170 C 410 178 446 262 436 318 C 427 372 366 414 300 412 C 232 409 180 358 182 300 C 184 238 232 180 300 175" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".16"/>
        <circle cx="472" cy="146" r="7" fill="currentColor" opacity=".13"/>
        <circle cx="508" cy="206" r="3.5" fill="currentColor" opacity=".11"/>
        <circle cx="128" cy="436" r="5" fill="currentColor" opacity=".10"/>
        <circle cx="160" cy="486" r="2.5" fill="currentColor" opacity=".09"/>
      </svg>
      <div class="hero-inner">
        <p class="hero-eyebrow">EST. ${site.since} · 文字的安静自留地</p>
        <h1 class="hero-title">${esc(site.title)}</h1>
        <p class="hero-tagline">${esc(site.tagline)}。<span>${esc(site.subTagline)}</span></p>
        <dl class="hero-stats">
          <div><dt>文章</dt><dd>${totalPosts} 篇</dd></div>
          <div><dt>标签</dt><dd>${tagCount} 个</dd></div>
          <div><dt>最近更新</dt><dd>${latestDate ? formatDateDot(latestDate) : '—'}</dd></div>
        </dl>
      </div>
      <span class="hero-seal" aria-hidden="true">淡墨<br>留痕</span>
    </section>`
    : pageHead({
        eyebrow: 'ARTICLES',
        title: '全部文章',
        desc: `第 ${page} 页 · 共 ${totalPosts} 篇文章`,
      });

  let body = hero + `
    <section class="section">
      <div class="section-head">
        <h2 class="section-title">${page1 ? '近作' : `近作 · 第 ${page} 页`}</h2>
        <a class="section-more" href="/archive/">全部归档 <span aria-hidden="true">→</span></a>
      </div>
      ${postList(posts)}`;

  if (totalPages > 1) {
    const prev = page === 1 ? null : page === 2 ? '/' : `/page/${page - 1}/`;
    const next = page === totalPages ? null : `/page/${page + 1}/`;
    body += `
      <nav class="pagination" aria-label="分页">
        ${prev ? `<a class="page-btn" href="${prev}">← 上一页</a>` : '<span class="page-btn is-disabled">← 上一页</span>'}
        <span class="page-info">第 ${page} / ${totalPages} 页</span>
        ${next ? `<a class="page-btn" href="${next}">下一页 →</a>` : '<span class="page-btn is-disabled">下一页 →</span>'}
      </nav>`;
  }
  body += `\n    </section>`;

  return layout(site, {
    head: { title: null, description: site.description, path: page1 ? '/' : `/page/${page}/` },
    active: page1 ? 'home' : '',
    body,
  });
}

/* ---------------- 文章页 ---------------- */
export function renderPost({ site, post, prev, next }) {
  if (post.layout === 'story') return renderStory({ site, post, prev, next });
  const p = prev
    ? `<a class="post-nav-item post-nav-prev" href="${prev.url}"><span class="post-nav-label">← 上一篇</span><span class="post-nav-title">${esc(prev.title)}</span></a>`
    : '<span class="post-nav-empty" aria-hidden="true"></span>';
  const n = next
    ? `<a class="post-nav-item post-nav-next" href="${next.url}"><span class="post-nav-label">下一篇 →</span><span class="post-nav-title">${esc(next.title)}</span></a>`
    : '<span class="post-nav-empty" aria-hidden="true"></span>';

  const hasToc = post.toc.length >= 2;
  const aside = hasToc
    ? `
      <aside class="toc-aside" aria-label="文章目录">
        <p class="toc-title">目录</p>
        <nav class="toc">
        ${tocLinks(post.toc)}
        </nav>
      </aside>`
    : '';
  const inlineToc = hasToc
    ? `
        <details class="toc-inline">
          <summary>目录</summary>
          <nav class="toc">
        ${tocLinks(post.toc)}
          </nav>
        </details>`
    : '';

  const body = `
    <article class="article-layout">
      <div class="article-col">
        <article class="article">
          <header class="article-head">
            <div class="article-tags">${tagLinks(post.tags)}</div>
            <h1 class="article-title">${esc(post.title)}</h1>
            ${post.summary ? `<p class="article-summary">${esc(post.summary)}</p>` : ''}
            <p class="article-meta">
              <time datetime="${post.date}">${formatDateCN(post.date)}</time>
              <span class="meta-dot">·</span><span>阅读约 ${post.minutes} 分钟</span>
              <span class="meta-dot">·</span><span>全文 ${post.words} 字</span>
            </p>
          </header>${inlineToc}
          <div class="prose" id="articleBody">
${post.html}
          </div>
          <footer class="article-foot">
            <p class="end-mark" aria-hidden="true"><span class="end-line"></span><span class="end-seal">完</span><span class="end-line"></span></p>
            <div class="article-foot-tags">${tagLinks(post.tags)}</div>
            <p class="article-copy">本文首发于「${esc(site.title)}」，转载请注明作者与出处。</p>
          </footer>
        </article>
        <nav class="post-nav" aria-label="上一篇与下一篇">
          ${p}
          ${n}
        </nav>
      </div>${aside}
    </article>`;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary || post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Person', name: site.author.name },
    publisher: { '@type': 'Organization', name: site.title },
    mainEntityOfPage: site.url + post.url,
    url: site.url + post.url,
    keywords: post.tags.join(','),
  }).replace(/</g, '\\u003c');

  return layout(site, {
    head: {
      title: post.title,
      description: post.summary || post.excerpt,
      path: post.url,
      type: 'article',
      jsonLd,
    },
    active: '',
    body,
    progress: true,
  });
}

/* ---------------- 交互长卷（layout: story） ---------------- */
/* 用于正文内嵌 SVG 互动长卷：去掉侧栏目录与正文限宽，让长卷铺满整屏 */
function renderStory({ site, post, prev, next }) {
  const p = prev
    ? `<a class="post-nav-item post-nav-prev" href="${prev.url}"><span class="post-nav-label">← 上一篇</span><span class="post-nav-title">${esc(prev.title)}</span></a>`
    : '<span class="post-nav-empty" aria-hidden="true"></span>';
  const n = next
    ? `<a class="post-nav-item post-nav-next" href="${next.url}"><span class="post-nav-label">下一篇 →</span><span class="post-nav-title">${esc(next.title)}</span></a>`
    : '<span class="post-nav-empty" aria-hidden="true"></span>';

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary || post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Person', name: site.author.name },
    publisher: { '@type': 'Organization', name: site.title },
    mainEntityOfPage: site.url + post.url,
    url: site.url + post.url,
    keywords: post.tags.join(','),
  }).replace(/</g, '\\u003c');

  const body = `
    <article class="story-page">
      <header class="story-head">
        <h1 class="sr-only">${esc(post.title)}</h1>
        <p class="article-meta">
          <time datetime="${post.date}">${formatDateCN(post.date)}</time>
          <span class="meta-dot">·</span><span>互动长卷</span>
        </p>
      </header>
      <div class="story-body" id="articleBody">
${post.html}
      </div>
      <footer class="story-foot">
        <div class="article-foot-tags">${tagLinks(post.tags)}</div>
        <p class="article-copy">本文首发于「${esc(site.title)}」，转载请注明作者与出处。</p>
      </footer>
      <nav class="post-nav" aria-label="上一篇与下一篇">
        ${p}
        ${n}
      </nav>
    </article>`;

  return layout(site, {
    head: {
      title: post.title,
      description: post.summary || post.excerpt,
      path: post.url,
      type: 'article',
      jsonLd,
    },
    active: '',
    body,
    progress: true,
    bodyClass: 'page-story',
  });
}

/* ---------------- 归档页 ---------------- */
export function renderArchive({ site, posts }) {
  const byYear = new Map();
  for (const p of posts) {
    const y = dateParts(p.date).year;
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(p);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);
  const minY = years.length ? Math.min(...years) : site.since;
  const maxY = years.length ? Math.max(...years) : site.since;

  const groups = years
    .map((y) => {
      const items = byYear
        .get(y)
        .map(
          (p) => `
          <li class="archive-item">
            <a href="${p.url}">
              <time class="archive-date" datetime="${p.date}">${formatMonthDay(p.date)}</time>
              <span class="archive-title">${esc(p.title)}</span>
            </a>
            <span class="archive-tags">${p.tags.map((t) => '#' + esc(t)).join(' ')}</span>
          </li>`
        )
        .join('');
      return `
      <section class="archive-year">
        <h2 class="archive-year-title">${y}<span>${items ? byYear.get(y).length + ' 篇' : ''}</span></h2>
        <ol class="archive-list">${items}
        </ol>
      </section>`;
    })
    .join('');

  const desc = `共 ${posts.length} 篇文章，著于 ${minY === maxY ? minY : `${minY} — ${maxY}`}。`;
  const body =
    pageHead({ eyebrow: 'ARCHIVE', title: '归档', desc }) +
    `
    <div class="archive">${groups || '<p class="empty-tip">还没有文章。</p>'}
    </div>`;

  return layout(site, {
    head: { title: '归档', description: `淡墨留痕全部文章按年份归档：${desc}`, path: '/archive/' },
    active: 'archive',
    body,
  });
}

/* ---------------- 标签页 ---------------- */
export function renderTagsIndex({ site, tags }) {
  const max = Math.max(1, ...tags.map((t) => t.count));
  const pills = tags
    .map((t) => {
      const size = t.count === max && max > 1 ? ' tag-pill--lg' : '';
      return `<a class="tag-pill${size}" href="${tagUrl(t.name)}">${esc(t.name)}<span class="tag-count">${t.count}</span></a>`;
    })
    .join('\n      ');

  const body =
    pageHead({
      eyebrow: 'TAGS',
      title: '标签',
      desc: `共 ${tags.length} 个标签，按文章数量从多到少排列。`,
    }) +
    `
    <div class="tag-cloud">
      ${pills || '<p class="empty-tip">还没有标签。</p>'}
    </div>`;

  return layout(site, {
    head: { title: '标签', description: '淡墨留痕全部文章标签', path: '/tags/' },
    active: 'tags',
    body,
  });
}

export function renderTagPage({ site, tag, posts, totalTags }) {
  const body =
    pageHead({
      eyebrow: 'TAG',
      title: `# ${esc(tag)}`,
      desc: `标签「${esc(tag)}」下共 ${posts.length} 篇文章 · <a class="page-desc-link" href="/tags/">全部标签</a>`,
    }) +
    `
    <section class="listing">
      ${postList(posts)}
      <p class="listing-foot"><a class="back-link" href="/tags/">← 返回全部标签</a></p>
    </section>`;

  return layout(site, {
    head: { title: `标签：${tag}`, description: `淡墨留痕「${tag}」标签下的全部文章`, path: tagUrl(tag) },
    active: 'tags',
    body,
  });
}

/* ---------------- 搜索页（前端检索 search-index.json） ---------------- */
export function renderSearch({ site }) {
  const body = `
    <section class="page-head page-head--narrow">
      <p class="page-eyebrow">SEARCH</p>
      <h1 class="page-title">搜索</h1>
      <p class="page-desc">在标题、标签与正文之间，找回你记得的那一句话。</p>
    </section>
    <section class="search-wrap">
      <div class="search-box">
        ${ICON.search}
        <input id="searchInput" type="search" placeholder="输入关键词，回车搜索…" autocomplete="off" spellcheck="false" aria-label="搜索文章">
        <kbd>/</kbd>
      </div>
      <p class="search-hint" id="searchHint">试试搜索标题、标签或正文中的词；多个关键词用空格分隔。</p>
      <p class="search-summary" id="searchSummary" aria-live="polite"></p>
      <div class="search-results post-list" id="searchResults"></div>
    </section>`;

  return layout(site, {
    head: { title: '搜索', description: '搜索淡墨留痕的全部文章', path: '/search/' },
    active: 'search',
    body,
  });
}

/* ---------------- 独立页面（关于） ---------------- */
export function renderPage({ site, page, active = '' }) {
  const body = `
    <section class="page-head page-head--narrow">
      <p class="page-eyebrow">${esc(page.eyebrow || 'ABOUT')}</p>
      <h1 class="page-title">${esc(page.title)}</h1>
      ${page.summary ? `<p class="page-desc">${esc(page.summary)}</p>` : ''}
    </section>
    <article class="page-narrow">
      <div class="prose" id="pageBody">
${page.html}
      </div>
    </article>`;

  return layout(site, {
    head: { title: page.title, description: page.summary || site.description, path: page.url },
    active: active || page.active || '',
    body,
  });
}

/* ---------------- 404 ---------------- */
export function render404({ site }) {
  const body = `
    <section class="not-found">
      <p class="nf-code">404</p>
      <h1 class="nf-title">此页已化入水中</h1>
      <p class="nf-desc">墨迹散开，什么也没留下。<br>也许是链接写错了，也许这篇文章已经搬去了别处。</p>
      <a class="btn" href="/">回到首页</a>
    </section>`;

  return layout(site, {
    head: { title: '页面未找到', description: '页面未找到', path: '/404.html' },
    active: '',
    body,
  });
}
