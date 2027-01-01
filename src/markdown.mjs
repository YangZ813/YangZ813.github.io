/*
 * 零依赖 Markdown 渲染器（面向中文写作优化）
 * 支持：标题(带锚点/目录)、段落(中文软换行不插空格)、粗斜体、删除线、高亮、行内代码、
 *      代码块(带语言标签/复制按钮)、引用、无序/有序/嵌套/任务列表、表格、图片(figure)、
 *      分隔线、链接(含 .md 站内互链解析)、自动链接
 */
import { escapeHtml, isCJK } from './util.mjs';

export { escapeHtml };

const CJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const PH = (i) => `\u0000${i}\u0000`;

/* ---------------- 行内渲染 ---------------- */

function resolveUrl(href, opts) {
  if (!href) return '';
  if (/^(https?:)?\/\//i.test(href) || /^(mailto:|tel:|#|\/)/i.test(href)) return href;
  /* 站内 Markdown 互链：[文字](2027-01-01-xxx.md) -> /posts/xxx/ */
  const md = href.match(/([^/]+)\.md$/i);
  if (md && opts && opts.posts) {
    const base = md[1].toLowerCase();
    const hit = opts.posts.get(base);
    if (hit) return hit.url;
    return '/posts/' + base.replace(/^\d{4}-\d{2}-\d{2}-/, '') + '/';
  }
  return href;
}

export function renderInline(text, opts = {}) {
  const stash = [];
  const keep = (html) => {
    stash.push(html);
    return PH(stash.length - 1);
  };

  let s = String(text);

  /* 1. 行内代码 */
  s = s.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (m, ticks, code) => {
    return keep(`<code>${escapeHtml(code.trim())}</code>`);
  });

  /* 2. 反斜杠转义 */
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!~=|<>])/g, (m, ch) => keep(escapeHtml(ch)));

  /* 3. HTML 转义 */
  s = escapeHtml(s);

  /* 4. 自动链接 <https://...> <mailto> */
  s = s.replace(/&lt;((?:https?:\/\/|mailto:)[^\s&]+)&gt;/g, (m, url) => {
    const label = url.replace(/^mailto:/, '');
    return keep(`<a href="${url}"${/^https?:/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`);
  });

  /* 5. 图片 ![alt](url "title") */
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (m, alt, url, title) => {
    const src = resolveUrl(url, opts);
    const cap = title || alt;
    const img = `<img src="${src}" alt="${alt}" loading="lazy"${title ? ` title="${title}"` : ''}>`;
    return keep(cap ? `<figure>${img}<figcaption>${cap}</figcaption></figure>` : img);
  });

  /* 6. 链接 [text](url "title") */
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (m, label, url, title) => {
    const href = resolveUrl(url, opts);
    const external = /^https?:\/\//i.test(href);
    const attrs = `${title ? ` title="${title}"` : ''}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
    return keep(`<a href="${href}"${attrs}>${label}</a>`);
  });

  /* 7. 删除线 / 高亮 */
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
  s = s.replace(/==(?=\S)([\s\S]*?\S)==/g, '<mark>$1</mark>');

  /* 8. 粗体 / 斜体 */
  s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>');
  s = s.replace(/\*(?=\S)([^*<>\n]*?\S)\*/g, '<em>$1</em>');
  s = s.replace(/(^|[^\w])_(?=\S)([^_<>\n]*?\S)_(?!\w)/g, '$1<em>$2</em>');

  /* 9. 还原占位符 */
  let out = s;
  let guard = 0;
  while (out.includes('\u0000') && guard < 6) {
    out = out.replace(/\u0000(\d+)\u0000/g, (m, i) => (stash[Number(i)] !== undefined ? stash[Number(i)] : ''));
    guard++;
  }
  return out;
}

/* ---------------- 标题 id 与目录 ---------------- */

function makeHeadingId(raw, used) {
  let base = String(raw)
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_~=\[\]()#!]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]/gu, '');
  if (!base) base = 'section';
  let id = base;
  let n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}

/* ---------------- 块级解析 ---------------- */

function codeBlock(code, lang) {
  const l = (lang || '').replace(/[^\w+#.-]/g, '');
  return (
    `<div class="code-block"${l ? ` data-lang="${escapeHtml(l)}"` : ''}>` +
    `<div class="code-head"><span class="code-lang">${l || 'text'}</span>` +
    `<button class="copy-btn" type="button" aria-label="复制代码">复制</button></div>` +
    `<pre><code${l ? ` class="language-${escapeHtml(l)}"` : ''}>${escapeHtml(code)}</code></pre></div>`
  );
}

function isFence(line) {
  return /^\s{0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/.test(line);
}

function isHr(line) {
  return /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line);
}

function isHeading(line) {
  return /^\s{0,3}#{1,6}\s+/.test(line);
}

function isList(line) {
  return /^\s{0,3}([-*+]|\d{1,9}[.)])\s+/.test(line);
}

function isQuote(line) {
  return /^\s{0,3}>/.test(line);
}

function splitTableRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

function isTableSep(line) {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
}

function renderTable(lines, start, ctx, opts) {
  const header = splitTableRow(lines[start]);
  const sep = splitTableRow(lines[start + 1]);
  const aligns = sep.map((c) => {
    const l = c.startsWith(':');
    const r = c.endsWith(':');
    if (l && r) return 'center';
    if (r) return 'right';
    if (l) return 'left';
    return '';
  });
  const cells = (row, tag) =>
    row
      .map((c, i) => `<${tag}${aligns[i] ? ` style="text-align:${aligns[i]}"` : ''}>${renderInline(c, opts)}</${tag}>`)
      .join('');
  let html = `<div class="table-wrap"><table><thead><tr>${cells(header, 'th')}</tr></thead><tbody>`;
  let i = start + 2;
  while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
    html += `<tr>${cells(splitTableRow(lines[i]), 'td')}</tr>`;
    i++;
  }
  html += `</tbody></table></div>`;
  return { html, next: i };
}

function buildListTree(lines) {
  const root = { indent: -1, children: [] };
  const stack = [root];
  for (const ln of lines) {
    const m = ln.match(/^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/);
    if (m) {
      const node = {
        indent: m[1].replace(/\t/g, '  ').length,
        ordered: /\d/.test(m[2]),
        start: /\d/.test(m[2]) ? parseInt(m[2], 10) || 1 : 1,
        text: m[3],
        children: [],
        extra: [],
      };
      while (stack.length > 1 && node.indent <= stack[stack.length - 1].indent) stack.pop();
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    } else if (ln.trim() && stack.length > 1) {
      stack[stack.length - 1].extra.push(ln.trim());
    }
  }
  return root;
}

function renderListNodes(children, opts) {
  let out = '';
  let i = 0;
  while (i < children.length) {
    const ordered = children[i].ordered;
    const tag = ordered ? 'ol' : 'ul';
    const startAttr = ordered && children[i].start !== 1 ? ` start="${children[i].start}"` : '';
    let items = '';
    while (i < children.length && children[i].ordered === ordered) {
      const n = children[i];
      let text = n.text;
      let cls = '';
      let checkbox = '';
      const task = text.match(/^\[([ xX])\]\s+(.*)$/);
      if (task) {
        cls = ' class="task-item"';
        checkbox = `<input type="checkbox" disabled${task[1].toLowerCase() === 'x' ? ' checked' : ''}> `;
        text = task[2];
      }
      let inner = renderInline(text, opts);
      if (n.extra.length) inner += ' ' + renderInline(n.extra.join(' '), opts);
      if (n.children.length) inner += renderListNodes(n.children, opts);
      items += `<li${cls}>${checkbox}${inner}</li>`;
      i++;
    }
    out += `<${tag}${startAttr}>${items}</${tag}>`;
  }
  return out;
}

function joinParagraph(rawLines, opts) {
  let html = '';
  let prevHard = false;
  let prevText = '';
  for (let k = 0; k < rawLines.length; k++) {
    const raw = rawLines[k];
    const hard = /( {2,}|\\)\s*$/.test(raw) && k < rawLines.length - 1;
    const txt = raw.replace(/^\s+/, '').replace(/\s+$/, '');
    if (k > 0) {
      if (prevHard) html += '<br>';
      else if (!(CJK.test(prevText.slice(-1)) || CJK.test(txt.slice(0, 1)))) html += ' ';
    }
    html += renderInline(txt, opts);
    prevHard = hard;
    prevText = txt;
  }
  return `<p>${html}</p>`;
}

function parseBlocks(lines, ctx, opts) {
  let out = '';
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    /* 空行 */
    if (!line.trim()) {
      i++;
      continue;
    }

    /* 围栏代码块 */
    const fence = line.match(/^\s{0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/);
    if (fence) {
      const ch = fence[1][0];
      const len = fence[1].length;
      const closeRe = new RegExp('^\\s{0,3}' + ch.replace(/[`~]/, '\\' + ch) + '{' + len + ',}\\s*$');
      const buf = [];
      i++;
      while (i < lines.length && !closeRe.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out += codeBlock(buf.join('\n'), fence[2]);
      continue;
    }

    /* <story> … </story>：原样输出的 HTML / SVG 交互块（交互长卷），不参与 Markdown 解析 */
    if (/^\s*<story(\s[^>]*)?>\s*$/i.test(line)) {
      const buf = [];
      i++;
      while (i < lines.length && !/^\s*<\/story>\s*$/i.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out += buf.join('\n') + '\n';
      continue;
    }

    /* 标题 */
    const h = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (h) {
      const mdLevel = h[1].length;
      const level = mdLevel === 1 ? 2 : mdLevel; /* 正文不用 h1，页面标题已是 h1 */
      const rawText = h[2];
      const id = makeHeadingId(rawText, ctx.usedIds);
      if (level <= 4) ctx.toc.push({ level, id, text: rawText.replace(/[`*_~=]/g, '').trim() });
      out += `<h${level} id="${id}">${renderInline(rawText, opts)}</h${level}>\n`;
      i++;
      continue;
    }

    /* 分隔线 */
    if (isHr(line)) {
      out += '<hr>\n';
      i++;
      continue;
    }

    /* 引用块（支持内部多段与嵌套语法，简化为逐行剥去 >） */
    if (isQuote(line)) {
      const buf = [];
      while (i < lines.length && isQuote(lines[i])) {
        buf.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
        i++;
      }
      const childCtx = { usedIds: ctx.usedIds, toc: [] };
      out += `<blockquote>${parseBlocks(buf, childCtx, opts)}</blockquote>\n`;
      continue;
    }

    /* 表格 */
    if (line.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const t = renderTable(lines, i, ctx, opts);
      out += t.html + '\n';
      i = t.next;
      continue;
    }

    /* 列表 */
    if (isList(line)) {
      const buf = [];
      while (i < lines.length) {
        const ln = lines[i];
        if (!ln.trim()) {
          /* 允许列表项之间空一行，但下一个非空行须仍属于列表 */
          let j = i + 1;
          while (j < lines.length && !lines[j].trim()) j++;
          if (j < lines.length && (isList(lines[j]) || /^\s{2,}\S/.test(lines[j]))) {
            i = j;
            continue;
          }
          break;
        }
        if (isList(ln) || /^\s{1,}\S/.test(ln) || !isBlockStart(lines, i)) {
          buf.push(ln);
          i++;
        } else {
          break;
        }
      }
      out += renderListNodes(buildListTree(buf).children, opts) + '\n';
      continue;
    }

    /* 段落（或独占一行的图片：包一层 figure 已在 inline 中处理） */
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines, i) && !isList(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    const onlyImg = buf.length === 1 && /^\s*!\[[^\]]*\]\([^)]+\)\s*$/.test(buf[0]);
    out += onlyImg ? `<div class="figure-wrap">${renderInline(buf[0].trim(), opts)}</div>\n` : joinParagraph(buf, opts) + '\n';
  }

  return out;
}

function isBlockStart(lines, i) {
  const line = lines[i];
  return (
    isFence(line) ||
    isHeading(line) ||
    isHr(line) ||
    isQuote(line) ||
    (line.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1]))
  );
}

/* ---------------- 对外入口 ---------------- */

/**
 * @param {string} source Markdown 原文
 * @param {{ posts?: Map<string,{url:string,title:string}> }} [opts]
 * @returns {{ html: string, toc: Array<{level:number,id:string,text:string}> }}
 */
export function renderMarkdown(source, opts = {}) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const ctx = { usedIds: new Set(), toc: [] };
  const html = parseBlocks(lines, ctx, opts);
  return { html, toc: ctx.toc };
}

/* 给正文内链接的小工具：把 posts 映射表作为 Map 传入 */
export function makePostMap(posts) {
  const map = new Map();
  for (const p of posts) {
    map.set(p.file.toLowerCase(), { url: p.url, title: p.title });
  }
  return map;
}
