/* Справочник материалов: окно со списком, всплывающая карточка и вкладка «Решётки» */
(function () {
  'use strict';
  var D = window.MATKOR, MK = window.MK;
  var dlg = document.getElementById('dlg');
  if (!dlg) return;
  var $ = function (s) { return dlg.querySelector(s); };
  var grid = $('#mgrid'), chipsEl = $('#mchips'), countEl = $('#mcount'), titleEl = $('#mtitle'), subEl = $('#msub'),
      searchEl = $('#msearch'), emptyEl = $('#mempty'), listBox = $('#mlist'), latBox = $('#mlattice'),
      viewBtns = Array.prototype.slice.call(dlg.querySelectorAll('[data-view]')), pop = document.getElementById('pop');
  var CFG = {
    metals: { title: 'Металлы', list: D.metals, groups: ['Все', 'Чёрные', 'Цветные', 'Лёгкие', 'Благородные', 'Тугоплавкие'], noun: ['металл', 'металла', 'металлов'], ph: 'Найти металл...' },
    alloys: { title: 'Сплавы', list: D.alloys, groups: ['Все', 'Стали и чугуны', 'Медные', 'Алюминиевые', 'Титановые и никелевые'], noun: ['сплав', 'сплава', 'сплавов'], ph: 'Найти сплав...' }
  };
  var kind = 'metals', view = 'list', filter = 'Все', hideT = null, pinned = null, opener = null, raf = null, scenes = [];

  /* ---------- Список ---------- */
  function visible() {
    var q = MK.norm(searchEl.value.trim());
    return CFG[kind].list.filter(function (it) {
      return (filter === 'Все' || it.group === filter) && (!q || MK.norm(it.name + ' ' + it.sym).indexOf(q) !== -1);
    });
  }
  function renderList() {
    var c = CFG[kind], list = visible();
    searchEl.placeholder = c.ph;
    chipsEl.innerHTML = c.groups.map(function (g) {
      return '<button type="button" class="chip' + (g === filter ? ' is-active' : '') + '" data-g="' + g + '">' + g + '</button>';
    }).join('');
    grid.innerHTML = list.map(function (it) {
      var small = it.sym.length > 4 ? ' mtile__sym--sm' : '';
      var z = kind === 'metals' ? '<span class="mtile__z">' + it.z + '</span>' : '';
      return '<button type="button" class="mtile" data-id="' + it.id + '"><span class="mtile__sym' + small + '">' + MK.esc(it.sym) + '</span>' + z +
        '<strong>' + MK.esc(it.name) + '</strong><small>' + MK.esc(kind === 'metals' ? it.group : it.base) + '</small></button>';
    }).join('');
    emptyEl.hidden = list.length > 0;
    countEl.textContent = 'Показано ' + list.length + ' из ' + c.list.length + ' ' + MK.plural(c.list.length, c.noun);
  }
  function find(id) { return CFG[kind].list.filter(function (x) { return x.id === id; })[0]; }
  function latText(it) {
    return it.latnote || it.lat.map(function (k) { return D.lattices[k].name; }).join(' + ');
  }
  function popHTML(it) {
    var sub = kind === 'metals' ? '№ ' + it.z + ' · ' + it.group.toLowerCase() : it.base;
    return '<div class="pop__head"><span class="pop__sym' + (it.sym.length > 4 ? ' pop__sym--sm' : '') + '">' + MK.esc(it.sym) + '</span><div><h3>' + MK.esc(it.name) + '</h3><p>' + MK.esc(sub) + '</p></div></div>' +
      '<p class="pop__desc">' + MK.esc(it.desc) + '</p>' +
      '<dl class="pop__props"><div><dt>Плотность</dt><dd>' + it.density + '</dd></div><div><dt>Температура плавления</dt><dd>' + it.melt + '</dd></div>' +
      '<div class="pop__wide"><dt>Кристаллическая решётка</dt><dd>' + MK.esc(latText(it)) + '</dd></div></dl>' +
      '<div class="pop__corr"><span>Коррозионная стойкость</span><b class="badge badge--' + it.lvl + '">' + it.corr + '</b></div>' +
      '<p class="pop__note">' + MK.esc(it.note) + '</p><a class="pop__link" href="selection.html">Подобрать для среды →</a>';
  }
  function showPop(tile) {
    clearTimeout(hideT);
    var it = find(tile.getAttribute('data-id'));
    if (!it) return;
    pop.innerHTML = popHTML(it);
    pop.classList.remove('is-on');
    MK.place(pop, tile);
    void pop.offsetWidth;
    pop.classList.add('is-on');
  }
  function hidePop() { pinned = null; pop.hidden = true; pop.classList.remove('is-on'); }
  function later() { clearTimeout(hideT); hideT = setTimeout(function () { if (!pinned) hidePop(); }, 140); }

  grid.addEventListener('mouseover', function (e) { var t = e.target.closest('.mtile'); if (t && !pinned) showPop(t); });
  grid.addEventListener('mouseout', function (e) { if (e.target.closest('.mtile')) later(); });
  grid.addEventListener('focusin', function (e) { var t = e.target.closest('.mtile'); if (t) showPop(t); });
  grid.addEventListener('focusout', later);
  grid.addEventListener('click', function (e) {
    var t = e.target.closest('.mtile');
    if (!t) return;
    var id = t.getAttribute('data-id');
    if (pinned === id) { hidePop(); return; }
    showPop(t); pinned = id;
  });
  pop.addEventListener('mouseenter', function () { clearTimeout(hideT); });
  pop.addEventListener('mouseleave', later);
  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (b) { filter = b.getAttribute('data-g'); hidePop(); renderList(); }
  });
  searchEl.addEventListener('input', function () { hidePop(); renderList(); });

  /* ---------- Решётки: 3D-ячейки на canvas ---------- */
  var CUBE = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  function cubeCorners(z) { return [[-1, -1, -z, 0], [1, -1, -z, 0], [1, 1, -z, 0], [-1, 1, -z, 0], [-1, -1, z, 0], [1, -1, z, 0], [1, 1, z, 0], [-1, 1, z, 0]]; }
  function geometry(k) {
    if (k === 'bcc') return { pts: cubeCorners(1).concat([[0, 0, 0, 1]]), edges: CUBE, s: 40 };
    if (k === 'bct') return { pts: cubeCorners(0.6).concat([[0, 0, 0, 1]]), edges: CUBE, s: 40 };
    if (k === 'fcc') return { pts: cubeCorners(1).concat([[1, 0, 0, 1], [-1, 0, 0, 1], [0, 1, 0, 1], [0, -1, 0, 1], [0, 0, 1, 1], [0, 0, -1, 1]]), edges: CUBE, s: 40 };
    var pts = [], e = [], i, a, h = 0.82;
    for (i = 0; i < 6; i++) { a = i * Math.PI / 3; pts.push([Math.cos(a), Math.sin(a), h, 0]); }
    pts.push([0, 0, h, 1]);
    for (i = 0; i < 6; i++) { a = i * Math.PI / 3; pts.push([Math.cos(a), Math.sin(a), -h, 0]); }
    pts.push([0, 0, -h, 1]);
    [30, 150, 270].forEach(function (d) { var r = d * Math.PI / 180; pts.push([0.577 * Math.cos(r), 0.577 * Math.sin(r), 0, 1]); });
    for (i = 0; i < 6; i++) { e.push([i, (i + 1) % 6]); e.push([7 + i, 7 + (i + 1) % 6]); e.push([i, 7 + i]); }
    return { pts: pts, edges: e, s: 46 };
  }
  function draw(sc, t) {
    var c = sc.ctx, W = sc.w, H = sc.h, g = sc.geo, th = sc.fixed ? 0.7 : t / 2600, tilt = 0.55;
    c.clearRect(0, 0, W, H);
    var ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(tilt), sp = Math.sin(tilt);
    var P = g.pts.map(function (p) {
      var x = p[0] * ct + p[1] * st, y0 = -p[0] * st + p[1] * ct, z = p[2];
      var y = y0 * cp - z * sp, zz = y0 * sp + z * cp;
      var k = 1 + zz * 0.07;
      return { x: W / 2 + x * g.s * k, y: H / 2 + y * g.s * k, z: zz, c: p[3], k: k };
    });
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(30,128,117,.4)';
    g.edges.forEach(function (e) { c.beginPath(); c.moveTo(P[e[0]].x, P[e[0]].y); c.lineTo(P[e[1]].x, P[e[1]].y); c.stroke(); });
    P.map(function (p, i) { return i; }).sort(function (a, b) { return P[a].z - P[b].z; }).forEach(function (i) {
      var p = P[i], r = 8.5 * p.k, a = 0.55 + 0.45 * ((p.z + 2) / 4);
      c.globalAlpha = Math.max(0.5, Math.min(1, a));
      c.fillStyle = p.c ? '#F4A340' : '#2A9D8F';
      c.beginPath(); c.arc(p.x, p.y, r, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.35, 0, 6.2832); c.fill();
    });
    c.globalAlpha = 1;
  }
  function loop(t) {
    scenes.forEach(function (sc) { draw(sc, t); });
    raf = requestAnimationFrame(loop);
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = null; }
  function renderLattice() {
    var c = CFG[kind], order = ['bcc', 'fcc', 'hcp', 'bct'];
    var used = order.filter(function (k) { return c.list.some(function (it) { return it.lat.indexOf(k) !== -1; }); });
    latBox.innerHTML = used.map(function (k) {
      var L = D.lattices[k];
      var mats = c.list.filter(function (it) { return it.lat.indexOf(k) !== -1; });
      return '<article class="lcard"><canvas class="lcard__cv" data-k="' + k + '" aria-label="Ячейка ' + L.name + '"></canvas>' +
        '<h3>' + L.name + '</h3><p class="lcard__full">' + L.full + '</p><p class="lcard__desc">' + L.desc + '</p>' +
        '<dl class="lcard__facts"><div><dt>Соседей у атома</dt><dd>' + L.cn + '</dd></div><div><dt>Плотность упаковки</dt><dd>' + L.pack + '</dd></div></dl>' +
        '<p class="lcard__label">' + (kind === 'metals' ? 'Металлы' : 'Сплавы') + ' с такой решёткой</p><div class="chips">' +
        mats.map(function (it) { return '<button type="button" class="chip chip--sm" data-id="' + it.id + '">' + MK.esc(it.sym) + '</button>'; }).join('') + '</div></article>';
    }).join('');
    var dpr = window.devicePixelRatio || 1;
    scenes = Array.prototype.map.call(latBox.querySelectorAll('canvas'), function (cv) {
      var w = cv.clientWidth || 220, h = cv.clientHeight || 170;
      cv.width = w * dpr; cv.height = h * dpr;
      var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
      return { ctx: ctx, w: w, h: h, geo: geometry(cv.getAttribute('data-k')), fixed: MK.reduce };
    });
    countEl.textContent = 'Типов решёток: ' + used.length + ' · оранжевые атомы — в центре ячейки или грани';
    stopLoop();
    if (MK.reduce) scenes.forEach(function (sc) { draw(sc, 0); }); else raf = requestAnimationFrame(loop);
  }
  latBox.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    setView('list'); filter = 'Все'; searchEl.value = ''; renderList();
    var t = grid.querySelector('[data-id="' + b.getAttribute('data-id') + '"]');
    if (t) { t.focus(); t.scrollIntoView({ block: 'center' }); showPop(t); pinned = t.getAttribute('data-id'); }
  });

  /* ---------- Режимы и открытие окна ---------- */
  function setView(v) {
    view = v; hidePop();
    viewBtns.forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-view') === v); b.setAttribute('aria-selected', String(b.getAttribute('data-view') === v)); });
    listBox.hidden = v !== 'list'; latBox.hidden = v !== 'lattice';
    dlg.classList.toggle('is-lattice', v === 'lattice');
    subEl.textContent = v === 'list' ? 'Наведите на материал, чтобы увидеть описание и характеристики' : 'Так атомы расположены в кристалле: ячейка вращается, чтобы её было видно со всех сторон';
    if (v === 'list') { stopLoop(); renderList(); } else renderLattice();
  }
  viewBtns.forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });

  function open(k, id, from, v) {
    kind = k; filter = 'Все'; searchEl.value = ''; opener = from || null;
    titleEl.textContent = CFG[k].title;
    if (!dlg.open) dlg.showModal();
    setView(v || 'list');
    if (id && view === 'list') {
      var t = grid.querySelector('[data-id="' + id + '"]');
      if (t) { t.focus(); showPop(t); pinned = id; }
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); open(b.getAttribute('data-open'), null, b, b.getAttribute('data-view')); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.group[data-kind]'), function (g) {
    g.addEventListener('click', function (e) { if (!e.target.closest('button')) open(g.getAttribute('data-kind'), null, g); });
  });
  $('#mclose').addEventListener('click', function () { dlg.close(); });
  $('#mclose2').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { hidePop(); stopLoop(); if (opener) opener.focus(); });
  window.addEventListener('scroll', hidePop, true);

  var p = new URLSearchParams(location.search);
  if (p.get('open') && CFG[p.get('open')]) open(p.get('open'), p.get('m'), null, p.get('view'));
})();
