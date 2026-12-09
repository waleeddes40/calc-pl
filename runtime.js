/* Silnik kalkulatora: buduje formularz z konfiguracji i liczy wynik na żywo. */
(function () {
  const C = window.__CALC;
  if (!C) return;
  const form = document.getElementById('calc-form');
  const out = document.getElementById('calc-out');
  const compute = new Function('return ' + C.compute)();
  const vals = {};

  function parseNum(s) {
    const n = parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }
  function el(tag, attrs, html) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k]));
    if (html != null) e.innerHTML = html;
    return e;
  }

  C.inputs.forEach(f => {
    const row = el('div', { class: 'fld', 'data-id': f.id });
    row.appendChild(el('label', { for: 'f-' + f.id }, f.label));
    let inp;
    if (f.type === 'select') {
      inp = el('select', { id: 'f-' + f.id });
      (f.options || []).forEach(o => inp.appendChild(el('option', { value: o[0] }, o[1])));
      if (f.options) inp.value = String(f.def);
      row.appendChild(inp);
    } else {
      const wrap = el('div', { class: 'fld-in' });
      let def = f.def;
      if (f.type === 'date' && def === 'today') def = isoToday();
      if (f.type === 'number') {
        inp = el('input', { id: 'f-' + f.id, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: String(def).replace('.', ',') });
      } else {
        inp = el('input', { id: 'f-' + f.id, type: f.type, value: def });
      }
      wrap.appendChild(inp);
      if (f.unit) wrap.appendChild(el('span', {}, f.unit));
      row.appendChild(wrap);
    }
    if (f.hint) row.appendChild(el('small', {}, f.hint));
    form.appendChild(row);
    inp.addEventListener('input', run);
    inp.addEventListener('change', run);
  });

  function collect() {
    C.inputs.forEach(f => {
      const v = document.getElementById('f-' + f.id).value;
      if (f.type === 'number') vals[f.id] = parseNum(v);
      else if (f.type === 'select' && f.num) vals[f.id] = parseFloat(v);
      else vals[f.id] = v;
    });
  }
  function applyShow() {
    C.inputs.forEach(f => {
      if (!f.show) return;
      const cur = vals[f.show.id];
      const vis = f.show.in.map(String).indexOf(String(cur)) >= 0;
      form.querySelector('[data-id="' + f.id + '"]').style.display = vis ? '' : 'none';
    });
  }
  function dynamicOptions() {
    // pola select zależne od innego pola (np. jednostki zależne od kategorii)
    C.inputs.forEach(f => {
      if (!f.optionsBy) return;
      const sel = document.getElementById('f-' + f.id);
      const key = vals[f.optionsBy.id];
      if (sel.dataset.key === String(key)) return;
      const opts = f.optionsBy.map[key] || [];
      const prev = sel.value;
      sel.innerHTML = '';
      opts.forEach(o => sel.appendChild(el('option', { value: o[0] }, o[1])));
      const pk = f.optionsBy.pick;
      const idx = (pk && typeof pk === 'object') ? (pk[key] || 0) : (pk || 0);
      sel.value = opts.some(o => o[0] === prev) ? prev : (opts[idx] ? opts[idx][0] : '');
      sel.dataset.key = String(key);
      vals[f.id] = sel.value;
    });
  }

  function render(res) {
    out.innerHTML = '';
    if (!res) return;
    if (res.error) { out.appendChild(el('p', { class: 'calc-err' }, res.error)); return; }
    const box = el('div', { class: 'res' });
    (res.rows || []).forEach(r => {
      box.appendChild(el('div', { class: r.big ? 'big' : '' }, '<small>' + r.l + '</small><b>' + r.v + '</b>'));
    });
    out.appendChild(box);
    if (res.table) {
      const t = res.table;
      let h = '<div class="tbl-wrap"><table><thead><tr>' + t.head.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>';
      t.rows.forEach(r => { h += '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>'; });
      h += '</tbody></table></div>';
      if (t.title) out.appendChild(el('h3', { class: 'tbl-title' }, t.title));
      out.insertAdjacentHTML('beforeend', h);
    }
    if (res.note) out.appendChild(el('p', { class: 'calc-note' }, res.note));
  }

  function run() {
    collect(); dynamicOptions(); collect(); applyShow();
    try { render(compute(Object.assign({}, vals))); }
    catch (e) { out.innerHTML = '<p class="calc-err">Nie udało się obliczyć. Sprawdź wpisane dane.</p>'; console.error(e); }
  }

  if (C.needsRates) {
    out.innerHTML = '<p class="calc-note">Pobieram aktualne kursy NBP…</p>';
    loadRates().then(run).catch(() => { out.innerHTML = '<p class="calc-err">Nie udało się pobrać kursów NBP. Odśwież stronę lub spróbuj później.</p>'; });
  }
  run();
})();
