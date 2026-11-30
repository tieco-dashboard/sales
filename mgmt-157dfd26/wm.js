// Website & Meta view (Zuber, 30 Nov): website (Shopify) sales and Meta Ads only, against the agency media plan
// (₹6 Cr website, ₹70 L Meta). No stores, marketplaces, Google, cost or GP. First section of the Marketing tab.
(function () {
  const ok = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const L = (v, d = 2) => v == null || !isFinite(v) ? '—' : (v / 1e5).toFixed(d);
  const N = (v) => v == null || !isFinite(v) ? '—' : Math.round(v).toLocaleString('en-IN');
  const P = (v) => v == null || !isFinite(v) ? '—' : Math.round(v * 100) + '%';
  const X = (v) => v == null || !isFinite(v) ? '—' : v.toFixed(1) + '×';
  const cls = (v, a, b) => v == null || !isFinite(v) ? '' : v >= a ? 'ok' : v >= b ? 'warn' : 'bad';
  const T = (s) => { const d = new Date(s); return isNaN(d) ? '—' : d.toLocaleString('en-IN', {timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); };
  const el = (tag, c, t) => { const e = document.createElement(tag); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
  const tile = (k, v, s, c) => { const d = el('div', 'lv-tile'); d.append(el('span', 'k', k), el('span', 'v' + (c ? ' ' + c : ''), v), el('span', 's', s)); return d; };
  const calc = () => {
    const sd = ok('spend_daily'), ads = ok('ads'); if (!sd || !ads) return null;
    const rows = sd.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const meta = ads.find((a) => a.platform === 'Meta') || {};
    const today = rows.find((r) => r.status === 'today') || null;
    const sale = rows.filter((r) => r.date >= '2026-11-27'), done = sale.filter((r) => r.status === 'done'), pre = rows.filter((r) => r.date < '2026-11-27');
    const sum = (a, f) => a.reduce((s, r) => s + (+r[f] || 0), 0);
    const mT = today ? Math.max(+today.meta_actual || 0, +meta.spend_today || 0) : 0;
    const vT = today ? Math.max(+today.meta_value || 0, +meta.revenue_today || 0) : 0;
    const wT = today ? +today.web_actual || 0 : 0;
    const preS = sum(pre, 'meta_actual'), preP = sum(pre, 'meta_plan');
    const spD = sum(done, 'meta_actual'), valD = sum(done, 'meta_value'), webD = sum(done, 'web_actual'), tgtD = sum(done, 'revenue_target');
    const saleS = spD + mT, salePnow = sum(done, 'meta_plan') + (today ? +today.meta_plan : 0), salePfull = sum(sale, 'meta_plan');
    const budget = +meta.bfs_budget || 7000000, all = preS + saleS, web = webD + wT, webFull = sum(sale, 'revenue_target');
    const planRatio = sum(done, 'meta_plan') ? tgtD * 1e5 / sum(done, 'meta_plan') : null;
    return {rows, meta, today, done, sale, mT, vT, wT, preS, preP, spD, valD, webD, tgtD, saleS, salePnow, salePfull, budget, all, web, webFull, planRatio, left: sale.filter((r) => r.status === 'upcoming').length};
  };
  window.wmCalc = calc;
  dash.draw('wm-tiles', (box) => {
    const c = calc(); box.replaceChildren(); if (!c) { box.textContent = '—'; return; }
    box.append(
      tile('Website sales, BFS so far (27 Nov →)', '₹' + L(c.web * 1e5) + ' L', P(c.web / c.webFull) + ' of the ₹' + (c.webFull / 100).toFixed(1) + ' Cr target · finished days ' + P(c.webD / c.tgtD) + ' of their target', cls(c.webD / c.tgtD, 1, 0.85)),
      tile('Meta spend, whole BFS (from 18 Nov)', '₹' + L(c.all) + ' L', P(c.all / c.budget) + ' of the ₹' + L(c.budget, 0) + ' L budget · pre-sale ₹' + L(c.preS, 1) + ' L of ₹' + L(c.preP, 1) + ' L plan'),
      tile('Meta spend, sale days (27 Nov →)', '₹' + L(c.saleS) + ' L', P(c.saleS / c.salePnow) + ' of the plan to date (₹' + L(c.salePnow, 1) + ' L) · ₹' + L(c.salePfull, 1) + ' L for the sale'),
      tile('Ads Manager ROAS, finished sale days', X(c.spD ? c.valD / c.spD : null), '₹' + L(c.valD, 1) + ' L Meta purchase value on ₹' + L(c.spD, 1) + ' L'),
      tile('Website ₹ per ₹1 of Meta, finished sale days', X(c.spD ? c.webD * 1e5 / c.spD : null), 'Plan ' + X(c.planRatio) + ' · ' + c.left + ' sale days after today', cls(c.spD && c.planRatio ? c.webD * 1e5 / c.spD / c.planRatio : null, 1, 0.8)));
  });
  dash.draw('wm-today', (box) => {
    const c = calc(); box.replaceChildren(); if (!c || !c.today) { box.textContent = '—'; return; }
    const t = c.today, roas = c.mT ? c.vT / c.mT : null;
    box.append(
      tile('Meta spend today', '₹' + L(c.mT) + ' L', P(c.mT / t.meta_plan) + ' of the ₹' + L(t.meta_plan, 1) + ' L day plan'),
      tile('Ads Manager ROAS today', X(roas), 'Target ' + X(+t.meta_am_target), cls(roas && t.meta_am_target ? roas / t.meta_am_target : null, 1, 0.75)),
      tile('Website sales today', '₹' + L(c.wT * 1e5) + ' L', P(c.wT / t.revenue_target) + ' of the ₹' + t.revenue_target + ' L day target'),
      tile('Website ₹ per ₹1 of Meta today', X(c.mT ? c.wT * 1e5 / c.mT : null), 'Plan ' + X(+t.web_meta_target)));
  });
  dash.draw('wm-note', (p) => {
    const c = calc(); if (!c) { p.textContent = '—'; return; }
    p.textContent = 'Website (Shopify) sales and Meta Ads only, against the agency media plan (₹6 Cr website, ₹70 L Meta). Website sales = net excl. GST after actual returns. ' + (c.today ? c.today.day + ' · ' + c.today.phase + '. Plan focus: ' + (c.today.focus || '—') + ' ' : '') + 'Meta read at ' + T(c.meta.as_of) + '. Ads Manager ROAS counts Meta-attributed purchases incl. GST and before returns, so it reads higher than website sales ÷ spend.';
  });
  dash.draw('wm-days', (tb) => {
    const c = calc(); tb.replaceChildren(); if (!c) return;
    const line = (cells, cl) => { const tr = tb.insertRow(); if (cl) tr.className = cl; cells.forEach(([t, k]) => { const td = tr.insertCell(); td.textContent = t == null ? '' : t; if (k) td.classList.add(...String(k).split(' ').filter(Boolean)); }); };
    c.rows.forEach((r) => {
      const pre = r.date < '2026-11-27', fut = r.status === 'upcoming', now = r.status === 'today';
      const sp = now ? c.mT : r.meta_actual, val = now ? c.vT : r.meta_value, roas = sp && val ? val / sp : null, w = pre ? null : (now ? c.wT : r.web_actual);
      line([[new Date(r.date + 'T00:00:00').toLocaleDateString('en-IN', {day: 'numeric', month: 'short'}), 'l'], [r.day + (now ? ' (so far)' : ''), 'l'], [r.phase, 'l'],
        [L(r.meta_plan)], [fut ? '' : L(sp)], [fut || sp == null ? '' : P(sp / r.meta_plan), fut || now || sp == null ? '' : cls(sp / r.meta_plan, 0.9, 0.75)],
        [fut || !roas ? '' : X(roas), roas ? cls(roas / r.meta_am_target, 1, 0.75) : ''], [X(+r.meta_am_target)],
        [pre ? '' : (+r.revenue_target).toFixed(2)], [w == null || fut ? '' : (+w).toFixed(2)], [w == null || fut ? '' : P(w / r.revenue_target), w == null || now || fut ? '' : cls(w / r.revenue_target, 1, 0.85)],
        [w == null || !sp || fut ? '' : X(w * 1e5 / sp)], [pre ? '' : X(+r.web_meta_target)]], now ? 'now' : fut ? 'fut' : '');
    });
    line([['Sale to date (27 Nov → now)', 'l'], ['', 'l'], ['', 'l'], [L(c.salePnow)], [L(c.saleS)], [P(c.saleS / c.salePnow)], [''], [''], [''], [c.web.toFixed(2)], [''], [X(c.saleS ? c.web * 1e5 / c.saleS : null)], ['']], 'tot');
    const pf = c.preP + c.salePfull;
    line([['Full BFS day-wise plan (₹70 L budget incl. ₹2.1 L reserve)', 'l'], ['', 'l'], ['', 'l'], [L(pf)], [L(c.all)], [P(c.all / pf)], [''], [''], [c.webFull.toFixed(2)], [c.web.toFixed(2)], [P(c.web / c.webFull)], [''], ['']], 'tot');
  });
  dash.draw('wm-camps', (tb) => {
    const c = calc(); const cs = ok('campaigns'); tb.replaceChildren(); if (!c || !cs) return;
    const tgt = c.today ? +c.today.meta_am_target : 6;
    cs.filter((x) => x.platform === 'Meta').sort((a, b) => b.spend - a.spend).forEach((x) => {
      const tr = tb.insertRow();
      const read = x.campaign === 'Other campaigns' ? '' : !x.purchases && x.spend >= 2000 ? 'No purchases yet' : x.roas >= tgt * 1.5 ? 'Scale' : x.roas >= tgt ? 'On target' : x.spend >= 10000 ? 'Below target, fix or cut' : 'Below target';
      [[x.campaign, 'l w'], [x.status || '', 'l'], [N(x.spend)], [N(x.purchases)], [N(x.revenue)], [X(x.roas), x.roas != null ? cls(x.roas / tgt, 1, 0.75) : ''], [N(x.cpa)], [read, 'l']].forEach(([t, k]) => { const td = tr.insertCell(); if (k) td.classList.add(...k.split(' ')); if (k === 'l' && t && /Scale|No purchases|fix or cut/.test(t)) { const s = el('span', 'lv-pill ' + (t === 'Scale' ? 'ok' : 'bad'), t); td.appendChild(s); } else td.textContent = t; });
    });
  });
})();
