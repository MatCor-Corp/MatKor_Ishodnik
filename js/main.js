/* МатКор — общие скрипты: меню, анимации появления, поиск, уведомления */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = window.MATKOR || { metals: [], alloys: [], elements: [] };

  function norm(s) { return String(s).toLowerCase().replace(/ё/g, 'е'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plural(n, f) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? f[0] : (a >= 2 && a <= 4 && (b < 12 || b > 14) ? f[1] : f[2]); }

  /* ---------- Индекс для поиска ---------- */
  var index = [];
  D.elements.forEach(function (e, i) {
    index.push({ type: 'element', title: e[1], badge: e[0], sub: 'Элемент № ' + (i + 1), url: 'periodic.html?el=' + e[0], kw: e[0] });
  });
  D.metals.forEach(function (m) {
    index.push({ type: 'material', title: m.name, badge: m.sym, sub: 'Металл · ' + m.group.toLowerCase(), url: 'materials.html?open=metals&m=' + m.id, kw: m.sym });
  });
  D.alloys.forEach(function (a) {
    index.push({ type: 'material', title: a.name, badge: a.sym, sub: a.base, url: 'materials.html?open=alloys&m=' + a.id, kw: a.sym });
  });
  [['Справочник материалов', 'materials.html', 'металлы сплавы'], ['Таблица Менделеева', 'periodic.html', 'элементы'],
   ['Коррозия: процессы и защита', 'corrosion.html', 'виды защита ржавчина'], ['Калькулятор коррозии', 'calculator.html', 'скорость расчёт'],
   ['Подбор материала', 'selection.html', 'выбор среда условия'], ['Вопросы и ответы', 'faq.html', 'faq'],
   ['Важные документы', 'documents.html', 'гост iso стандарты']].forEach(function (s) {
    index.push({ type: 'section', title: s[0], badge: '→', sub: 'Раздел сайта', url: s[1], kw: s[2] });
  });

  function search(q) {
    q = norm(q.trim());
    if (!q) return [];
    var res = index.filter(function (i) { return norm(i.title + ' ' + (i.kw || '')).indexOf(q) !== -1; });
    res.sort(function (a, b) {
      var sa = norm(a.title).indexOf(q) === 0 ? 0 : 1, sb = norm(b.title).indexOf(q) === 0 ? 0 : 1;
      return sa - sb;
    });
    return res;
  }
  function mark(title, q) {
    var i = norm(title).indexOf(norm(q.trim()));
    if (i < 0) return esc(title);
    var n = q.trim().length;
    return esc(title.slice(0, i)) + '<mark>' + esc(title.slice(i, i + n)) + '</mark>' + esc(title.slice(i + n));
  }

  /* ---------- Общие утилиты для страниц ---------- */
  function place(pop, anchor) {
    pop.hidden = false;
    var r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
    var top = r.bottom + 10, side = 'bottom';
    if (top + ph > window.innerHeight - 8) { top = Math.max(8, r.top - ph - 10); side = 'top'; }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.setAttribute('data-side', side);
    pop.style.setProperty('--ax', Math.min(Math.max(20, r.left + r.width / 2 - left), pw - 20) + 'px');
  }

  var toasts = document.createElement('div');
  toasts.className = 'toasts';
  toasts.setAttribute('aria-live', 'polite');
  document.body.appendChild(toasts);
  function toast(msg, type) {
    var t = document.createElement('div');
    t.className = 'toast toast--' + (type || 'info');
    t.textContent = msg;
    toasts.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-on'); });
    setTimeout(function () { t.classList.remove('is-on'); setTimeout(function () { t.remove(); }, 300); }, 3800);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-toast]');
    if (b) { e.preventDefault(); toast(b.getAttribute('data-toast'), b.getAttribute('data-toast-type')); }
  });

  window.MK = { $: $, $$: $$, norm: norm, esc: esc, plural: plural, search: search, mark: mark, place: place, toast: toast, reduce: reduce };

  /* ---------- Меню ---------- */
  var navBtn = $('.nav-toggle'), nav = $('.nav');
  if (navBtn && nav) {
    navBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navBtn.setAttribute('aria-expanded', open);
    });
  }
  var menuItem = $('.nav__item--menu');
  if (menuItem) {
    var tgl = $('.nav__toggle', menuItem);
    tgl.addEventListener('click', function () {
      var open = menuItem.classList.toggle('is-open');
      tgl.setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', function (e) {
      if (!menuItem.contains(e.target)) { menuItem.classList.remove('is-open'); tgl.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { menuItem.classList.remove('is-open'); tgl.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Анимация появления и счётчики ---------- */
  function countUp(el) {
    var to = +el.getAttribute('data-count');
    if (reduce) { el.textContent = to; return; }
    var t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / 1400, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('is-visible');
        $$('[data-count]', el).forEach(countUp);
        if (el.hasAttribute('data-count')) countUp(el);
        io.unobserve(el);
        setTimeout(function () { el.removeAttribute('data-reveal'); el.style.removeProperty('--d'); }, 1500);
      });
    }, { threshold: 0.15 });
    $$('[data-reveal]').forEach(function (el) {
      el.style.setProperty('--d', (el.getAttribute('data-delay') || 0) + 'ms');
      io.observe(el);
    });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
    $$('[data-count]').forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  }

  /* ---------- Раскрывающаяся панель по галочке ---------- */
  $$('[data-toggle]').forEach(function (cb) {
    var t = $(cb.getAttribute('data-toggle'));
    if (!t) return;
    function sync() {
      t.classList.toggle('is-open', cb.checked);
      t.setAttribute('aria-hidden', String(!cb.checked));
      if (cb.checked) t.removeAttribute('inert'); else t.setAttribute('inert', '');
    }
    cb.addEventListener('change', sync);
    sync();
  });

  /* ---------- Оглавление статьи ---------- */
  var toc = $$('.toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    var map = {};
    toc.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          toc.forEach(function (a) { a.classList.remove('is-active'); });
          map[e.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-15% 0px -75% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Подсказки поиска ---------- */
  var ORDER = [['element', 'Элементы'], ['material', 'Материалы'], ['section', 'Разделы']];
  $$('form[data-suggest]').forEach(function (form) {
    var input = $('input[type=search]', form);
    var panel = document.createElement('div');
    panel.className = 'suggest';
    panel.hidden = true;
    form.appendChild(panel);

    function close() { panel.hidden = true; }
    function items() { return $$('.suggest__item, .suggest__all', panel); }
    function render() {
      var q = input.value;
      if (!q.trim()) { close(); return; }
      var res = search(q), html = '';
      if (!res.length) {
        html = '<div class="suggest__empty"><strong>Ничего не найдено по запросу «' + esc(q.trim()) + '»</strong><span>Проверьте написание или попробуйте: сталь, титан, коррозия</span></div>';
      } else {
        ORDER.forEach(function (g) {
          var part = res.filter(function (r) { return r.type === g[0]; }).slice(0, 3);
          if (!part.length) return;
          html += '<p class="suggest__label">' + g[1] + '</p>';
          part.forEach(function (r) {
            html += '<a class="suggest__item" href="' + r.url + '" role="option"><span class="suggest__badge suggest__badge--' + r.type + '">' + esc(r.badge) + '</span><span class="suggest__text"><strong>' + mark(r.title, q) + '</strong><small>' + esc(r.sub) + '</small></span></a>';
          });
        });
        html += '<a class="suggest__all" href="search.html?q=' + encodeURIComponent(q.trim()) + '">Показать все результаты (' + res.length + ') →</a>';
      }
      panel.innerHTML = html;
      panel.hidden = false;
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { var it = items()[0]; if (it) { e.preventDefault(); it.focus(); } }
      if (e.key === 'Escape') close();
    });
    panel.addEventListener('keydown', function (e) {
      var list = items(), i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) input.focus(); else list[i - 1].focus(); }
      if (e.key === 'Escape') { close(); input.focus(); }
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
  });
})();
