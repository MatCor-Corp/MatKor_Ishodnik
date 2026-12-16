/* Подбор материала: оценка скорости коррозии для условий эксплуатации и разбивка на три группы */
(function () {
  'use strict';
  var D = window.MATKOR, R = window.MK_RATES, MK = window.MK || {};
  var form = document.getElementById('sel-form');
  if (!form || !R) return;
  var $ = function (id) { return document.getElementById(id); };
  var F = { env: $('s-env'), conc: $('s-conc'), temp: $('s-temp'), load: $('s-load'), ph: $('s-ph'), flow: $('s-flow'), press: $('s-press'), o2: $('s-o2') };
  var out = $('results'), headBox = $('res-head');

  var ALL = D.metals.map(function (m) { return { id: m.id, name: m.name, kind: 'metals', melt: m.melt }; })
    .concat(D.alloys.map(function (a) { return { id: a.id, name: a.name, kind: 'alloys', melt: a.melt }; }));
  var ACTIVE = ['Fe', 'st3', 'cast-iron', 'Zn', 'Mg'], COPPER = ['Cu', 'l63', 'braj9-4', 'cuni', 'monel'], ALU = ['Al', 'd16', 'amg6'];
  var LOAD = { static: 1, cyclic: 1.2, impact: 1.4 }, LOAD_T = { static: 'статическая нагрузка', cyclic: 'циклическая нагрузка', impact: 'ударная нагрузка' };
  var ICON = { ok: '<path d="M5 12.5l5 5 9-10"/>', warn: '<path d="M12 7v6M12 16.5v.01"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>' };
  var META = { ok: ['Рекомендуется', 'Можно использовать'], warn: ['Ограниченно', 'Только с оговорками'], no: ['Не рекомендуется', 'Лучше выбрать другой'] };

  function num(el) { return parseFloat(String(el.value).replace(/\s/g, '').replace(',', '.')); }
  function fmt(n, sig) { return n.toLocaleString('ru-RU', { maximumSignificantDigits: sig }); }
  function esc(s) { return MK.esc ? MK.esc(s) : String(s); }
  function setErr(key, msg) {
    var el = F[key], box = el.closest('.field'), p = $('err-' + key);
    box.classList.toggle('has-error', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (p) p.textContent = msg || '';
  }

  /* поле концентрации зависит от среды */
  function syncConc() {
    var m = R.conc[F.env.value], lab = form.querySelector('label[for=s-conc]'), unit = $('s-conc-unit');
    if (m) {
      F.conc.disabled = false; lab.textContent = m.label; unit.textContent = '%';
      F.conc.placeholder = String(m.def);
      if (!F.conc.value || F.conc.dataset.auto === '1') { F.conc.value = String(m.def); F.conc.dataset.auto = '1'; }
    } else {
      F.conc.disabled = true; F.conc.value = ''; F.conc.dataset.auto = '0'; F.conc.placeholder = '—'; lab.textContent = 'Концентрация'; unit.textContent = '';
      setErr('conc', '');
    }
  }
  F.env.addEventListener('change', syncConc);
  F.conc.addEventListener('input', function () { F.conc.dataset.auto = '0'; });

  /* ---------- Оценка ---------- */
  function meltC(s) { var m = /\d[\d\s]*/.exec(s); return m ? parseFloat(m[0].replace(/\s/g, '')) : Infinity; }
  function concFactor(env, c) {
    if (env === 'sea') return c <= 3.5 ? 0.5 + 0.17 * c : Math.max(0.6, 1.1 - 0.02 * (c - 3.5));
    if (env === 'acid') return Math.min(8, Math.max(0.05, Math.pow(c / R.conc.acid.def, 0.7)));
    if (env === 'alkali') return Math.min(6, Math.max(0.1, Math.pow(c / R.conc.alkali.def, 0.5)));
    return 1;
  }
  function reason(rate) {
    if (rate === 0) return 'Практически не корродирует';
    if (rate <= 0.001) return 'Практически не корродирует';
    if (rate <= 0.01) return 'Очень высокая стойкость';
    if (rate <= 0.05) return 'Высокая стойкость';
    if (rate <= 0.1) return 'Заметная коррозия';
    if (rate <= 0.5) return 'Быстрая коррозия';
    return 'Сильное разрушение';
  }
  function evaluate(c) {
    var water = c.env === 'sea' || c.env === 'fresh';
    return ALL.map(function (m) {
      var cell = R.mats[m.id][c.env], rate = cell[0], flag = cell[1], f = 1, why = '', level;
      if (rate > 0) {
        f *= Math.min(16, Math.max(0.25, Math.pow(2, (c.temp - 20) / 10)));
        f *= c.conc != null ? concFactor(c.env, c.conc) : 1;
        f *= LOAD[c.load];
        if (water && c.ph != null) {
          if (c.ph < 6 && (ACTIVE.indexOf(m.id) !== -1 || ALU.indexOf(m.id) !== -1)) f *= 1 + (6 - c.ph) * 0.6;
          if (c.ph > 9 && (ALU.indexOf(m.id) !== -1 || m.id === 'Zn')) f *= 1 + (c.ph - 9);
        }
        if (c.flow != null && c.flow > 1.5) {
          if (COPPER.indexOf(m.id) !== -1) f *= 1 + 0.3 * (c.flow - 1.5);
          else if (ALU.indexOf(m.id) !== -1) f *= 1 + 0.1 * (c.flow - 1.5);
        }
        if (water && c.o2 === 'no' && (ACTIVE.indexOf(m.id) !== -1 || COPPER.indexOf(m.id) !== -1)) f *= 0.3;
        rate *= f;
      }
      level = rate <= 0.05 ? 'ok' : rate <= 0.1 ? 'warn' : 'no';
      why = reason(rate);
      if (flag && level !== 'no') { if (level === 'ok') level = 'warn'; why = flag; }
      if (flag && level === 'no') why = flag;
      if (/питтинг/i.test(flag) && c.env === 'sea' && c.temp > 60) { level = 'no'; why = 'Питтинг и растрескивание при нагреве'; }
      if (c.temp > 0.5 * meltC(m.melt)) { level = 'no'; why = 'Слишком близко к температуре плавления'; }
      return { m: m, rate: rate, level: level, why: why };
    });
  }
  function fmtRate(r) {
    if (r === 0) return '0';
    if (r < 0.001) return '&lt; 0,001';
    if (r >= 10) return '&gt; 10';
    return '≈ ' + fmt(r, 2);
  }

  /* ---------- Вывод ---------- */
  function card(kind, list, idx) {
    var total = list.length, rows = list.map(function (x, i) {
      return '<li' + (i >= 4 ? ' hidden data-more' : '') + '><a href="materials.html?open=' + x.m.kind + '&m=' + encodeURIComponent(x.m.id) + '"><div><strong>' + esc(x.m.name) + '</strong><span>' + esc(x.why) + '</span></div><b>' + fmtRate(x.rate) + '<em>мм/год</em></b></a></li>';
    }).join('');
    if (!total) rows = '<li class="rescard__none">Подходящих материалов нет</li>';
    var foot = total > 4 ? '<button type="button" class="rescard__foot" data-all="' + total + '">Показать все ' + total + ' →</button>' : '<span class="rescard__foot rescard__foot--empty"></span>';
    return '<article class="rescard rescard--' + kind + '" style="--i:' + idx + '"><div class="rescard__head"><span class="rescard__ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[kind] + '</svg></span><div><h3>' + META[kind][0] + '</h3><p>' + META[kind][1] + '</p></div><span class="rescard__cnt">' + total + '</span></div><ul>' + rows + '</ul>' + foot + '</article>';
  }
  function show(c, res) {
    var g = { ok: [], warn: [], no: [] };
    res.forEach(function (x) { g[x.level].push(x); });
    g.ok.sort(function (a, b) { return a.rate - b.rate; });
    g.warn.sort(function (a, b) { return a.rate - b.rate; });
    g.no.sort(function (a, b) { return b.rate - a.rate; });
    var cond = [R.env[c.env]];
    if (c.conc != null) cond.push(fmt(c.conc, 3) + ' %');
    cond.push(fmt(c.temp, 3) + ' °C', LOAD_T[c.load]);
    headBox.innerHTML = '<h2>Результат подбора</h2><p>Найдено ' + res.length + ' материалов для условий: ' + esc(cond.join(', ')) + '</p>';
    out.className = 'res3';
    out.innerHTML = card('ok', g.ok, 0) + card('warn', g.warn, 1) + card('no', g.no, 2);
  }
  out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-all]');
    if (!b) return;
    var more = b.closest('.rescard').querySelectorAll('[data-more]'), open = b.getAttribute('data-open') !== '1';
    Array.prototype.forEach.call(more, function (li) { li.hidden = !open; });
    b.setAttribute('data-open', open ? '1' : '0');
    b.textContent = open ? 'Свернуть ↑' : 'Показать все ' + b.getAttribute('data-all') + ' →';
  });

  function empty() {
    headBox.innerHTML = '<h2>Результат подбора</h2><p>Заполните условия и нажмите «Подобрать материалы»</p>';
    out.className = 'res3';
    out.innerHTML = ['ok', 'warn', 'no'].map(function (k) {
      return '<article class="res-empty res-empty--' + k + '"><span class="rescard__ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg></span><h3>' + META[k][0] + '</h3><p>Здесь появятся материалы</p></article>';
    }).join('');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var e = {}, c = { env: F.env.value, load: F.load.value, conc: null, ph: null, flow: null, o2: F.o2.value || null };
    if (!c.env) e.env = 'Выберите среду';
    if (!F.conc.disabled) {
      c.conc = num(F.conc); var mx = (R.conc[c.env] || {}).max || 100;
      if (!(c.conc > 0 && c.conc <= mx)) e.conc = 'Введите от 0,1 до ' + mx + ' %';
    }
    c.temp = num(F.temp); if (isNaN(c.temp) || c.temp < -50 || c.temp > 300) e.temp = 'Введите от −50 до 300 °C';
    if (!c.load) e.load = 'Выберите тип нагрузки';
    if (F.ph.value.trim()) { c.ph = num(F.ph); if (!(c.ph >= 0 && c.ph <= 14)) e.ph = 'pH от 0 до 14'; }
    if (F.flow.value.trim()) { c.flow = num(F.flow); if (!(c.flow >= 0 && c.flow <= 20)) e.flow = 'От 0 до 20 м/с'; }
    if (F.press.value.trim() && !(num(F.press) >= 0)) e.press = 'Введите число не меньше нуля';
    var first = null;
    Object.keys(F).forEach(function (k) { setErr(k, e[k] || ''); if (e[k] && !first) first = F[k]; });
    if (first) {
      if (/^s-(ph|flow|press|o2)$/.test(first.id)) { var cb = $('extra-cb'); if (!cb.checked) { cb.checked = true; cb.dispatchEvent(new Event('change')); } }
      first.focus(); return;
    }
    show(c, evaluate(c));
    if (!MK.reduce) headBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  form.addEventListener('input', function (ev) { var k = ev.target.id.replace('s-', ''); if (F[k]) setErr(k, ''); });
  form.addEventListener('change', function (ev) { var k = ev.target.id.replace('s-', ''); if (F[k]) setErr(k, ''); });
  form.addEventListener('reset', function () {
    Object.keys(F).forEach(function (k) { setErr(k, ''); });
    setTimeout(function () { var cb = $('extra-cb'); cb.dispatchEvent(new Event('change')); F.conc.dataset.auto = '1'; syncConc(); empty(); }, 0);
  });

  /* значения из адреса (например, со страницы калькулятора) */
  var q = new URLSearchParams(location.search);
  if (q.get('env') && R.env[q.get('env')]) F.env.value = q.get('env');
  if (q.get('temp')) F.temp.value = q.get('temp');
  F.conc.dataset.auto = '1';
  syncConc();
  if (q.get('conc') && !F.conc.disabled) { F.conc.value = q.get('conc'); F.conc.dataset.auto = '0'; }
  empty();
})();
