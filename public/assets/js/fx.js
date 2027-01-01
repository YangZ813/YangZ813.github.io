/* 淡墨留痕 · FX：极光氛围 / 炫酷交互 / 好玩功能 / 精准分享（零依赖） */
(function () {
  'use strict';

  var D = document;
  var R = document.documentElement;
  var body = D.body;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  R.classList.add('fx-anim');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var toastEl = $('#fxToast');
  var toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  function copy(text, okMsg) {
    var fallback = function () {
      var ta = D.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      body.appendChild(ta);
      ta.select();
      try { D.execCommand('copy'); toast(okMsg || '已复制'); }
      catch (e) { toast('复制失败，请手动选中链接'); }
      body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '已复制'); }, fallback);
    } else fallback();
  }

  /* ---------------- 氛围：鼠标光晕 / 卡片局部光 / 视差 ---------------- */
  var fxBg = $('#fxBg');
  var fxGrid = $('.fx-grid');
  if (fxBg && fine) {
    D.addEventListener('pointermove', function (e) {
      fxBg.classList.add('is-live');
      fxBg.style.setProperty('--mx', e.clientX + 'px');
      fxBg.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });
  }
  $$('.post-row').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--lx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--ly', (e.clientY - r.top) + 'px');
    }, { passive: true });
  });

  /* 3D 倾斜（文章卡片）与磁吸（工具坞按钮） */
  if (fine) {
    $$('.post-row').forEach(function (el) {
      el.classList.add('fx-tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--rx', (-py * 3.2).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (px * 3.2).toFixed(2) + 'deg');
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
    $$('.fx-dock-btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.28;
        var dy = (e.clientY - r.top - r.height / 2) * 0.28;
        b.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(1.08)';
      }, { passive: true });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------------- 滚动入场 ---------------- */
  var reveal = $$('.hero-inner > *, .section-head, .page-head > *, .story-foot, .article-head > *, .archive-year, .tag-cloud');
  reveal.forEach(function (el) { el.classList.add('fx-reveal'); });
  if (reveal.length) {
    if ('IntersectionObserver' in window) {
      var rio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      reveal.forEach(function (el, i) {
        el.style.transitionDelay = Math.min(i % 6, 5) * 55 + 'ms';
        rio.observe(el);
      });
    } else reveal.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- 长卷：章节 / 屏 ---------------- */
  var scenes = $$('.nx-scene, .yg-scene');
  var storyDots = $('.nx-dots');
  if (storyDots && storyDots.parentNode !== body) body.appendChild(storyDots); /* 避开圆角画布裁剪 */
  /* 只有「打开时就带 hash」才需要定位提示，避免自动同步后自己弹 toast */
  var initialHash = '';
  try { initialHash = location.hash ? decodeURIComponent(location.hash.slice(1)) : ''; } catch (e) { initialHash = location.hash.slice(1); }

  var SCENE_NAMES = {
    hero: '封面', clock: '翻篇', flags: '立旗', scratch: '擦一擦', lantern: '放灯',
    write: '写四个字', cheers: '碰杯', final: '落款',
    cards: '拜年', wool: '薅羊毛', game: '过不去', zi: '认字', serious: '认真说', sign: '抽一签'
  };
  function sceneLabel(sec) {
    var k = sec.querySelector('.nx-kicker, .yg-kicker');
    if (k) return k.textContent.replace(/\s+/g, ' ').trim();
    var ds = sec.getAttribute('data-scene') || '';
    return SCENE_NAMES[ds] || ds;
  }
  function pageLink() { return location.origin + location.pathname; }
  function linkFor(id) { return pageLink() + '#' + encodeURIComponent(id); }
  function currentScene() {
    if (!scenes.length) return null;
    var mid = window.innerHeight * 0.36;
    var best = null, bestD = Infinity;
    for (var i = 0; i < scenes.length; i++) {
      var r = scenes[i].getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = Math.abs(r.top - mid);
      if (d < bestD) { bestD = d; best = scenes[i]; }
    }
    return best;
  }
  function currentLink() {
    var s = currentScene();
    return s ? linkFor(s.id) : pageLink();
  }

  /* 每屏右上角的「分享这一屏」 */
  scenes.forEach(function (sec, i) {
    if (!sec.id) sec.id = 'fx-scene-' + (i + 1);
    var btn = D.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-scene-share';
    btn.textContent = '↗ 分享这一屏';
    btn.setAttribute('aria-label', '分享这一屏：' + sceneLabel(sec));
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      copy(linkFor(sec.id), '已复制这一屏的链接 · 打开就在同一处');
    });
    sec.appendChild(btn);
  });

  /* 滚动时把当前屏写进地址栏：直接复制地址栏也能分享到同一屏 */
  var hashBusy = false;
  function syncHash() {
    if (!scenes.length) return;
    var s = currentScene();
    if (!s) return;
    var h = '#' + encodeURIComponent(s.id);
    if (location.hash.toLowerCase() !== h.toLowerCase()) {
      try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {}
    }
    if (!$('#fxShare').hidden) refreshShare();
  }

  var scrollTick = false;
  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(function () {
      syncHash();
      if (fxGrid) fxGrid.style.backgroundPositionY = ((window.pageYOffset || 0) * 0.12).toFixed(1) + 'px';
      scrollTick = false;
    });
  }, { passive: true });

  /* 打开带 hash 的链接：直接落到那一屏并发光提示 */
  var jumped = false;
  function jumpToHash() {
    if (!initialHash || jumped) return;
    jumped = true;
    var el = D.getElementById(initialHash);
    if (!el) return;
    setTimeout(function () {
      try { el.scrollIntoView({ behavior: 'instant', block: 'start' }); }
      catch (e) { el.scrollIntoView(); }
      el.classList.add('fx-target');
      setTimeout(function () { el.classList.remove('fx-target'); }, 1700);
      toast('已定位到：' + (sceneLabel(el) || '这一屏'));
    }, 200);
  }

  /* ---------------- 浮层：命令面板 / 分享 / 帮助 ---------------- */
  var overlay = $('#fxOverlay');
  var panels = { cmd: $('#fxCmd'), share: $('#fxShare'), help: $('#fxHelp') };
  function closePanel() {
    if (!overlay) return;
    overlay.hidden = true;
    Object.keys(panels).forEach(function (k) { if (panels[k]) panels[k].hidden = true; });
    $$('.fx-dock-btn').forEach(function (b) { b.classList.remove('is-on'); });
  }
  function openPanel(name) {
    if (!overlay) return;
    overlay.hidden = false;
    Object.keys(panels).forEach(function (k) { if (panels[k]) panels[k].hidden = k !== name; });
    $$('.fx-dock-btn').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-fx') === name); });
    if (name === 'cmd') {
      renderCmd('');
      var inp = $('#fxCmdInput');
      if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 30); }
    }
    if (name === 'share') refreshShare();
  }
  if (overlay) {
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closePanel(); });
  }
  $$('[data-fx="close"]').forEach(function (b) { b.addEventListener('click', closePanel); });

  /* ---------------- 分享面板 ---------------- */
  function refreshShare() {
    var s = currentScene();
    var where = $('#fxShareWhere');
    var link = $('#fxShareLink');
    if (where) where.textContent = s ? '正在看：' + (sceneLabel(s) || '这一屏') : '当前页面';
    if (link) link.value = currentLink();
  }
  var copyLink = $('#fxCopyLink');
  if (copyLink) copyLink.addEventListener('click', function () { copy(currentLink(), '链接已复制 · 打开就是这一屏'); });
  var copyPage = $('#fxCopyPage');
  if (copyPage) copyPage.addEventListener('click', function () { copy(pageLink(), '本页链接已复制'); });
  var nativeShare = $('#fxNativeShare');
  if (nativeShare) nativeShare.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: D.title, text: '这一屏挺有意思，看看', url: currentLink() }).catch(function () {});
    } else {
      copy(currentLink(), '当前浏览器不支持系统分享，链接已复制');
    }
  });

  /* canvas 生成分享卡片（纯前端，不依赖任何服务） */
  function wrapText(ctx, text, maxW) {
    var lines = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var t = line + text[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = text[i]; }
      else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }
  function makeCard() {
    var cv = D.createElement('canvas');
    cv.width = 900; cv.height = 520;
    var c = cv.getContext('2d');
    var g = c.createLinearGradient(0, 0, 900, 520);
    g.addColorStop(0, '#0a0f22'); g.addColorStop(0.55, '#131a38'); g.addColorStop(1, '#1b1140');
    c.fillStyle = g; c.fillRect(0, 0, 900, 520);
    [[120, 60, 260, 'rgba(79,70,229,.55)'], [780, 120, 240, 'rgba(6,182,212,.42)'], [470, 480, 250, 'rgba(219,39,119,.38)']].forEach(function (a) {
      var rg = c.createRadialGradient(a[0], a[1], 0, a[0], a[1], a[2]);
      rg.addColorStop(0, a[3]); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rg; c.fillRect(a[0] - a[2], a[1] - a[2], a[2] * 2, a[2] * 2);
    });
    c.strokeStyle = 'rgba(148,163,205,.08)'; c.lineWidth = 1;
    for (var x = 0; x <= 900; x += 45) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 520); c.stroke(); }
    for (var y = 0; y <= 520; y += 45) { c.beginPath(); c.moveTo(0, y); c.lineTo(900, y); c.stroke(); }
    var bar = c.createLinearGradient(60, 0, 380, 0);
    bar.addColorStop(0, '#6ee7f9'); bar.addColorStop(0.5, '#8b8cff'); bar.addColorStop(1, '#f472d0');
    c.fillStyle = bar; c.fillRect(60, 58, 96, 6);
    c.fillStyle = '#9fb0d8'; c.font = '600 20px "PingFang SC", sans-serif';
    c.fillText('淡 墨 留 痕   /   DANMO  LIUHEN', 60, 108);
    var title = D.title.replace(/\s*·\s*淡墨留痕\s*$/, '');
    c.fillStyle = '#f2f6ff'; c.font = '800 52px "PingFang SC", sans-serif';
    wrapText(c, title, 780).slice(0, 2).forEach(function (l, i) { c.fillText(l, 60, 192 + i * 66); });
    var s = currentScene();
    c.fillStyle = '#6ee7f9'; c.font = '700 26px "PingFang SC", sans-serif';
    c.fillText(s ? '此刻读到 · ' + (sceneLabel(s) || '这一屏') : '一篇值得读的文章', 60, 336);
    c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(60, 366, 780, 1);
    c.fillStyle = '#aab8da'; c.font = '500 19px "PingFang SC", sans-serif';
    c.fillText('打开链接，直接落在同一屏', 60, 406);
    c.fillStyle = '#7f8fb8'; c.font = '400 17px monospace';
    wrapText(c, currentLink(), 780).slice(0, 2).forEach(function (l, i) { c.fillText(l, 60, 442 + i * 26); });
    var img = $('#fxCardImg');
    var wrapEl = $('#fxCardWrap');
    if (img) img.src = cv.toDataURL('image/png');
    if (wrapEl) wrapEl.hidden = false;
    toast('分享卡片已生成，可以保存发朋友圈了');
  }
  var makeCardBtn = $('#fxMakeCard');
  if (makeCardBtn) makeCardBtn.addEventListener('click', makeCard);
  var dl = $('#fxDownloadCard');
  if (dl) dl.addEventListener('click', function () {
    var img = $('#fxCardImg');
    if (!img || !img.src) return;
    var a = D.createElement('a');
    a.href = img.src;
    a.download = '淡墨留痕-分享卡片.png';
    body.appendChild(a); a.click(); body.removeChild(a);
    toast('卡片已保存');
  });

  /* ---------------- 命令面板 ---------------- */
  var indexData = [];
  fetch('/search-index.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (d) { indexData = Array.isArray(d) ? d : []; })
    .catch(function () {});

  function toggleTheme() {
    var t = R.dataset.theme === 'dark' ? 'light' : 'dark';
    R.dataset.theme = t;
    put('dm-theme', t);
    toast(t === 'dark' ? '极光暗色已开启' : '明亮玻璃已开启');
  }
  function randomPost() {
    if (!indexData.length) { location.href = '/archive/'; return; }
    var it = indexData[Math.floor(Math.random() * indexData.length)];
    location.href = it.url;
  }
  function goScene(sec) {
    try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (e) { sec.scrollIntoView(); }
  }
  function cmdItems(q) {
    var out = [];
    scenes.forEach(function (sec) {
      out.push({ icon: '▸', text: '跳到：' + (sceneLabel(sec) || sec.id), hint: '本页', run: function () { goScene(sec); } });
    });
    [
      { icon: '◐', text: '切换明亮 / 极光主题', hint: 'T', run: toggleTheme },
      { icon: '◈', text: '随机漫游一篇文章', hint: 'R', run: randomPost },
      { icon: '↗', text: '分享当前这一屏', hint: 'S', run: function () { openPanel('share'); } },
      { icon: '?', text: '快捷键与玩法', hint: '?', run: function () { openPanel('help'); } },
      { icon: '⌂', text: '回到首页', hint: '', run: function () { location.href = '/'; } },
      { icon: '≡', text: '全部归档', hint: '', run: function () { location.href = '/archive/'; } },
      { icon: '#', text: '标签广场', hint: '', run: function () { location.href = '/tags/'; } },
      { icon: '⌕', text: '搜索文章', hint: '/', run: function () { location.href = '/search/'; } }
    ].forEach(function (c) { out.push(c); });
    indexData.forEach(function (it) {
      out.push({ icon: '✎', text: it.title, hint: it.date, run: function () { location.href = it.url; } });
    });
    if (!q) return out.slice(0, 12);
    var lq = q.toLowerCase();
    return out.filter(function (c) {
      return (c.text + ' ' + (c.hint || '')).toLowerCase().indexOf(lq) > -1;
    }).slice(0, 14);
  }
  var cmdActive = 0;
  var cmdList = $('#fxCmdList');
  var cmdInput = $('#fxCmdInput');
  function renderCmd(q) {
    if (!cmdList) return;
    var list = cmdItems(q);
    cmdActive = 0;
    if (!list.length) {
      cmdList.innerHTML = '<div class="fx-cmd-empty">没找到匹配的命令或文章</div>';
      return;
    }
    cmdList.innerHTML = list.map(function (c, i) {
      return '<button class="fx-cmd-item' + (i === 0 ? ' is-active' : '') + '" type="button" data-i="' + i + '">' +
        '<span class="fx-ci-icon">' + esc(c.icon) + '</span>' +
        '<span class="fx-ci-text">' + esc(c.text) + '</span>' +
        '<span class="fx-ci-hint">' + esc(c.hint || '') + '</span></button>';
    }).join('');
    cmdList._items = list;
    $$('.fx-cmd-item', cmdList).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = list[parseInt(b.getAttribute('data-i'), 10)];
        if (it) { closePanel(); it.run(); }
      });
    });
  }
  function moveCmd(delta) {
    var items = $$('.fx-cmd-item');
    if (!items.length) return;
    cmdActive = (cmdActive + delta + items.length) % items.length;
    items.forEach(function (b, i) { b.classList.toggle('is-active', i === cmdActive); });
    items[cmdActive].scrollIntoView({ block: 'nearest' });
  }
  function runCmd() {
    var items = $$('.fx-cmd-item');
    if (!items.length || !cmdList._items) return;
    var c = cmdList._items[cmdActive];
    closePanel();
    if (c) c.run();
  }
  if (cmdInput) {
    cmdInput.addEventListener('input', function () {
      if (cmdInput.value.charAt(0) === '/') return;
      renderCmd(cmdInput.value.trim());
    });
    cmdInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveCmd(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveCmd(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (cmdInput.value.charAt(0) === '/') {
          var q = cmdInput.value.slice(1).trim();
          closePanel();
          location.href = '/search/' + (q ? '?q=' + encodeURIComponent(q) : '');
        } else runCmd();
      }
    });
  }

  /* ---------------- 工具坞按钮 / 反应 / 彩蛋 ---------------- */
  $$('#fxDock [data-fx]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-fx');
      if (f === 'close') { closePanel(); return; }
      if (overlay && !overlay.hidden && panels[f] && !panels[f].hidden) closePanel();
      else openPanel(f);
    });
  });
  $$('[data-react]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-react');
      var key = 'fx-react-' + location.pathname + '-' + k;
      var n = (parseInt(get(key) || '0', 10) || 0) + 1;
      put(key, String(n));
      toast(k + ' +1 · 这篇累计 ' + n + ' 次');
      for (var i = 0; i < 7; i++) {
        var s = D.createElement('span');
        s.className = 'fx-confetti';
        s.textContent = k;
        s.style.left = (window.innerWidth * (0.3 + Math.random() * 0.4)) + 'px';
        s.style.animationDuration = (1.5 + Math.random() * 1.2).toFixed(2) + 's';
        s.style.animationDelay = (i * 0.07).toFixed(2) + 's';
        body.appendChild(s);
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200); })(s);
      }
    });
  });

  /* ---------------- 键盘：快捷键 + Konami ---------------- */
  var konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var seq = [];
  function party() {
    body.classList.add('fx-party');
    toast('🎉 彩蛋解锁：极光加速模式');
    var chars = ['✦', '🎉', '◈', '✺', '★', '☄'];
    for (var i = 0; i < 36; i++) {
      var s = D.createElement('span');
      s.className = 'fx-confetti';
      s.textContent = chars[i % chars.length];
      s.style.left = (Math.random() * window.innerWidth) + 'px';
      s.style.color = ['#6ee7f9', '#b98bff', '#f472d0'][i % 3];
      s.style.animationDuration = (1.8 + Math.random() * 1.8).toFixed(2) + 's';
      s.style.animationDelay = (Math.random() * 0.8).toFixed(2) + 's';
      body.appendChild(s);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4200); })(s);
    }
    setTimeout(function () { body.classList.remove('fx-party'); }, 12000);
  }
  D.addEventListener('keydown', function (e) {
    var key = e.key;
    var tag = (D.activeElement && D.activeElement.tagName) || '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (D.activeElement && D.activeElement.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay && !overlay.hidden && !panels.cmd.hidden) closePanel(); else openPanel('cmd');
      return;
    }
    if (key === 'Escape') { closePanel(); return; }
    if (typing) return;

    seq.push(key);
    if (seq.length > konami.length) seq.shift();
    if (seq.join('|') === konami.join('|')) { seq = []; party(); return; }

    if (key === '?') { e.preventDefault(); openPanel('help'); }
    else if (key === 's' || key === 'S') { e.preventDefault(); openPanel('share'); }
    else if (key === 'r' || key === 'R') { e.preventDefault(); randomPost(); }
    else if (key === '/' && location.pathname.indexOf('/search/') !== 0) {
      e.preventDefault();
      openPanel('cmd');
      if (cmdInput) { cmdInput.placeholder = '直接输入关键词，或用 / 前缀跳转全站搜索…'; cmdInput.focus(); }
    }
    else if ((key === 'j' || key === 'k' || key === 'J' || key === 'K') && scenes.length) {
      var cur = currentScene();
      var i = scenes.indexOf(cur);
      var next = key.toLowerCase() === 'j' ? Math.min(scenes.length - 1, i + 1) : Math.max(0, i - 1);
      if (i < 0) next = 0;
      goScene(scenes[next]);
    }
  });

  /* ---------------- 启动 ---------------- */
  window.addEventListener('load', function () {
    syncHash();
    jumpToHash();
  });
  setTimeout(function () { syncHash(); jumpToHash(); }, 260);
})();
