/* Страница результатов поиска */
(function () {
  'use strict';
  var MK = window.MK, out = document.getElementById('results');
  if (!out) return;
  var q = (new URLSearchParams(location.search).get('q') || '').trim();
  var input = document.getElementById('q');
  if (input) input.value = q;
  var meta = document.getElementById('meta');
  if (!q) { meta.textContent = 'Введите запрос, например «сталь», «титан» или «коррозия».'; return; }
  var res = MK.search(q);
  var G = [['element', 'Элементы'], ['material', 'Материалы'], ['section', 'Разделы']];
  if (!res.length) {
    meta.textContent = 'По запросу «' + q + '» ничего не найдено';
    out.innerHTML = '<div class="empty"><strong>Ничего не найдено</strong><p>Проверьте написание или попробуйте другой запрос.</p><div class="chips"><a class="chip" href="search.html?q=сталь">Сталь</a><a class="chip" href="search.html?q=титан">Титан</a><a class="chip" href="search.html?q=коррозия">Коррозия</a></div><a class="btn btn--secondary" href="materials.html">Открыть справочник материалов</a></div>';
    return;
  }
  meta.textContent = 'Найдено ' + res.length + ' по запросу «' + q + '»';
  out.innerHTML = G.map(function (g) {
    var part = res.filter(function (r) { return r.type === g[0]; });
    if (!part.length) return '';
    return '<section class="rgroup"><h2>' + g[1] + ' <span>' + part.length + '</span></h2><div class="rlist">' + part.map(function (r, i) {
      return '<a class="rcard" style="--i:' + Math.min(i, 12) + '" href="' + r.url + '"><span class="suggest__badge suggest__badge--' + r.type + '">' + MK.esc(r.badge) + '</span><span><strong>' + MK.mark(r.title, q) + '</strong><small>' + MK.esc(r.sub) + '</small></span></a>';
    }).join('') + '</div></section>';
  }).join('');
})();
