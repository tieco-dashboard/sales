// Orders & fulfilment tab (Zuber, 3 Dec 2026): pendency, unfulfillable, delays and dispatch time.
// Data: ful_kpi, ful_status, ful_day, ful_age, ful_chan, ful_style, ful_late (built by ful_build.py from a Uniware Sale Orders export
// of orders since 1 Nov plus the Good + Virtual inventory grid). Item counts are order lines (pieces); value = selling price incl. GST.
(function () {
  const ok = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const N = (v) => v == null || !isFinite(v) ? '—' : Math.round(v).toLocaleString('en-IN');
  const D1 = (v) => v == null || !isFinite(v) ? '—' : (+v).toFixed(1);
  const L2 = (v) => v == null || !isFinite(v) ? '—' : (+v).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const P1 = (v) => v == null || !isFinite(v) ? '—' : (v * 100).toFixed(1) + '%';
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const fmtD = (s) => { const d = new Date(s + 'T00:00:00'); return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'}); };
  const STAT = ['Delivered', 'Dispatched', 'Picking / packing', 'Ready to pick', 'Unfulfillable', 'Cancelled', 'Returned / RTO'];
  const COL = {'Delivered': 'var(--cds-chart-status-good, #2f9e6e)', 'Dispatched': '#3b6fd8', 'Picking / packing': '#3fa7c4', 'Ready to pick': '#b5a23a',
    'Unfulfillable': 'var(--cds-chart-status-critical, #d65f5f)', 'Cancelled': '#8a929e', 'Returned / RTO': '#9a6fd6'};
  const row = (tb, cells, cls) => { const tr = tb.insertRow(); if (cls) tr.className = cls; cells.forEach(([x, k]) => { const td = tr.insertCell(); td.textContent = x; if (k) td.className = k; }); return tr; };
  const head = (tb, cols) => { const th = tb.parentElement && tb.parentElement.tHead; if (!th) return; th.replaceChildren(); const r = th.insertRow(); cols.forEach(([x, l, f]) => { const e = mk('th', l ? 'l' : '', x); if (f) e.dataset.field = f; r.appendChild(e); }); };
  const filt = (rows, q, keys) => { q = (q || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean); if (!q.length) return rows; return rows.filter((r) => q.some((t) => keys.some((k) => String(r[k] || '').toLowerCase().includes(t)))); };
  const ageCls = (d) => d > 6 ? 'bad' : d > 4 ? 'warn' : '';

  dash.draw('ful-take', (el) => {
    const k = (ok('ful_kpi') || [])[0]; if (!k) { el.textContent = '—'; return; }
    const at = new Date(k.as_of).toLocaleString('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
    el.replaceChildren();
    el.append('Since 27 Nov: ', mk('b', '', N(k.bfs_items)), ' pieces ordered (' + N(k.bfs_orders) + ' orders). ', mk('b', '', N(k.open_items)), ' pieces in ' + N(k.open_orders) + ' orders are not shipped yet (₹' + L2(k.open_value_lakh) + ' L at selling price): ',
      mk('b', '', N(k.unf_items)), ' unfulfillable (no stock to allocate, ' + N(k.unf_over4d) + ' waiting over 4 days), ' + N(k.ready_items) + ' ready to pick and ' + N(k.picking_items) + ' in picking or packing (' + N(k.ready_over2d + k.picking_over2d) + ' of them over 2 days old). Orders shipped from stock leave in ',
      mk('b', '', D1(k.tat_normal_d) + ' days'), '; orders that waited for stock take ', mk('b', '', D1(k.tat_waited_d) + ' days'), '. Uniware read ' + at + '.');
  });

  dash.draw('ful-tiles', (el) => {
    const k = (ok('ful_kpi') || [])[0]; el.replaceChildren(); if (!k) return;
    const T = [['Not shipped yet (pcs)', N(k.open_items), N(k.open_orders) + ' orders · ₹' + L2(k.open_value_lakh) + ' L'],
      ['Unfulfillable (pcs)', N(k.unf_items), N(k.unf_orders) + ' orders (' + N(k.unf_orders_full) + ' fully blocked) · ₹' + L2(k.unf_value_lakh) + ' L', k.unf_items ? 'bad' : ''],
      ['Unfulfillable, avg age', D1(k.unf_avg_age_d) + ' days', N(k.unf_over4d) + ' pcs waiting over 4 days', k.unf_avg_age_d > 3.5 ? 'warn' : ''],
      ['Ready to pick (pcs)', N(k.ready_items), N(k.ready_over2d) + ' over 2 days old', k.ready_over2d ? 'warn' : ''],
      ['Picking / packing (pcs)', N(k.picking_items), N(k.picking_over2d) + ' over 2 days old', k.picking_over2d ? 'warn' : ''],
      ['Order → dispatch', D1(k.tat_all_d) + ' days', 'from stock ' + D1(k.tat_normal_d) + ' d · waited for stock ' + D1(k.tat_waited_d) + ' d (' + P1(k.waited_share) + ' of shipped)'],
      ['Cancelled since 27 Nov', N(k.cancelled_items), P1(k.cancel_pct) + ' of pieces ordered · RTO/returns ' + N(k.rto_items)]];
    T.forEach(([a, b, c, cls]) => { const t = mk('div', 'lv-tile'); t.append(mk('span', 'k', a), mk('span', 'v' + (cls ? ' ' + cls : ''), b), mk('span', 's', c)); el.appendChild(t); });
  });

  dash.draw('ful-status', (tb) => {
    const S = ok('ful_status'); tb.replaceChildren(); if (!S) return;
    head(tb, [['Status', 1], ['Pieces'], ['Orders'], ['₹ lakh'], ['Share']]);
    let t = [0, 0]; S.forEach((r) => { t[0] += r.items; t[1] += r.value_lakh; row(tb, [[r.status, 'l'], [N(r.items)], [N(r.orders)], [L2(r.value_lakh)], [P1(r.share)]], ''); });
    row(tb, [['Total', 'l'], [N(t[0])], [''], [L2(t[1])], ['100%']], 'tot');
  });

  dash.draw('ful-day', (el) => {
    const R = ok('ful_day'); el.replaceChildren(); if (!R || !R.length) { el.textContent = '—'; return; }
    const W = el.clientWidth || 700, H = 300, m = {t: 12, r: 8, b: 64, l: 44};
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Pieces ordered each day by where they are now');
    const x = d3.scaleBand(R.map((r) => r.date), [m.l, W - m.r]).padding(0.22);
    const y = d3.scaleLinear([0, d3.max(R, (r) => r.items) * 1.06 || 1], [H - m.b, m.t]).nice();
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5)).call((g) => g.select('.domain').remove());
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat(fmtD)).call((g) => g.select('.domain').remove());
    const st = d3.stack().keys(STAT)(R);
    const tip = mk('div', 'lv-note'); tip.style.minHeight = '1.4em';
    svg.append('g').selectAll('g').data(st).join('g').style('fill', (s) => COL[s.key]).selectAll('rect').data((s) => s.map((d) => Object.assign(d, {key: s.key}))).join('rect')
      .attr('x', (d) => x(d.data.date)).attr('width', x.bandwidth()).attr('y', (d) => y(d[1])).attr('height', (d) => Math.max(0, y(d[0]) - y(d[1])))
      .on('mouseenter', (e, d) => { tip.textContent = fmtD(d.data.date) + ' · ' + d.key + ': ' + N(d.data[d.key]) + ' of ' + N(d.data.items) + ' pieces'; });
    svg.append('g').selectAll('text').data(R).join('text').attr('x', (r) => x(r.date) + x.bandwidth() / 2).attr('y', (r) => y(r.items) - 3).attr('text-anchor', 'middle').style('font-size', '11px').text((r) => r.open ? N(r.open) + ' open' : '');
    const lg = svg.append('g').attr('transform', `translate(${m.l},${H - 30})`); let lx = 0;
    STAT.forEach((s) => { const g = lg.append('g').attr('transform', `translate(${lx},0)`); g.append('rect').attr('width', 10).attr('height', 10).attr('rx', 2).style('fill', COL[s]); const t = g.append('text').attr('x', 14).attr('y', 9).style('font-size', '11px').text(s); lx += 14 + (t.node().getComputedTextLength() || 60) + 14; });
    el.appendChild(tip);
  });

  dash.draw('ful-daytab', (tb) => {
    const R = ok('ful_day'); tb.replaceChildren(); if (!R) return;
    head(tb, [['Order date', 1], ['Pieces'], ['Orders'], ['Shipped'], ['Picking / packing'], ['Ready to pick'], ['Unfulfillable'], ['Cancelled'], ['Still open'], ['Avg order → dispatch (days)']]);
    R.forEach((r) => row(tb, [[fmtD(r.date), 'l'], [N(r.items)], [N(r.orders)], [N(r['Delivered'] + r['Dispatched'] + r['Returned / RTO'])], [N(r['Picking / packing'])], [N(r['Ready to pick'])], [N(r['Unfulfillable']), r['Unfulfillable'] ? 'bad' : ''], [N(r['Cancelled'])], [N(r.open), r.open ? 'warn' : ''], [D1(r.tat_d)]]));
  });

  dash.draw('ful-age', (tb) => {
    const A = ok('ful_age'); tb.replaceChildren(); if (!A) return;
    head(tb, [['Age since order', 1], ['Unfulfillable'], ['Ready to pick'], ['Picking / packing'], ['Total open']]);
    const t = [0, 0, 0]; A.forEach((r, i) => { const a = r['Unfulfillable'], b = r['Ready to pick'], c = r['Picking / packing']; t[0] += a; t[1] += b; t[2] += c;
      row(tb, [[r.bucket, 'l'], [N(a), i >= 3 && a ? 'bad' : ''], [N(b), i >= 2 && b ? 'warn' : ''], [N(c), i >= 2 && c ? 'warn' : ''], [N(a + b + c)]]); });
    row(tb, [['Total', 'l'], [N(t[0])], [N(t[1])], [N(t[2])], [N(t[0] + t[1] + t[2])]], 'tot');
  });

  dash.draw('ful-chan', (tb) => {
    const C = ok('ful_chan'); tb.replaceChildren(); if (!C) return;
    head(tb, [['Channel', 1], ['Pieces since 27 Nov'], ['Shipped'], ['Open'], ['of which unfulfillable'], ['Ready / picking'], ['Cancelled'], ['Avg order → dispatch (days)'], ['Oldest open (days)']]);
    C.forEach((r) => row(tb, [[r.channel, 'l'], [N(r.items)], [N(r.shipped)], [N(r.open)], [N(r.unfulfillable), r.unfulfillable ? 'bad' : ''], [N(r.ready_picking)], [N(r.cancelled)], [D1(r.tat_d)], [D1(r.oldest_open_d), ageCls(r.oldest_open_d)]]));
  });

  dash.draw('ful-style', (tb) => {
    const S = ok('ful_style'); tb.replaceChildren(); if (!S) return;
    const p = dash.params() || {}; let rows = filt(S, p.q_fuls, ['style', 'reason', 'sizes']);
    const so = p.s_fuls; if (so === 'old') rows = rows.slice().sort((a, b) => b.oldest_d - a.oldest_d); else if (so === 'val') rows = rows.slice().sort((a, b) => b.value_lakh - a.value_lakh);
    head(tb, [['Style', 1, 'style'], ['Pieces'], ['Orders'], ['₹ lakh'], ['Oldest (days)'], ['Avg age (days)'], ['Sizes waiting', 1], ['Good ATP now'], ['Virtual ATP left'], ['Why it can\'t ship', 1]]);
    rows.forEach((r) => row(tb, [[r.style, 'l'], [N(r.qty)], [N(r.orders)], [L2(r.value_lakh)], [D1(r.oldest_d), ageCls(r.oldest_d)], [D1(r.avg_age_d)], [r.sizes, 'l'], [N(r.good_atp), r.good_atp ? 'ok' : ''], [N(r.virtual_atp)], [r.reason, 'l']]));
    const c = document.querySelector('[data-draw="ful-style-n"]'); if (c) c.textContent = 'Showing ' + rows.length + ' of ' + S.length + ' styles';
  });

  dash.draw('ful-late', (tb) => {
    const S = ok('ful_late'); tb.replaceChildren(); if (!S) return;
    const p = dash.params() || {}; const rows = filt(S, p.q_full, ['style', 'status']);
    head(tb, [['Style', 1, 'style'], ['Stuck at', 1], ['Pieces'], ['Orders'], ['Oldest (days)']]);
    rows.slice(0, 300).forEach((r) => row(tb, [[r.style, 'l'], [r.status, 'l'], [N(r.qty)], [N(r.orders)], [D1(r.oldest_d), ageCls(r.oldest_d)]]));
    const c = document.querySelector('[data-draw="ful-late-n"]'); if (c) c.textContent = 'Showing ' + Math.min(300, rows.length) + ' of ' + S.length + ' style rows (oldest first)';
  });
  dash.draw('ful-style-n', () => {}); dash.draw('ful-late-n', () => {});
})();
