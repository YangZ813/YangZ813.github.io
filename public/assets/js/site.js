/* 淡墨留痕 · 前端交互（无依赖） */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) {
    return (ctx || document).querySelector(sel);
  };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  /* ---------------- 深浅色主题 ---------------- */
  var themeBtn = $('#themeToggle');
  function applyThemeLabel(t) {
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-label', t === 'dark' ? '切换到明亮玻璃模式' : '切换到极光暗色模式');
    themeBtn.title = t === 'dark' ? '切换到明亮玻璃模式' : '切换到极光暗色模式';
  }
  applyThemeLabel(root.dataset.theme || 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try {
        localStorage.setItem('dm-theme', next);
      } catch (e) {}
      applyThemeLabel(next);
    });
  }

  /* ---------------- 移动端导航 ---------------- */
  var header = $('#siteHeader');
  var navToggle = $('#navToggle');
  function closeNav() {
    if (!header) return;
    header.classList.remove('nav-open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }
  if (navToggle && header) {
    navToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = header.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('nav-open') && !header.contains(e.target)) closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
    $$('#siteNav .nav-link').forEach(function (a) {
      a.addEventListener('click', closeNav);
    });
  }

  /* ---------------- 回到顶部 ---------------- */
  var toTop = $('#toTop');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------------- 滚动：顶栏阴影 / 进度条 / 回顶按钮 ---------------- */
  var progress = $('#progress');
  var articleBody = $('#articleBody');
  var artTop = 0;
  var artHeight = 1;

  function measure() {
    if (!articleBody) return;
    var r = articleBody.getBoundingClientRect();
    artTop = r.top + (window.pageYOffset || 0);
    artHeight = Math.max(1, r.height);
  }

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 480);
    if (progress && articleBody) {
      var p = (y + window.innerHeight * 0.5 - artTop) / artHeight;
      p = Math.max(0, Math.min(1, p));
      progress.style.width = (p * 100).toFixed(2) + '%';
    }
  }

  var ticking = false;
  window.addEventListener(
    'scroll',
    function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        onScroll();
        ticking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', function () {
    measure();
    onScroll();
  });
  window.addEventListener('load', function () {
    measure();
    onScroll();
  });
  measure();
  onScroll();

  /* ---------------- 代码块复制 ---------------- */
  $$('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var block = btn.closest('.code-block');
      var code = block ? block.querySelector('code') : null;
      var text = code ? code.textContent : '';
      var done = function () {
        btn.textContent = '已复制';
        btn.classList.add('is-done');
        setTimeout(function () {
          btn.textContent = '复制';
          btn.classList.remove('is-done');
        }, 1600);
      };
      var fallback = function () {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          done();
        } catch (e) {}
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  });

  /* ---------------- 目录高亮（滚动监听） ---------------- */
  var asideLinks = $$('.toc-aside .toc-link');
  if (asideLinks.length) {
    var targets = asideLinks.map(function (a) {
      var id = a.getAttribute('href').slice(1);
      try {
        id = decodeURIComponent(id);
      } catch (e) {}
      return document.getElementById(id);
    });
    var spy = function () {
      var pos = (window.pageYOffset || 0) + 140;
      var current = -1;
      for (var i = 0; i < targets.length; i++) {
        var el = targets[i];
        if (!el) continue;
        var top = el.getBoundingClientRect().top + (window.pageYOffset || 0);
        if (top <= pos) current = i;
      }
      for (var j = 0; j < asideLinks.length; j++) {
        asideLinks[j].classList.toggle('is-active', j === current);
      }
    };
    var spyTick = false;
    window.addEventListener(
      'scroll',
      function () {
        if (spyTick) return;
        spyTick = true;
        window.requestAnimationFrame(function () {
          spy();
          spyTick = false;
        });
      },
      { passive: true }
    );
    spy();
  }

  /* ---------------- 搜索页 ---------------- */
  var input = $('#searchInput');
  if (!input) return;

  var resultsEl = $('#searchResults');
  var summaryEl = $('#searchSummary');
  var hintEl = $('#searchHint');
  var indexData = null;
  var loadError = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function highlight(text, terms) {
    text = String(text || '');
    var pats = terms
      .filter(Boolean)
      .map(function (t) {
        return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });
    if (!pats.length) return esc(text);
    var re = new RegExp('(' + pats.join('|') + ')', 'gi');
    var parts = text.split(re);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      out += i % 2 === 1 ? '<mark>' + esc(parts[i]) + '</mark>' : esc(parts[i]);
    }
    return out;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function dateBits(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    if (!m) return { day: '--', ym: '' };
    return { day: m[3], ym: m[1] + ' · ' + m[2] };
  }

  function snippet(item, terms) {
    var source = item.summary || '';
    var text = item.text || '';
    var lower = text.toLowerCase();
    for (var i = 0; i < terms.length; i++) {
      var at = lower.indexOf(terms[i]);
      if (at > -1) {
        var from = Math.max(0, at - 46);
        var to = Math.min(text.length, at + 86);
        return (from > 0 ? '…' : '') + text.slice(from, to) + (to < text.length ? '…' : '');
      }
    }
    if (source) return source;
    return text.slice(0, 96) + (text.length > 96 ? '…' : '');
  }

  function renderItem(item, terms) {
    var d = dateBits(item.date);
    var tags = (item.tags || [])
      .map(function (t) {
        return '<span class="tag">' + esc(t) + '</span>';
      })
      .join('');
    var meta = tags + (item.minutes ? '<span class="meta-dot">·</span><span>约 ' + item.minutes + ' 分钟</span>' : '');
    return (
      '<article class="post-row">' +
      '<time class="post-row-date" datetime="' + esc(item.date) + '"><span class="d">' + d.day + '</span><span class="ym">' + esc(d.ym) + '</span></time>' +
      '<div class="post-row-body">' +
      '<h3 class="post-row-title"><a class="post-row-link" href="' + esc(item.url) + '">' + highlight(item.title, terms) + '</a></h3>' +
      '<p class="post-row-excerpt">' + highlight(snippet(item, terms), terms) + '</p>' +
      '<div class="post-row-meta">' + meta + '</div>' +
      '</div>' +
      '<span class="post-row-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
      '</article>'
    );
  }

  function search(terms) {
    var res = [];
    indexData.forEach(function (item) {
      var title = (item.title || '').toLowerCase();
      var tags = (item.tags || []).join(' ').toLowerCase();
      var summary = (item.summary || '').toLowerCase();
      var text = (item.text || '').toLowerCase();
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i];
        var s = 0;
        if (title.indexOf(t) > -1) s += 12;
        if (tags.indexOf(t) > -1) s += 6;
        if (summary.indexOf(t) > -1) s += 4;
        if (text.indexOf(t) > -1) s += 2;
        if (!s) return;
        score += s;
      }
      res.push({ item: item, score: score });
    });
    res.sort(function (a, b) {
      return b.score - a.score || (a.item.date < b.item.date ? 1 : a.item.date > b.item.date ? -1 : 0);
    });
    return res.map(function (r) {
      return r.item;
    });
  }

  function run(raw) {
    if (!indexData) return;
    var q = String(raw || '').trim();
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);

    if (!terms.length) {
      summaryEl.textContent = '共 ' + indexData.length + ' 篇文章' + (indexData.length ? '，按时间从新到旧排列。' : '。');
      resultsEl.innerHTML = indexData
        .map(function (it) {
          return renderItem(it, []);
        })
        .join('');
      return;
    }

    var list = search(terms);
    if (list.length) {
      summaryEl.textContent = '找到 ' + list.length + ' 篇与「' + q + '」相关的文章';
      resultsEl.innerHTML = list
        .map(function (it) {
          return renderItem(it, terms);
        })
        .join('');
    } else {
      summaryEl.textContent = '';
      resultsEl.innerHTML =
        '<div class="search-empty"><p class="se-title">没有找到与之相关的文章</p><p>换个关键词试试，或者去 <a href="/archive/">归档</a> 里慢慢翻一翻。</p></div>';
    }
  }

  var timer = 0;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var q = input.value.trim();
      try {
        var url = q ? '/search/?q=' + encodeURIComponent(q) : '/search/';
        window.history.replaceState(null, '', url);
      } catch (e) {}
      run(q);
    }, 90);
  }

  input.addEventListener('input', schedule);

  /* 快捷键：/ 聚焦搜索框，Esc 清空/失焦 */
  document.addEventListener('keydown', function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable);
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      input.focus();
      input.select();
    }
    if (e.key === 'Escape' && document.activeElement === input) {
      if (input.value) {
        input.value = '';
        schedule();
      } else {
        input.blur();
      }
    }
  });

  /* 初始化：读取地址栏 ?q= */
  var initial = '';
  try {
    initial = new URLSearchParams(window.location.search).get('q') || '';
  } catch (e) {}
  if (initial) input.value = initial;

  if (hintEl) {
    setTimeout(function () {
      if (hintEl) hintEl.textContent = '小提示：按 / 可以随时把光标放进搜索框，Esc 清空。';
    }, 6000);
  }

  var load = function () {
    fetch('/search-index.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('bad status ' + r.status);
        return r.json();
      })
      .then(function (data) {
        indexData = Array.isArray(data) ? data : [];
        run(input.value);
      })
      .catch(function () {
        loadError = true;
        resultsEl.innerHTML =
          '<div class="search-empty"><p class="se-title">搜索索引加载失败</p><p>请刷新页面重试，或直接前往 <a href="/archive/">归档</a> 浏览全部文章。</p></div>';
      });
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(load, { timeout: 600 });
  } else {
    load();
  }
})();
