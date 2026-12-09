// ---- Beregnerliste (bruges til søgning). Tilføj nye beregnere her. ----
const CALCS = [
  ["Boliglån beregner","finans","/finans/boliglaan-beregner"],
  ["Lån beregner","finans","/finans/laan-beregner"],
  ["Løn efter skat","finans","/finans/loen-efter-skat"],
  ["Skat beregner","finans","/finans/skat-beregner"],
  ["Rentes rente beregner","finans","/finans/rentes-rente-beregner"],
  ["Pension beregner","finans","/finans/pension-beregner"],
  ["Inflation beregner","finans","/finans/inflation-beregner"],
  ["Valuta omregner","finans","/finans/valuta-omregner"],
  ["Aktieafkast beregner","finans","/finans/aktieafkast-beregner"],
  ["Udbytte beregner","finans","/finans/udbytte-beregner"],
  ["Moms beregner","matematik","/matematik/moms-beregner"],
  ["Procent beregner","matematik","/matematik/procent-beregner"],
  ["Rabat beregner","matematik","/matematik/rabat-beregner"],
  ["Drikkepenge beregner","matematik","/matematik/drikkepenge-beregner"],
  ["Enhedsomregner","matematik","/matematik/enhedsomregner"],
  ["BMI beregner","sundhed","/sundhed/bmi-beregner"],
  ["Kalorie beregner","sundhed","/sundhed/kalorie-beregner"],
  ["Makro beregner","sundhed","/sundhed/makro-beregner"],
  ["Termin beregner","sundhed","/sundhed/termin-beregner"],
  ["Søvn beregner","sundhed","/sundhed/soevn-beregner"],
  ["Vandbehov beregner","sundhed","/sundhed/vandbehov-beregner"],
  ["Alder beregner","dato-og-tid","/dato-og-tid/alder-beregner"],
  ["Dage mellem to datoer","dato-og-tid","/dato-og-tid/dage-mellem-datoer"],
  ["Hundealder beregner","kaeledyr","/kaeledyr/hundealder-beregner"],
  ["Kæledyr foder beregner","kaeledyr","/kaeledyr/foder-beregner"]
];
const LABEL = {finans:"Finans",sundhed:"Sundhed",matematik:"Matematik","dato-og-tid":"Dato & tid",kaeledyr:"Kæledyr"};

// ---- Header ----
document.querySelector('.burger').onclick = () => document.querySelector('nav ul').classList.toggle('open');

// ---- Søgning ----
const input = document.getElementById('q'), box = document.getElementById('results');
const norm = s => s.toLowerCase().replace(/å/g,'aa').replace(/æ/g,'ae').replace(/ø/g,'oe');
input.addEventListener('input', () => {
  const v = norm(input.value.trim());
  if (!v) { box.style.display = 'none'; return; }
  const hits = CALCS.filter(c => norm(c[0]).includes(v)).slice(0, 6);
  box.innerHTML = hits.length
    ? hits.map(c => `<a href="${c[2]}"><span>${c[0]}</span><small>${LABEL[c[1]]}</small></a>`).join('')
    : '<a href="#kategorier"><span>Ingen resultater – se alle kategorier</span></a>';
  box.style.display = 'block';
});
document.addEventListener('click', e => { if (!e.target.closest('.search')) box.style.display = 'none'; });

// ---- Live moms-widget (25 % dansk moms) ----
let mode = 'ex';
const amt = document.getElementById('amt');
const fmt = n => new Intl.NumberFormat('da-DK', {style:'currency', currency:'DKK'}).format(n);
function calcMoms() {
  const a = parseFloat(String(amt.value).replace(',', '.')) || 0;
  const ex = mode === 'ex' ? a : a / 1.25;
  const inc = mode === 'ex' ? a * 1.25 : a;
  document.getElementById('o-ex').textContent = fmt(ex);
  document.getElementById('o-vat').textContent = fmt(inc - ex);
  document.getElementById('o-inc').textContent = fmt(inc);
}
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.seg button').forEach(x => x.classList.remove('on'));
  b.classList.add('on'); mode = b.dataset.m; calcMoms();
});
amt.addEventListener('input', calcMoms); calcMoms();

// ---- Glød der følger musen på kategorikort ----
document.querySelectorAll('.cat').forEach(c => c.addEventListener('mousemove', e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--x', (e.clientX - r.left) + 'px');
  c.style.setProperty('--y', (e.clientY - r.top) + 'px');
}));

// ---- Scroll-animation ----
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.12});
document.querySelectorAll('.rv').forEach(el => io.observe(el));

// ---- Cookie-banner (PLACEHOLDER) ----
// VIGTIGT: Før annoncer går live i EU, skal dette erstattes af en Google-certificeret CMP
// (fx Google Funding Choices eller Cookiebot). Denne banner viser kun designet og gemmer valget.
const KEY = 'cookie_consent', banner = document.getElementById('cookie');
function setConsent(v) {
  try { localStorage.setItem(KEY, v); } catch (e) {}
  banner.style.display = 'none';
  document.dispatchEvent(new CustomEvent('consent', {detail: v})); // ads/analytics må kun starte ved 'accept'
}
let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
if (!saved) setTimeout(() => banner.style.display = 'block', 900);
document.getElementById('c-ok').onclick = () => setConsent('accept');
document.getElementById('c-no').onclick = () => setConsent('reject');
document.getElementById('c-set').onclick = () => { location.href = '/cookiepolitik'; };
