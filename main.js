// Wspólny skrypt: menu, wyszukiwarka, widżet VAT na stronie głównej, animacje, baner cookies.
(function () {
  var burger = document.querySelector('.burger');
  if (burger) burger.onclick = function () { document.querySelector('nav ul').classList.toggle('open'); };

  // ---- Wyszukiwarka (ignoruje polskie znaki) ----
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); };
  var input = document.getElementById('q'), box = document.getElementById('results');
  if (input && box && window.CALCS) {
    input.addEventListener('input', function () {
      var v = norm(input.value.trim());
      if (!v) { box.style.display = 'none'; return; }
      var hits = window.CALCS.filter(function (c) { return norm(c[0] + ' ' + c[3]).indexOf(v) >= 0; }).slice(0, 6);
      box.innerHTML = hits.length
        ? hits.map(function (c) { return '<a href="' + c[2] + '"><span>' + c[0] + '</span><small>' + window.LABEL[c[1]] + '</small></a>'; }).join('')
        : '<a href="#kategorie"><span>Brak wyników – zobacz wszystkie kategorie</span></a>';
      box.style.display = 'block';
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) box.style.display = 'none'; });
  }

  // ---- Szybki kalkulator VAT (strona główna) ----
  var amt = document.getElementById('amt');
  if (amt) {
    var mode = 'net', RATE = 0.23;
    var fmt = function (n) { return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n); };
    var calc = function () {
      var a = parseFloat(String(amt.value).replace(/\s/g, '').replace(',', '.')) || 0;
      var net = mode === 'net' ? a : a / (1 + RATE), gross = mode === 'net' ? a * (1 + RATE) : a;
      document.getElementById('o-net').textContent = fmt(net);
      document.getElementById('o-vat').textContent = fmt(gross - net);
      document.getElementById('o-gross').textContent = fmt(gross);
    };
    document.querySelectorAll('.seg button').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.seg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); mode = b.dataset.m; calc();
      };
    });
    amt.addEventListener('input', calc); calc();
  }

  // ---- Animacje przy przewijaniu ----
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12 });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  } else { document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); }); }

  // ---- Baner cookies (TYMCZASOWY) ----
  // WAŻNE: przed włączeniem reklam w UE zamień go na CMP certyfikowany przez Google
  // (np. Google Funding Choices lub Cookiebot). Ten baner tylko zapisuje wybór.
  var KEY = 'cookie_consent', banner = document.getElementById('cookie');
  if (banner) {
    var set = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} banner.style.display = 'none'; document.dispatchEvent(new CustomEvent('consent', { detail: v })); };
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (!saved) setTimeout(function () { banner.style.display = 'block'; }, 900);
    document.getElementById('c-ok').onclick = function () { set('accept'); };
    document.getElementById('c-no').onclick = function () { set('reject'); };
    document.getElementById('c-set').onclick = function () { location.href = '/polityka-cookies'; };
  }
})();
