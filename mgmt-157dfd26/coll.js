// Collections tab (MANAGEMENT only): realised product GP by collection, blended and by channel, running since 1 Apr 2026.
// Data: coll_gp (collection x lot x channel x month), coll_meta (one row per collection and one per launch lot), coll_styles (one row per style).
// A collection with several drops is split into launch lots (lot label like "DYEVERSE 2 (May 26)"); the picker value is a collection or a lot label.
// Realised GP = net sales excl. GST after actual cancellations and returns - product cost of the units kept - marketplace commission (fee_lakh, marketplaces only).
(function () {
  const N2 = (v) => v == null || !isFinite(v) ? '—' : v.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const N0 = (v) => v == null || !isFinite(v) ? '—' : Math.round(v).toLocaleString('en-IN');
  const PC = (v) => v == null || !isFinite(v) ? '—' : (v * 100).toFixed(1) + '%';
  const ok = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const mk = (tag, cl, txt) => { const e = document.createElement(tag); if (cl) e.className = cl; if (txt != null) e.textContent = txt; return e; };
  const gcls = (v) => v == null || !isFinite(v) ? '' : v < 0.4 ? 'bad' : v < 0.5 ? 'warn' : 'ok';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mLab = (m) => MON[+String(m).slice(5, 7) - 1] + ' ' + String(m).slice(2, 4);
  const dLab = (d) => { const x = new Date(String(d).slice(0, 10) + 'T00:00:00'); return isNaN(x) ? '' : x.toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: '2-digit'}); };
  const sum = (rows) => { const o = {units: 0, net: 0, cost: 0, fee: 0, ret: 0, gross: 0, sp: 0, mrp: 0};
    rows.forEach((r) => { o.units += +r.units || 0; o.net += +r.net_lakh || 0; o.cost += +r.cost_lakh || 0; o.fee += +r.fee_lakh || 0; o.ret += +r.ret_units || 0; o.gross += +r.gross_units || 0; o.sp += +r.sp_lakh || 0; o.mrp += +r.mrp_lakh || 0; });
    o.gp = o.net - o.cost - o.fee; o.gpp = o.net ? o.gp / o.net : null; o.retp = o.gross ? o.ret / o.gross : null; o.ofmrp = o.mrp > 0 ? o.sp / o.mrp : null; return o; };
  const sel = () => String((dash.params() || {}).coll || '');
  const isLot = (c) => { const M = ok('coll_meta'); return !!(c && M && M.some((m) => m.lot === c)); };
  const pick = (r, c) => !c || r.collection === c || r.lot === c;
  const rowsOf = () => { const G = ok('coll_gp'); if (!G) return null; const c = sel(); return c ? G.filter((r) => pick(r, c)) : G; };
  const metaOf = (c) => { const M = ok('coll_meta'); return M ? M.find((m) => (m.lot || '') === c) || M.find((m) => !m.lot && m.collection === c) : null; };
  const launchOf = (m) => m.launch ? dLab(m.launch) : (m.pre ? 'Before Apr 26' : !m.lot && (ok('coll_meta') || []).some((x) => x.lot && x.collection === m.collection) ? 'Several lots' : m.first_month && m.first_month > '2026-04' ? mLab(m.first_month) : 'Before Apr 26');
  const asOf = () => { const M = ok('coll_meta'); const s = M && M[0] && M[0].as_of; const d = new Date(s); return !s || isNaN(d) ? '' : d.toLocaleString('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); };
  const GORD = ['Website', 'Marketplaces', 'Stores', 'Exhibition'];

  dash.draw('coll-sel', (s) => {
    const M = ok('coll_meta'); const cur = sel();
    s.replaceChildren(new Option('All collections', ''), ...(M || []).map((m) => m.lot ? new Option('\u00a0\u00a0\u00a0↳ ' + m.lot, m.lot) : new Option(m.collection, m.collection)));
    s.value = cur; s.onchange = () => dash.setParams({coll: s.value || null});
  });
  dash.draw('coll-asof', (el) => { const t = asOf(); el.textContent = t || '—'; });
  dash.draw('coll-name', (el) => { el.textContent = sel() || 'All collections'; });
  dash.draw('coll-launch', (el) => { const M = ok('coll_meta'), c = sel(); const m = M && c ? metaOf(c) : null; const split = m && !m.lot && M.some((x) => x.lot && x.collection === m.collection);
    el.textContent = !M ? '—' : !c ? '1 Apr 2026 (all collections)' : m ? (m.launch ? 'launch on ' + dLab(m.launch) : split ? '1 Apr 2026 (all launch lots together)' : m.pre || !(m.first_month > '2026-04') ? '1 Apr 2026 (launched before this financial year)' : 'first sale in ' + mLab(m.first_month)) : '—'; });

  dash.draw('coll-tiles', (el) => {
    const R = rowsOf(); el.replaceChildren();
    const t = R ? sum(R) : null, on = R ? sum(R.filter((r) => r.group === 'Website' || r.group === 'Marketplaces')) : null;
    [['Net sales (₹ lakh)', t ? N2(t.net) : '—', 'Excl. GST, after cancellations and returns'],
      ['Realised GP (₹ lakh)', t ? N2(t.gp) : '—', 'Net sales − product cost − marketplace commission'],
      ['Realised GP %', t ? PC(t.gpp) : '—', 'Blended, all channels and stores', t ? gcls(t.gpp) : ''],
      ['Sold at % of MRP', t ? PC(t.ofmrp) : '—', 'Selling price incl. GST ÷ MRP; the rest is discount'],
      ['Units kept', t ? N0(t.units) : '—', 'After cancellations and returns'],
      ['Online return rate', on ? PC(on.retp) : '—', 'Returned and RTO units ÷ units shipped or open']].forEach(([k, v, s, c]) => {
      const tile = mk('div', 'lv-tile'); const val = mk('span', 'v' + (c ? ' ' + c : ''), v); tile.append(mk('span', 'k', k), val, mk('span', 's', s)); el.appendChild(tile); });
  });

  dash.draw('coll-all', (tb) => {
    const G = ok('coll_gp'), M = ok('coll_meta'); tb.replaceChildren(); if (!G || !M) return;
    const by = d3.group(G, (r) => r.collection), byLot = d3.group(G.filter((r) => r.lot), (r) => r.lot); const cur = sel();
    const line = (name, launch, styles, rows, cls) => { const t = sum(rows), w = sum(rows.filter((r) => r.group === 'Website')), mp = sum(rows.filter((r) => r.group === 'Marketplaces')), st = sum(rows.filter((r) => r.group === 'Stores' || r.group === 'Exhibition'));
      const tr = tb.insertRow(); if (cls) tr.className = cls;
      [[name, 'l'], [launch, 'l'], [styles == null ? '' : N0(styles)], [N0(t.units)], [N2(t.net)], [N2(t.gp), t.gp < 0 ? 'bad' : ''], [PC(t.ofmrp)], [PC(t.gpp), gcls(t.gpp)], [w.net ? PC(w.gpp) : '—', gcls(w.net ? w.gpp : null)], [mp.net ? PC(mp.gpp) : '—', gcls(mp.net ? mp.gpp : null)], [st.net ? PC(st.gpp) : '—', gcls(st.net ? st.gpp : null)]].forEach(([x, k]) => { const td = tr.insertCell(); td.textContent = x; if (k) k.split(' ').forEach((c) => td.classList.add(c)); });
      return tr; };
    M.forEach((m) => { const key = m.lot || m.collection; const rows = (m.lot ? byLot.get(m.lot) : by.get(m.collection)) || []; if (!rows.length) return;
      const tr = line(m.lot ? '\u00a0\u00a0\u00a0↳ ' + m.lot : m.collection, launchOf(m), m.styles, rows, key === cur ? 'tot' : ''); tr.style.cursor = 'pointer'; tr.title = 'Show ' + key; tr.onclick = () => dash.setParams({coll: key === cur ? null : key}); });
    line('All collections', '', null, G, 'tot');
  });

  dash.draw('coll-ch', (tb) => {
    const R = rowsOf(); tb.replaceChildren(); if (!R) return;
    const all = sum(R);
    const line = (name, t, cls) => { const tr = tb.insertRow(); if (cls) tr.className = cls;
      [[name, 'l'], [N0(t.units)], [N2(t.net)], [N2(t.cost)], [t.fee ? N2(t.fee) : '—'], [N2(t.gp), t.gp < 0 ? 'bad' : ''], [PC(t.gpp), gcls(t.gpp)], [PC(t.ofmrp)], [all.net ? PC(t.net / all.net) : '—'], [t.gross ? PC(t.retp) : '—']].forEach(([x, k]) => { const td = tr.insertCell(); td.textContent = x; if (k) td.classList.add(k); }); };
    GORD.forEach((g) => { const rs = R.filter((r) => r.group === g); if (!rs.length) return;
      const chans = d3.groups(rs, (r) => r.channel).map(([c, v]) => [c, sum(v)]).filter(([, t]) => t.units || Math.abs(t.net) > 0.0005).sort((a, b) => b[1].net - a[1].net);
      if (!chans.length) return;
      if (g === 'Website' || g === 'Exhibition') { chans.forEach(([c, t]) => line(c, t, 'tot')); return; }
      line(g + ' (all)', sum(rs), 'tot'); chans.forEach(([c, t]) => line('   ' + c, t)); });
    line('Blended (all channels)', all, 'tot');
  });

  const months = () => { const R = rowsOf(); if (!R) return null; let rn = 0, rc = 0;
    return d3.groups(R, (r) => r.month).sort((a, b) => d3.ascending(a[0], b[0])).map(([m, v]) => { const t = sum(v); rn += t.net; rc += t.cost + t.fee; return Object.assign({month: m, runNet: rn, runGp: rn - rc, runGpp: rn ? (rn - rc) / rn : null}, t); }); };
  dash.draw('coll-mon', (tb) => {
    const Mo = months(); tb.replaceChildren(); if (!Mo) return; const last = Mo.length ? Mo[Mo.length - 1].month : '';
    Mo.forEach((m) => { const tr = tb.insertRow(); 
      [[mLab(m.month) + (m.month === last ? ' (to date)' : ''), 'l'], [N0(m.units)], [N2(m.net)], [N2(m.gp), m.gp < 0 ? 'bad' : ''], [PC(m.gpp), gcls(m.gpp)], [PC(m.ofmrp)], [N2(m.runNet)], [N2(m.runGp)], [PC(m.runGpp), gcls(m.runGpp)]].forEach(([x, k]) => { const td = tr.insertCell(); td.textContent = x; if (k) td.classList.add(k); }); });
  });
  dash.draw('coll-run', (el) => {
    const Mo = months(); el.replaceChildren(); if (!Mo || !Mo.length) { el.textContent = '—'; return; }
    const W = el.clientWidth || 600, H = 260, m = {t: 18, r: 44, b: 28, l: 44};
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Realised GP each month (bars, ₹ lakh) and running GP % (line)');
    const x = d3.scaleBand(Mo.map((d) => d.month), [m.l, W - m.r]).padding(0.3);
    const y = d3.scaleLinear([Math.min(0, d3.min(Mo, (d) => d.gp)), (d3.max(Mo, (d) => d.gp) || 1) * 1.15], [H - m.b, m.t]).nice();
    const lo = Math.min(0.3, d3.min(Mo, (d) => d.runGpp == null ? 0.3 : d.runGpp)), hi = Math.max(0.7, d3.max(Mo, (d) => d.runGpp || 0));
    const y2 = d3.scaleLinear([Math.floor(lo * 10) / 10, Math.ceil(hi * 10) / 10], [H - m.b, m.t]);
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4)).call((g) => g.select('.domain').remove());
    svg.append('g').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickFormat((v) => Math.round(v * 100) + '%')).call((g) => g.select('.domain').remove());
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat(mLab).tickSize(0)).call((g) => g.select('.domain').remove());
    svg.append('g').selectAll('rect').data(Mo).join('rect').attr('x', (d) => x(d.month)).attr('width', x.bandwidth()).attr('y', (d) => y(Math.max(0, d.gp))).attr('height', (d) => Math.max(1, Math.abs(y(d.gp) - y(0)))).attr('rx', 2).style('fill', (d) => d.gp < 0 ? 'var(--cds-chart-status-critical)' : dash.colors[0]);
    const ln = d3.line().defined((d) => d.runGpp != null).x((d) => x(d.month) + x.bandwidth() / 2).y((d) => y2(d.runGpp));
    svg.append('path').attr('d', ln(Mo)).attr('fill', 'none').style('stroke', dash.colors[1]).attr('stroke-width', 2);
    svg.append('g').selectAll('circle').data(Mo.filter((d) => d.runGpp != null)).join('circle').attr('cx', (d) => x(d.month) + x.bandwidth() / 2).attr('cy', (d) => y2(d.runGpp)).attr('r', 3).style('fill', dash.colors[1]);
    const tip = d3.select(el).append('div').attr('class', 'lv-tip').style('display', 'none');
    svg.append('g').selectAll('rect').data(Mo).join('rect').attr('x', (d) => x(d.month) - x.step() * 0.15).attr('width', x.step()).attr('y', m.t).attr('height', H - m.b - m.t).attr('fill', 'transparent')
      .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.style('display', 'block').text(mLab(d.month) + ': GP ₹' + N2(d.gp) + ' L (' + PC(d.gpp) + ') · running ₹' + N2(d.runGp) + ' L (' + PC(d.runGpp) + ')');
        const tw = tip.node().offsetWidth; tip.style('left', Math.max(0, Math.min(W - tw, px + 10)) + 'px').style('top', Math.max(0, py - 30) + 'px'); })
      .on('mouseleave', () => tip.style('display', 'none'));
  });

  dash.draw('coll-sty', (tb) => {
    const S = ok('coll_styles'); tb.replaceChildren(); if (!S) return; const c = sel();
    const q = String((dash.params() || {}).q_csty || '').toLowerCase().split(',').map((t) => t.trim()).filter(Boolean);
    const srt = String((dash.params() || {}).s_csty || 'net:desc').split(':');
    const val = {net: (r) => +r.net_lakh, gp: (r) => +r.net_lakh - +r.cost_lakh - (+r.fee_lakh || 0), gpp: (r) => (+r.net_lakh ? (+r.net_lakh - +r.cost_lakh - (+r.fee_lakh || 0)) / +r.net_lakh : -9), units: (r) => +r.units}[srt[0]] || ((r) => +r.net_lakh);
    let rows = S.filter((r) => pick(r, c) && (+r.units > 0 || Math.abs(+r.net_lakh) > 0.0005));
    if (q.length) rows = rows.filter((r) => { const t = (r.article + ' ' + (r.product || '') + ' ' + r.collection).toLowerCase(); return q.some((x) => t.includes(x)); });
    if (srt[0] === 'gpp') rows = rows.filter((r) => +r.net_lakh >= 0.25);
    rows.sort((a, b) => (val(b) - val(a)) * (srt[1] === 'asc' ? -1 : 1));
    rows = rows.slice(0, 60);
    const g = (n_, c_) => (n_ ? (n_ - c_) / n_ : null);
    rows.forEach((r) => { const tr = tb.insertRow(); const fee = +r.fee_lakh || 0, gp = +r.net_lakh - +r.cost_lakh - fee, gpp = g(+r.net_lakh, +r.cost_lakh + fee), og = g(+r.online_net_lakh, +r.online_cost_lakh + fee), sg = g(+r.store_net_lakh, +r.store_cost_lakh);
      [[r.article, 'l'], [r.product || '', 'l w'], [isLot(c) ? '' : (r.lot || (c ? '' : r.collection)), 'l'], [N0(+r.units)], [N2(+r.net_lakh)], [N2(gp), gp < 0 ? 'bad' : ''], [PC(gpp), gcls(gpp)], [+r.mrp_lakh > 0 ? PC(+r.sp_lakh / +r.mrp_lakh) : '—'], [+r.online_net_lakh ? PC(og) : '—', gcls(+r.online_net_lakh ? og : null)], [+r.store_net_lakh ? PC(sg) : '—', gcls(+r.store_net_lakh ? sg : null)], [r.cost_basis || '', 'l']].forEach(([x, k]) => { const td = tr.insertCell(); td.textContent = x; if (k) k.split(' ').forEach((cc) => td.classList.add(cc)); }); });
  });
  dash.draw('coll-sty-cnt', (el) => { const S = ok('coll_styles'), c = sel(); if (!S) { el.textContent = '—'; return; } const n = S.filter((r) => pick(r, c) && (+r.units > 0 || Math.abs(+r.net_lakh) > 0.0005)).length; el.textContent = n > 60 ? 'Top 60 of ' + n + ' styles' : n + ' styles'; });
  dash.draw('coll-cov', (el) => { const M = ok('coll_meta'), c = sel(); if (!M) { el.textContent = '—'; return; }
    const ms = c ? M.filter((m) => (isLot(c) ? m.lot === c : !m.lot && m.collection === c)) : M.filter((m) => !m.lot); const net = d3.sum(ms, (m) => +m.net_lakh || 0), sh = d3.sum(ms, (m) => (+m.net_lakh || 0) * (+m.cost_sheet_share || 0)); el.textContent = net ? PC(sh / net) : '—'; });
})();
