// ---- Lista kalkulatorów (do wyszukiwarki). Nowy kalkulator = nowa linia. ----
const CALCS = [
  ["Pensja brutto netto","finanse","/finanse/pensja-brutto-netto"],
  ["Kalkulator kredytu hipotecznego","finanse","/finanse/kalkulator-kredytu-hipotecznego"],
  ["Kalkulator kredytu gotówkowego","finanse","/finanse/kalkulator-kredytu-gotowkowego"],
  ["Kalkulator podatku dochodowego","finanse","/finanse/kalkulator-podatku-dochodowego"],
  ["Kalkulator odsetek składanych","finanse","/finanse/kalkulator-odsetek-skladanych"],
  ["Kalkulator emerytury","finanse","/finanse/kalkulator-emerytury"],
  ["Kalkulator inflacji","finanse","/finanse/kalkulator-inflacji"],
  ["Przelicznik walut","finanse","/finanse/przelicznik-walut"],
  ["Kalkulator zysku z akcji","finanse","/finanse/kalkulator-zysku-z-akcji"],
  ["Kalkulator dywidendy","finanse","/finanse/kalkulator-dywidendy"],
  ["Kalkulator VAT","matematyka","/matematyka/kalkulator-vat"],
  ["Kalkulator procentowy","matematyka","/matematyka/kalkulator-procentowy"],
  ["Kalkulator rabatu","matematyka","/matematyka/kalkulator-rabatu"],
  ["Kalkulator napiwku","matematyka","/matematyka/kalkulator-napiwku"],
  ["Przelicznik jednostek","matematyka","/matematyka/przelicznik-jednostek"],
  ["Kalkulator BMI","zdrowie","/zdrowie/kalkulator-bmi"],
  ["Kalkulator kalorii","zdrowie","/zdrowie/kalkulator-kalorii"],
  ["Kalkulator makroskładników","zdrowie","/zdrowie/kalkulator-makroskladnikow"],
  ["Kalkulator terminu porodu","zdrowie","/zdrowie/kalkulator-terminu-porodu"],
  ["Kalkulator snu","zdrowie","/zdrowie/kalkulator-snu"],
  ["Zapotrzebowanie na wodę","zdrowie","/zdrowie/zapotrzebowanie-na-wode"],
  ["Kalkulator wieku","data-i-czas","/data-i-czas/kalkulator-wieku"],
  ["Ile dni między datami","data-i-czas","/data-i-czas/dni-miedzy-datami"],
  ["Wiek psa w ludzkich latach","zwierzeta","/zwierzeta/wiek-psa"],
  ["Kalkulator karmy dla zwierząt","zwierzeta","/zwierzeta/kalkulator-karmy"]
];
const LABEL = {finanse:"Finanse",zdrowie:"Zdrowie",matematyka:"Matematyka","data-i-czas":"Data i czas",zwierzeta:"Zwierzęta"};

// ---- Menu mobilne ----
document.querySelector('.burger').onclick = () => document.querySelector('nav ul').classList.toggle('open');

// ---- Wyszukiwarka (ignoruje polskie znaki) ----
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
const input = document.getElementById('q'), box = document.getElementById('results');
input.addEventListener('input', () => {
  const v = norm(input.value.trim());
  if (!v) { box.style.display = 'none'; return; }
  const hits = CALCS.filter(c => norm(c[0]).includes(v)).slice(0, 6);
  box.innerHTML = hits.length
    ? hits.map(c => `<a href="${c[2]}"><span>${c[0]}</span><small>${LABEL[c[1]]}</small></a>`).join('')
    : '<a href="#kategorie"><span>Brak wyników – zobacz wszystkie kategorie</span></a>';
  box.style.display = 'block';
});
document.addEventListener('click', e => { if (!e.target.closest('.search')) box.style.display = 'none'; });

// ---- Szybki kalkulator VAT (stawka podstawowa 23%) ----
const RATE = 0.23;
let mode = 'net';
const amt = document.getElementById('amt');
const fmt = n => new Intl.NumberFormat('pl-PL', {style:'currency', currency:'PLN'}).format(n);
function calcVat() {
  const a = parseFloat(String(amt.value).replace(/\s/g,'').replace(',', '.')) || 0;
  const net = mode === 'net' ? a : a / (1 + RATE);
  const gross = mode === 'net' ? a * (1 + RATE) : a;
  document.getElementById('o-net').textContent = fmt(net);
  document.getElementById('o-vat').textContent = fmt(gross - net);
  document.getElementById('o-gross').textContent = fmt(gross);
}
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.seg button').forEach(x => x.classList.remove('on'));
  b.classList.add('on'); mode = b.dataset.m; calcVat();
});
amt.addEventListener('input', calcVat); calcVat();

// ---- Animacje przy przewijaniu ----
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.12});
document.querySelectorAll('.rv').forEach(el => io.observe(el));

// ---- Baner cookies (TYMCZASOWY) ----
// WAŻNE: przed włączeniem reklam w UE zamień go na CMP certyfikowany przez Google
// (np. Google Funding Choices lub Cookiebot). Ten baner tylko pokazuje wygląd i zapisuje wybór.
const KEY = 'cookie_consent', banner = document.getElementById('cookie');
function setConsent(v) {
  try { localStorage.setItem(KEY, v); } catch (e) {}
  banner.style.display = 'none';
  document.dispatchEvent(new CustomEvent('consent', {detail: v}));
}
let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
if (!saved) setTimeout(() => banner.style.display = 'block', 900);
document.getElementById('c-ok').onclick = () => setConsent('accept');
document.getElementById('c-no').onclick = () => setConsent('reject');
document.getElementById('c-set').onclick = () => { location.href = '/polityka-cookies'; };
