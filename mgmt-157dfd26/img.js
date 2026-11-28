// Product thumbnails for the GitHub copies of the dashboards (Zuber, 28 Nov). Not used in the Claude artifacts:
// their pages may not load remote images. Map = ../img.json {article: path under cdn.shopify.com/s/files/1/2006/0601/},
// built from the live Shopify storefront. Adds a small image before every style code in the style columns.
(function () {
  const BASE = 'https://cdn.shopify.com/s/files/1/2006/0601/';
  let map = null;
  const css = document.createElement('style');
  css.textContent = '.pimg{width:34px;height:45px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:6px;background:var(--color-border-line,#eee)}.pimg.s{width:26px;height:34px;margin-right:3px}.pimg-pop{position:fixed;z-index:50;pointer-events:none;width:180px;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.25)}';
  document.head.appendChild(css);
  const url = (a, w) => { const p = map && (map[a] || map[a.replace(/(CN|C|S|P)$/, '')]); return p ? BASE + p + (p.includes('?') ? '&' : '?') + 'width=' + w : null; };
  const RX = /\bCT[A-Z]{0,4}\d{2,6}[A-Z]{0,2}\b/g;
  let pop = null;
  const mk = (a, small) => {
    const u = url(a, 120); if (!u) return null;
    const i = new Image(); i.className = 'pimg' + (small ? ' s' : ''); i.loading = 'lazy'; i.alt = a; i.src = u;
    i.onerror = () => i.remove();
    i.onmouseenter = (e) => { pop = new Image(); pop.className = 'pimg-pop'; pop.src = url(a, 400); document.body.appendChild(pop); const r = i.getBoundingClientRect(); pop.style.left = Math.min(innerWidth - 190, r.right + 8) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - 250, r.top - 60)) + 'px'; };
    i.onmouseleave = () => { if (pop) pop.remove(); pop = null; };
    return i;
  };
  const cols = (tbl) => {
    const ths = [...tbl.querySelectorAll('thead th')];
    return ths.map((th, k) => (/^(style|styles)$/.test(th.dataset.field || '') || /^(Style|Lead styles)/.test(th.textContent.trim())) ? k : -1).filter((k) => k >= 0);
  };
  const run = () => {
    if (!map) return;
    document.querySelectorAll('.lv table').forEach((tbl) => {
      const ks = cols(tbl); if (!ks.length) return;
      tbl.querySelectorAll('tbody tr').forEach((tr) => ks.forEach((k) => {
        const td = tr.cells[k]; if (!td || td.dataset.pimg === td.textContent) return;
        const codes = [...new Set(td.textContent.match(RX) || [])];
        td.querySelectorAll('.pimg').forEach((x) => x.remove());
        if (codes.length === 1 && td.textContent.trim().length <= 16) { const i = mk(codes[0]); if (i) td.prepend(i); }
        else if (codes.length) { const box = document.createElement('div'); codes.slice(0, 4).forEach((c) => { const i = mk(c, true); if (i) box.appendChild(i); }); if (box.childNodes.length) td.prepend(box); }
        td.dataset.pimg = td.textContent;
      }));
    });
  };
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(run, 150); };
  new MutationObserver(later).observe(document.body, {childList: true, subtree: true});
  fetch('../img.json?d=' + new Date().toISOString().slice(0, 10)).then((r) => r.json()).then((j) => { map = j.map || j; run(); }).catch(() => {});
})();
