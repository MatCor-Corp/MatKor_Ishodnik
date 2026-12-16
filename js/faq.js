/* FAQ: фильтр вопросов по теме и по тексту */
(function () {
  'use strict';
  var MK = window.MK, list = document.getElementById('faqlist');
  if (!list) return;
  var items = Array.prototype.slice.call(list.querySelectorAll('.faq-item'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('#faqchips .chip'));
  var input = document.getElementById('faqsearch'), empty = document.getElementById('faqempty');
  var cat = 'all';
  function apply() {
    var q = MK.norm(input.value.trim()), n = 0;
    items.forEach(function (it) {
      var ok = (cat === 'all' || it.getAttribute('data-cat') === cat) && (!q || MK.norm(it.textContent).indexOf(q) !== -1);
      it.hidden = !ok;
      if (ok) n++;
    });
    empty.hidden = n > 0;
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('is-active'); });
      c.classList.add('is-active');
      cat = c.getAttribute('data-cat');
      apply();
    });
  });
  input.addEventListener('input', apply);
})();
