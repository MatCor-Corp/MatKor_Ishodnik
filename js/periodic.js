/* Таблица Менделеева: построение таблицы, всплывающие карточки, анимация ожидания */
(function () {
  'use strict';
  var D = window.MATKOR, MK = window.MK;
  var root = document.getElementById('ptable'), pop = document.getElementById('pop');
  if (!root) return;

  var CATN = { al: 'Щелочной металл', ae: 'Щёлочноземельный металл', tm: 'Переходный металл', pt: 'Постпереходный металл', md: 'Полуметалл', nm: 'Неметалл', hl: 'Галоген', ng: 'Благородный газ', la: 'Лантаноид', ac: 'Актиноид' };
  function inList(z, a) { return a.indexOf(z) !== -1; }
  function cat(z) {
    if (inList(z, [3, 11, 19, 37, 55, 87])) return 'al';
    if (inList(z, [4, 12, 20, 38, 56, 88])) return 'ae';
    if (inList(z, [13, 31, 49, 50, 81, 82, 83, 113, 114, 115, 116])) return 'pt';
    if (inList(z, [5, 14, 32, 33, 51, 52])) return 'md';
    if (inList(z, [9, 17, 35, 53, 85, 117])) return 'hl';
    if (inList(z, [2, 10, 18, 36, 54, 86, 118])) return 'ng';
    if (inList(z, [1, 6, 7, 8, 15, 16, 34])) return 'nm';
    if (z >= 57 && z <= 71) return 'la';
    if (z >= 89 && z <= 103) return 'ac';
    return 'tm';
  }
  function pos(z) {
    if (z === 1) return [1, 1];
    if (z === 2) return [18, 1];
    if (z <= 4) return [z - 2, 2];
    if (z <= 10) return [z + 8, 2];
    if (z <= 12) return [z - 10, 3];
    if (z <= 18) return [z, 3];
    if (z <= 36) return [z - 18, 4];
    if (z <= 54) return [z - 36, 5];
    if (z <= 56) return [z - 54, 6];
    if (z <= 71) return [z - 54, 9];
    if (z <= 86) return [z - 68, 6];
    if (z <= 88) return [z - 86, 7];
    if (z <= 103) return [z - 86, 10];
    return [z - 100, 7];
  }

  var html = '';
  D.elements.forEach(function (e, i) {
    var z = i + 1, p = pos(z), c = cat(z), rel = D.rel.indexOf(e[0]) !== -1;
    html += '<button type="button" class="pcell pcell--' + c + (rel ? ' is-rel' : '') + '" data-z="' + z + '" style="grid-column:' + p[0] + ';grid-row:' + p[1] + '" aria-label="' + e[1] + ', ' + e[0] + ', номер ' + z + '">' +
      '<span class="pcell__z">' + z + '</span><span class="pcell__s">' + e[0] + '</span>' + (rel ? '<i class="pcell__dot"></i>' : '') + '</button>';
  });
  html += '<div class="pcell pcell--ph" style="grid-column:3;grid-row:6"><span>57–71</span></div><div class="pcell pcell--ph" style="grid-column:3;grid-row:7"><span>89–103</span></div>';
  html += '<p class="plabel" style="grid-column:1/3;grid-row:9">Лантаноиды</p><p class="plabel" style="grid-column:1/3;grid-row:10">Актиноиды</p>';
  root.insertAdjacentHTML('beforeend', html);

  var hideT = null, pinned = null;
  function info(z) {
    var e = D.elements[z - 1], s = e[0], c = cat(z), p = pos(z);
    var m = D.metals.filter(function (x) { return x.sym === s; })[0];
    var x = m || D.extra[s];
    var place = (z >= 57 && z <= 71) ? 'лантаноид · период 6' : (z >= 89 && z <= 103) ? 'актиноид · период 7' : 'группа ' + p[0] + ' · период ' + p[1];
    return { z: z, s: s, name: e[1], mass: e[2], c: c, x: x, isMetal: !!m, place: place };
  }
  function tile(l, v) { return '<div class="pop__tile"><span>' + l + '</span><b>' + v + '</b></div>'; }
  function popHTML(z) {
    var i = info(z), head = '<div class="pop__head"><span class="pop__sym pop__sym--' + (i.x ? 'brand' : i.c) + '">' + i.s + '</span><div><h3>' + i.name + '</h3><p>№ ' + z + ' · ' + i.place + '</p></div>' +
      (i.x ? '<span class="pop__tag"><i></i>В справочнике</span>' : '<span class="pop__tag pop__tag--' + i.c + '">' + CATN[i.c] + '</span>') + '</div>';
    if (i.x) {
      return head + '<p class="pop__desc">' + i.x.desc + '</p><div class="pop__tiles">' + tile('Атомная масса', i.mass) + tile('Плотность', i.x.density) + tile('Температура плавления', i.x.melt) + tile('Категория', CATN[i.c]) + '</div>' +
        '<div class="pop__corr"><span>Коррозионная стойкость</span><b class="badge badge--' + i.x.lvl + '">' + i.x.corr + '</b></div><p class="pop__note">' + i.x.note + '</p>' +
        '<a class="btn btn--primary btn--sm" href="' + (i.isMetal ? 'materials.html?open=metals&m=' + i.s : 'selection.html') + '">' + (i.isMetal ? 'Открыть в справочнике' : 'Подобрать материал') + '</a>';
    }
    var f = D.formula[i.s] || i.s;
    return head + '<p class="pop__desc">' + (D.over[i.s] || D.gen[i.c]) + '</p><div class="pop__formula"><span>Формула</span><b>' + f + '</b></div><div class="pop__tiles">' + tile('Атомная масса', i.mass) + tile('Категория', CATN[i.c]) + '</div>' +
      '<p class="pop__note pop__note--muted">Не входит в справочник материалов</p>';
  }
  function show(cell) {
    clearTimeout(hideT);
    pop.innerHTML = popHTML(+cell.getAttribute('data-z'));
    pop.classList.remove('is-on');
    MK.place(pop, cell);
    void pop.offsetWidth;
    pop.classList.add('is-on');
    root.classList.add('has-hover');
    Array.prototype.forEach.call(root.querySelectorAll('.is-hot'), function (c) { c.classList.remove('is-hot'); });
    cell.classList.add('is-hot');
  }
  function hide() {
    pinned = null; pop.hidden = true; pop.classList.remove('is-on'); root.classList.remove('has-hover');
    Array.prototype.forEach.call(root.querySelectorAll('.is-hot'), function (c) { c.classList.remove('is-hot'); });
  }
  function later() { clearTimeout(hideT); hideT = setTimeout(function () { if (!pinned) hide(); }, 140); }

  root.addEventListener('mouseover', function (e) { var c = e.target.closest('.pcell[data-z]'); if (c && !pinned) show(c); });
  root.addEventListener('mouseout', function (e) { if (e.target.closest('.pcell[data-z]')) later(); });
  root.addEventListener('focusin', function (e) { var c = e.target.closest('.pcell[data-z]'); if (c) show(c); });
  root.addEventListener('focusout', later);
  root.addEventListener('click', function (e) {
    var c = e.target.closest('.pcell[data-z]');
    if (!c) return;
    var z = c.getAttribute('data-z');
    if (pinned === z) { hide(); return; }
    show(c); pinned = z;
  });
  pop.addEventListener('mouseenter', function () { clearTimeout(hideT); });
  pop.addEventListener('mouseleave', later);
  document.addEventListener('click', function (e) { if (!e.target.closest('.pcell') && !e.target.closest('#pop')) hide(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true });

  var only = document.getElementById('only-rel');
  if (only) only.addEventListener('change', function () { root.classList.toggle('only-rel', only.checked); });

  /* анимация ожидания: случайный элемент по теме мягко подсвечивается */
  if (!MK.reduce) {
    var rels = Array.prototype.slice.call(root.querySelectorAll('.pcell.is-rel'));
    setInterval(function () {
      if (pinned || !pop.hidden || !rels.length) return;
      var c = rels[Math.floor(Math.random() * rels.length)];
      c.classList.add('glow');
      setTimeout(function () { c.classList.remove('glow'); }, 1500);
    }, 2200);
  }

  var el = new URLSearchParams(location.search).get('el');
  if (el) {
    var z = D.elements.map(function (e) { return e[0]; }).indexOf(el) + 1;
    var cell = z && root.querySelector('[data-z="' + z + '"]');
    if (cell) setTimeout(function () { cell.scrollIntoView({ block: 'center' }); cell.focus(); show(cell); pinned = String(z); }, 300);
  }
})();
