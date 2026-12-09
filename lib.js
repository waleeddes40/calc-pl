/* Wspólne funkcje (działają w przeglądarce i w Node – używane też w testach).
   Stawki na rok 2026 – zmieniaj tylko w obiekcie CFG poniżej. */
(function (g) {
  const CFG = {
    year: 2026,
    zusEmerytalnaPracownik: 0.0976,
    zusRentowaPracownik: 0.015,
    zusChorobowa: 0.0245,
    zdrowotna: 0.09,
    zusEmerytalnaPracodawca: 0.0976,
    zusRentowaPracodawca: 0.065,
    zusWypadkowa: 0.0167,
    zusFP: 0.0245,
    zusFGSP: 0.001,
    ppkPracownik: 0.02,
    ppkPracodawca: 0.015,
    limitPodstawyEmRent: 282600,   // 30 x prognozowane przeciętne wynagrodzenie 9 420 zł
    pit1: 0.12,
    pit2: 0.32,
    pitProg: 120000,
    kwotaZmniejszajaca: 3600,
    kupMiesiecznie: 250,
    kupPodwyzszone: 300,
    belka: 0.19,
    vat: 0.23
  };
  g.CFG = CFG;

  const nf = (d) => new Intl.NumberFormat('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });
  g.pln = (n) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n);
  g.num = (n, d = 2) => nf(d).format(n);
  g.pct = (n, d = 2) => nf(d).format(n) + ' %';
  g.round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  g.dateStr = (d) => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
  g.dateShort = (d) => d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  g.parseDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  g.addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  g.daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  g.isoToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- Wynagrodzenie (umowa o pracę) ---------- */
  // opts: {kup: 250|300, pit2: true|false, ppk: true|false}
  g.payroll = function (gross, opts) {
    opts = opts || {};
    const kup = opts.kup || CFG.kupMiesiecznie;
    const months = [];
    let cumGross = 0, cumBase = 0, cumTaxPaid = 0;
    for (let m = 1; m <= 12; m++) {
      const prevCum = cumGross;
      cumGross += gross;
      // składki emerytalna + rentowa tylko do limitu rocznego
      const capLeft = Math.max(0, CFG.limitPodstawyEmRent - prevCum);
      const emRentBase = Math.min(gross, capLeft);
      const emerytalna = round2(emRentBase * CFG.zusEmerytalnaPracownik);
      const rentowa = round2(emRentBase * CFG.zusRentowaPracownik);
      const chorobowa = round2(gross * CFG.zusChorobowa);
      const spolecz = round2(emerytalna + rentowa + chorobowa);
      const zdrowotna = round2((gross - spolecz) * CFG.zdrowotna);
      const ppkEmp = opts.ppk ? round2(gross * CFG.ppkPracownik) : 0;
      const ppkEmpr = opts.ppk ? round2(gross * CFG.ppkPracodawca) : 0;
      // podstawa opodatkowania (zaokrąglona do pełnych zł), PPK pracodawcy zwiększa przychód
      const base = Math.max(0, Math.round(gross + ppkEmpr - spolecz - kup));
      cumBase += base;
      let taxCum = CFG.pit1 * Math.min(cumBase, CFG.pitProg) + CFG.pit2 * Math.max(0, cumBase - CFG.pitProg);
      if (opts.pit2 !== false) taxCum -= Math.min(CFG.kwotaZmniejszajaca, (CFG.kwotaZmniejszajaca / 12) * m);
      taxCum = Math.max(0, Math.round(taxCum));
      const pit = Math.max(0, taxCum - cumTaxPaid);
      cumTaxPaid += pit;
      const net = round2(gross - spolecz - zdrowotna - pit - ppkEmp);
      months.push({ m, gross, spolecz, zdrowotna, pit, ppkEmp, ppkEmpr, net });
    }
    return months;
  };
  g.employerCost = (gross, opts) => {
    const r = CFG.zusEmerytalnaPracodawca + CFG.zusRentowaPracodawca + CFG.zusWypadkowa + CFG.zusFP + CFG.zusFGSP + ((opts && opts.ppk) ? CFG.ppkPracodawca : 0);
    return round2(gross * (1 + r));
  };
  // brutto z oczekiwanego netto w pierwszym miesiącu (metoda bisekcji)
  g.grossFromNet = function (net, opts) {
    let lo = net, hi = net * 3 + 1000;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (payroll(mid, opts)[0].net < net) lo = mid; else hi = mid;
    }
    return round2((lo + hi) / 2);
  };
  // podatek roczny wg skali (po odliczeniu kwoty zmniejszającej)
  g.pitScale = function (base) {
    base = Math.max(0, base);
    let t = CFG.pit1 * Math.min(base, CFG.pitProg) + CFG.pit2 * Math.max(0, base - CFG.pitProg) - CFG.kwotaZmniejszajaca;
    return Math.max(0, t);
  };

  /* ---------- Kredyty ---------- */
  g.annuity = (P, annualPct, n) => {
    const r = annualPct / 100 / 12;
    return r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n));
  };
  // RRSO: szukamy miesięcznego i, dla którego suma zdyskontowanych rat = kwota otrzymana
  g.irrMonthly = (received, payment, n) => {
    let lo = 0, hi = 1;
    for (let k = 0; k < 80; k++) {
      const mid = (lo + hi) / 2;
      const pv = mid === 0 ? payment * n : payment * (1 - Math.pow(1 + mid, -n)) / mid;
      if (pv > received) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };

  /* ---------- Daty i święta w Polsce ---------- */
  g.easter = (y) => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), gg = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - gg + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  };
  g.plHolidays = (y) => {
    const E = easter(y);
    const list = [
      [new Date(y, 0, 1), 'Nowy Rok'],
      [new Date(y, 0, 6), 'Trzech Króli'],
      [E, 'Wielkanoc'],
      [addDays(E, 1), 'Poniedziałek Wielkanocny'],
      [new Date(y, 4, 1), 'Święto Pracy'],
      [new Date(y, 4, 3), 'Święto Konstytucji 3 Maja'],
      [addDays(E, 49), 'Zielone Świątki (Zesłanie Ducha Świętego)'],
      [addDays(E, 60), 'Boże Ciało'],
      [new Date(y, 7, 15), 'Wniebowzięcie NMP'],
      [new Date(y, 10, 1), 'Wszystkich Świętych'],
      [new Date(y, 10, 11), 'Święto Niepodległości'],
      [new Date(y, 11, 24), 'Wigilia Bożego Narodzenia (od 2025 r.)'],
      [new Date(y, 11, 25), 'Boże Narodzenie (pierwszy dzień)'],
      [new Date(y, 11, 26), 'Boże Narodzenie (drugi dzień)']
    ];
    if (y < 2025) list.splice(list.findIndex(x => x[1].indexOf('Wigilia') === 0), 1);
    return list;
  };
  g.dateKey = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

  /* ---------- Waluty (NBP, tabela A) ---------- */
  g.RATES = { PLN: 1 };
  g.RATES_INFO = '';
  g.loadRates = function () {
    return fetch('https://api.nbp.pl/api/exchangerates/tables/A/?format=json')
      .then(r => r.json())
      .then(j => {
        const t = j[0];
        t.rates.forEach(x => { g.RATES[x.code] = x.mid; });
        g.RATES_INFO = 'Kursy średnie NBP z dnia ' + t.effectiveDate + '.';
      });
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
