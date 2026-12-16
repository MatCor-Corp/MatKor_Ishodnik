/* Калькулятор коррозии: расчёт по потере массы + анимация испытания */
(function () {
  'use strict';
  var root = document.getElementById('anim');
  var MK = window.MK || {};
  var form = document.getElementById('calc-form');
  if (!root || !form) return;

  /* ===================== АНИМАЦИЯ ===================== */
  var pills = Array.prototype.slice.call(document.querySelectorAll('.steps span'));
  var disp = root.querySelector('.a-disp'), tm = root.querySelector('.a-tm'), cap = root.querySelector('.a-cap'),
      delta = root.querySelector('.a-delta'), dtext = root.querySelector('.a-dtext'), envLbl = root.querySelector('.a-env');
  var CAPS = ['Шаг 1 · Взвешиваем образец', 'Шаг 2 · Выдерживаем в среде', 'Шаг 3 · Взвешиваем снова'];
  var DEF = { m0: '24,8500 г', m1: '24,8410 г', delta: 'Δm = 9,0 мг', t: 720, rust: 0.9, env: '3 % NaCl, 20 °C' };
  var V = {}; Object.keys(DEF).forEach(function (k) { V[k] = DEF[k]; });
  var timers = [], raf = null, running = false;

  function applyV() { dtext.textContent = V.delta; envLbl.textContent = V.env; }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function step(n) {
    root.setAttribute('data-step', n);
    cap.textContent = CAPS[n - 1];
    pills.forEach(function (p, i) { p.classList.toggle('is-on', i === n - 1); });
  }
  function pos(p) { root.setAttribute('data-pos', p); }
  function mass(txt) {
    disp.textContent = txt;
    disp.classList.remove('tick'); void disp.getBoundingClientRect(); disp.classList.add('tick');
  }
  function count(ms) {
    var t0 = null;
    function f(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / ms, 1);
      tm.textContent = 't = ' + Math.round(V.t * p) + ' ч';
      if (p < 1 && running) raf = requestAnimationFrame(f);
    }
    raf = requestAnimationFrame(f);
  }
  function clear() { timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = null; }
  function showEnd() {
    root.style.setProperty('--rust-t', '0s'); root.style.setProperty('--rust', V.rust);
    pos('scale'); step(3); mass(V.m1); tm.textContent = 't = ' + V.t + ' ч'; delta.classList.add('show'); applyV();
  }
  function cycle() {
    if (!running) return;
    applyV();
    root.style.setProperty('--rust-t', '0.6s'); root.style.setProperty('--rust', '0');
    delta.classList.remove('show'); pos('scale'); step(1); mass(V.m0); tm.textContent = 't = 0 ч';
    at(2600, function () { step(2); pos('above'); mass('0,0000 г'); });
    at(3500, function () { root.style.setProperty('--rust-t', '4.2s'); root.style.setProperty('--rust', V.rust); pos('in'); count(4200); });
    at(8000, function () { pos('above'); });
    at(8900, function () { step(3); pos('scale'); });
    at(10100, function () { mass(V.m1); });
    at(10900, function () { delta.classList.add('show'); });
    at(14600, cycle);
  }
  function start() { if (running) return; running = true; cycle(); }
  function stop() { running = false; clear(); }
  function restart() { if (MK.reduce) { showEnd(); return; } if (running) { clear(); cycle(); } }

  if (MK.reduce) showEnd();
  else if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { threshold: 0.25 }).observe(root);
  else start();

  /* ===================== РАСЧЁТ ===================== */
  var $ = function (id) { return document.getElementById(id); };
  var SCALE = [[0.001, 1, 'Совершенно стойкий'], [0.005, 2, 'Весьма стойкий'], [0.01, 3, 'Весьма стойкий'], [0.05, 4, 'Стойкий'], [0.1, 5, 'Стойкий'],
    [0.5, 6, 'Пониженно стойкий'], [1, 7, 'Пониженно стойкий'], [5, 8, 'Малостойкий'], [10, 9, 'Малостойкий'], [Infinity, 10, 'Нестойкий']];
  var ENV_SHORT = { sea: 'Морская вода', fresh: 'Пресная вода', air: 'Влажная среда', acid: 'Серная кислота', alkali: 'Раствор NaOH' };
  var F = { material: $('material'), env: $('env'), time: $('time'), m0: $('m0'), m1: $('m1'), area: $('area') };
  var resultEl = $('result'), emptyEl = resultEl.querySelector('.result__empty'), bodyEl = resultEl.querySelector('.result__body');
  var unitBtns = Array.prototype.slice.call(resultEl.querySelectorAll('[data-unit]'));
  var densHint = $('dens'), unit = 'mm', last = null, countRaf = null;

  function num(el) { return parseFloat(String(el.value).replace(/\s/g, '').replace(',', '.')); }
  function fmt(n, sig) { return n.toLocaleString('ru-RU', { maximumSignificantDigits: sig }); }
  function fixed(n, d) { return n.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function density() {
    var o = F.material.options[F.material.selectedIndex];
    return o && o.getAttribute('data-d') ? parseFloat(o.getAttribute('data-d')) : NaN;
  }
  function setErr(key, msg) {
    var el = F[key], box = el.closest('.field'), p = $('err-' + key);
    box.classList.toggle('has-error', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (p) p.textContent = msg || '';
  }
  function clearErrors() { Object.keys(F).forEach(function (k) { setErr(k, ''); }); }
  function validate() {
    var e = {}, v = {};
    if (!F.material.value) e.material = 'Выберите материал';
    if (!F.env.value) e.env = 'Выберите среду';
    v.time = num(F.time); if (!(v.time > 0)) e.time = 'Введите время больше нуля';
    v.m0 = num(F.m0); if (!(v.m0 > 0)) e.m0 = 'Введите массу до испытания';
    v.m1 = num(F.m1); if (!(v.m1 > 0)) e.m1 = 'Введите массу после испытания';
    else if (v.m0 > 0 && v.m1 > v.m0) e.m1 = 'Больше массы до: проверьте очистку образца';
    v.area = num(F.area); if (!(v.area > 0)) e.area = 'Введите площадь больше нуля';
    v.rho = density();
    return { e: e, v: v };
  }
  function grade(p) { for (var i = 0; i < SCALE.length; i++) if (p < SCALE[i][0]) return { n: SCALE[i][1], t: SCALE[i][2] }; }

  function showValue(animate) {
    var rv = $('rval'), ru = $('runit');
    var target = unit === 'mm' ? last.P : last.K, sig = unit === 'mm' ? 2 : 3;
    ru.textContent = unit === 'mm' ? 'мм/год' : 'г/(м²·ч)';
    if (countRaf) cancelAnimationFrame(countRaf);
    if (!animate || MK.reduce) { rv.textContent = fmt(target, sig); return; }
    var t0 = null;
    (function f(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / 700, 1), e = 1 - Math.pow(1 - p, 3);
      rv.textContent = fmt(target * e, sig);
      if (p < 1) countRaf = requestAnimationFrame(f); else rv.textContent = fmt(target, sig);
    })(performance.now());
  }
  function render(r) {
    last = r;
    var g = grade(r.P), cls = g.n <= 5 ? 'ok' : g.n <= 7 ? 'warn' : 'bad';
    emptyEl.hidden = true; bodyEl.hidden = false; resultEl.setAttribute('data-state', 'done');
    showValue(true);
    var b = $('rbadge'); b.textContent = g.t + ' · балл ' + g.n + ' из 10'; b.className = 'result__badge result__badge--' + cls;
    $('rscale').style.setProperty('--n', g.n);
    $('rm').textContent = fixed(r.dm * 1000, 1) + ' мг';
    $('rk').textContent = fmt(r.K, 3) + ' г/(м²·ч)';
    $('r10').textContent = fmt(r.P * 10, 2) + ' мм';
    $('rlink').setAttribute('href', 'selection.html?env=' + encodeURIComponent(F.env.value));
    $('rnote').textContent = r.dm === 0 ? 'Потери массы не обнаружено: образец не изменился.' : '';
    // анимация испытания показывает ваши значения
    V.m0 = fixed(r.m0, 4) + ' г'; V.m1 = fixed(r.m1, 4) + ' г'; V.delta = 'Δm = ' + fixed(r.dm * 1000, 1) + ' мг';
    V.t = Math.round(r.t); V.rust = Math.min(0.95, 0.25 + 0.07 * g.n); V.env = ENV_SHORT[F.env.value] || '';
    restart();
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var res = validate(), keys = Object.keys(F), first = null;
    keys.forEach(function (k) { setErr(k, res.e[k] || ''); if (res.e[k] && !first) first = F[k]; });
    if (first) { first.focus(); return; }
    var v = res.v, dm = v.m0 - v.m1, S = v.area * 1e-4, K = dm / (S * v.time), P = 8.76 * K / v.rho;
    render({ m0: v.m0, m1: v.m1, dm: dm, K: K, P: P, t: v.time });
    if (window.innerWidth < 1100 && !MK.reduce) resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  form.addEventListener('input', function (ev) { var k = ev.target.id; if (F[k]) setErr(k, ''); });
  form.addEventListener('change', function (ev) { var k = ev.target.id; if (F[k]) setErr(k, ''); });
  F.material.addEventListener('change', function () {
    var o = F.material.options[F.material.selectedIndex];
    densHint.textContent = 'Плотность ' + String(o.getAttribute('data-d')).replace('.', ',') + ' г/см³ подставлена автоматически по выбранному материалу';
  });
  form.addEventListener('reset', function () {
    clearErrors(); last = null;
    emptyEl.hidden = false; bodyEl.hidden = true; resultEl.setAttribute('data-state', 'empty');
    densHint.textContent = 'Плотность материала подставится автоматически после выбора';
    Object.keys(DEF).forEach(function (k) { V[k] = DEF[k]; }); restart();
  });
  unitBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      unit = b.getAttribute('data-unit');
      unitBtns.forEach(function (x) { x.classList.toggle('is-active', x === b); });
      if (last) showValue(false);
    });
  });
})();
