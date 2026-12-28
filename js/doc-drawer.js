/* A document in the drawer, from any table that lists documents (.docd .cdd, as in Documents and
   on a supplier's page): the file, what ALMA read on it with her confidence and a citation for each
   value (Show on the page opens the preview beside, js/doc-files.js), the document's facts, and
   what the catalog says about it. Previous / Next walk the table's documents, in its order.
   window.CMDocDrawer.open(list, i, opts)
     list: [{ name, code, own (yours: every field ALMA read), status ('valid'|'expiring'|'expired'|'missing'|…), tag (its badge's HTML),
              valid (the expiry date as shown, or ''), note, section, requirement, conf (ALMA's confidence when it was filed: 0-100),
              holder: { name, id, nipc, city, employer }, bar (the line under the title),
              facts: [[label, html], …] (a card of its own, e.g. "On this project"), link: { href, text },
              desc, legal (for a document the catalog doesn't have: its About this document),
              read: () => ({ fields: [{ name, type, value }], file, issuer }) (what ALMA read, when the record says: js/record-vals.js),
              sharing: () => ({ title, rows: [[label, html], …], btn, open }) (a card of its own: who it's shared with,
                and a button that opens a panel beside, as the file's preview: open(api) calls api.side(…)),
              noFile (its file isn't shown: what ALMA read only, with citations, nothing to open on the page),
              noRead (its file only: nothing of what ALMA read, and the preview has nothing highlighted),
              download: () => {} (a Download button by the file) }]
     opts.nav(i, n): the line between Previous and Next.
     opts.all: { title, sub, bar } (a worker's, machine's or product's documents): it opens on all of them
       at once, closed: each one's name, status, confidence and Preview (its file beside). Its name opens it
       in place (what ALMA read, the citations; missing ones say so), and "Open this document" shows it
       alone, with its sharing; "All documents" goes back.
       opts.all.drop: { html, go(files) } (an ALMA drop zone above them: html is the .co-drop's inner
       markup; a drop, a click or Enter/Space calls go with the files dropped, or none to browse).
       opts.all.help: html (optional): a block of its own under the drop zone, not part of it.
   window.CMDocDrawer.side({ title, sub, bar, body, foot, wire(aside) }): the panel beside; sideClose(); redraw(). */
window.CMDocDrawer = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const en = (x) => (x && typeof x === 'object' ? x.en || '' : x || '');
  // the catalog, and the project's own papers (js/project-req.js): read when first needed, whatever order the scripts load in
  let codes = null;
  const catOf = (code) => {
    if (!codes) codes = Object.fromEntries(((window.DOC_CATALOG || {}).docs || []).concat((window.CMProjectReq && window.CMProjectReq.EXTRA) || []).map((d) => [d.code, d]));
    return codes[code] || {};
  };
  const NO_FILE = ['missing', 'notuploaded', 'notshared', 'na'];
  // ALMA's confidence: a number, and its band
  const hashOf = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 100003, 7);
  const confN = (k) => { const h = hashOf(k); return h % 4 ? 90 + (h % 9) : 76 + (h % 12); };
  const confB = (p) => (p >= 90 ? '<span class="co-badge b-ok" title="Read cleanly, and it matches their profile.">High confidence</span>' : p >= 75 ? '<span class="co-badge b-pend" title="Read well, but worth a glance.">Medium confidence</span>' : '<span class="co-badge b-over" title="ALMA isn&rsquo;t sure of something here. Check it against the file.">Low confidence</span>');
  // what a document without fields of its own in the catalog shows (the project's papers, a worker's own)
  const BASIC = [{ name: 'Holder', type: 'Text' }, { name: 'Reference number', type: 'Text' }, { name: 'Issue date', type: 'Date' }, { name: 'Expiry date', type: 'Date' }];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const LEFT = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 0 1 0 1.06L9.08 10l3.71 3.71a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z" clip-rule="evenodd"/></svg>';
  const DOCI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>';
  let dw = null, at = null, back = null;
  // the file's preview beside: open or not, and which document's Preview says Close preview
  const pvOpen = () => { const el = dw && dw.querySelector(':scope > .cmf-peek'); return !!el && el.classList.contains('is-open'); };
  const syncPv = () => {
    if (!dw || !at) return;
    const open = pvOpen();
    dw.querySelectorAll('[data-cmdd-pv]').forEach((b) => { const on = open && at.pvOn === +b.dataset.cmddPv; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); b.lastElementChild.textContent = on ? 'Close preview' : 'Preview'; });
  };
  const dq = (x) => dw.querySelector('#cmdd-' + x);
  const build = () => {
    dw = document.createElement('div');
    dw.className = 'docd cdd'; dw.hidden = true;
    dw.innerHTML = `<div class="docd-scrim" data-x></div><aside class="docd-panel" role="dialog" aria-modal="true" aria-labelledby="cmdd-t" tabindex="-1">
      <header class="docd-head"><span class="docd-ico" aria-hidden="true">${DOCI}</span><div class="docd-t"><h3 id="cmdd-t"></h3><p id="cmdd-sub"></p></div>
        <button type="button" class="dlg-x" data-x aria-label="Close the document"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="docd-bar"><span id="cmdd-bar"></span><span id="cmdd-st"></span></div>
      <div class="docd-body" id="cmdd-body"></div>
      <div class="docd-nav" role="group" aria-label="Documents in this table"><button type="button" class="docd-step" data-step="-1">${LEFT}Previous document</button><span id="cmdd-n"></span><button type="button" class="docd-step is-next" data-step="1">Next document${LEFT}</button></div>
    </aside>`;
    document.body.appendChild(dw);
    // the preview closed some other way (its own Close, Escape): Preview again
    new MutationObserver(syncPv).observe(dw, { attributes: true, attributeFilter: ['class'], subtree: true });
    if (!document.getElementById('cmdd-css')) {
      const st = document.createElement('style'); st.id = 'cmdd-css';
      st.textContent = `.cdd-drop{margin:0 0 1rem}
.docd.is-all .docd-body{background:var(--color-surface)}
.docd.is-all .cdd-card{box-shadow:0 1px 2px rgba(52,52,52,.06),0 4px 14px rgba(52,52,52,.08)}
html[data-theme="dark"] .docd.is-all .cdd-card{box-shadow:0 1px 2px rgba(0,0,0,.35),0 4px 14px rgba(0,0,0,.3)}
.cdd-all-h{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.cdd-all-n{all:unset;cursor:pointer;display:inline-flex;align-items:flex-start;gap:6px;padding-top:3px;font-weight:600;font-size:15px;line-height:1.35;color:var(--ink,inherit);text-decoration:underline;text-decoration-color:transparent;text-underline-offset:3px}
.cdd-all-n svg{width:18px;height:18px;flex:none;margin-top:1px;transform:rotate(-90deg);transition:transform .15s}
.cdd-all.is-open .cdd-all-n svg{transform:none}
.cdd-all-pv{all:unset;cursor:pointer;font-size:.8125rem;font-weight:600;line-height:1.25rem;color:var(--color-ink,#1a1a1a);white-space:nowrap;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:3px;transition:text-decoration-color .15s}
.cdd-all-pv:hover,.cdd-all-pv:focus-visible,.cdd-all-pv.is-on{text-decoration-color:currentColor}
.cdd-all-pv.is-none{visibility:hidden;pointer-events:none}
.cdd-all-one{all:unset;cursor:pointer;font-size:13px;font-weight:500;margin-top:12px;text-decoration:underline;text-underline-offset:3px}
.cdd-all-x{padding-left:24px}
.cdd-all-n:hover,.cdd-all-n:focus-visible{text-decoration-color:currentColor}
.cdd-all-b{display:inline-flex;flex-direction:column;align-items:flex-end;gap:14px;flex:none}
.cdd-all-bb{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.cdd-all-d,.cdd-all-f{margin:4px 0 0;font-size:12.5px;color:var(--muted,#6b6b6b)}
.cdd-all-f{margin:12px 0 2px}
.cdd-all-miss{margin:10px 0 0;font-size:13.5px;color:var(--muted,#6b6b6b)}
.cdd-all-back{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:500;margin:0 0 12px}
.cdd-all-back svg{width:16px;height:16px}
.cdd-all-back:hover{text-decoration:underline}
.docd-nav.is-all .docd-step{visibility:hidden}
.cdd-file{position:relative}
.cdd-file .cmf-file{padding-right:7.25rem}
.cdd-dl{all:unset;position:absolute;top:50%;right:1rem;transform:translateY(-50%);cursor:pointer;font-size:.8125rem;font-weight:600;color:var(--color-ink);text-decoration:underline;text-decoration-color:var(--color-coral);text-underline-offset:.2em}
.cdd-dl:focus-visible{outline:2px solid var(--color-graphite);outline-offset:2px;border-radius:2px}`;
      document.head.appendChild(st);
    }
    dw.addEventListener('click', (e) => {
      if (!at) return;
      if (e.target.closest('[data-x]')) { close(); return; }
      if (e.target.closest('[data-cmf-peek]')) { if (at.pv) { sideClose(); window.CMFiles.openPeek(dw, at.pv); } return; }
      if (e.target.closest('[data-cmdd-dl]')) { const d = at.list[at.i]; if (d.download) d.download(); return; }
      if (e.target.closest('[data-cmdd-share]')) { const sh = at.list[at.i].sharing; if (sh) sh().open(); return; }
      // a citation: opened in place; Show on the page opens the preview beside, at that value
      if (e.target.closest('[data-cmdd-drop]')) { e.preventDefault(); if (at.all && at.all.drop) at.all.drop.go([]); return; }
      const all = e.target.closest('[data-cmdd-doc]'); if (all) { at.i = +all.dataset.cmddDoc; sideClose(); draw(); return; }
      // all of them: a document's name opens or closes its card; Preview opens its file beside
      const tg = e.target.closest('[data-cmdd-tog]');
      if (tg) { const j = +tg.dataset.cmddTog, card = tg.closest('.cdd-all'), open = !at.open.has(j); if (open) at.open.add(j); else at.open.delete(j); card.classList.toggle('is-open', open); card.querySelector('.cdd-all-x').hidden = !open; tg.setAttribute('aria-expanded', String(open)); return; }
      // Preview opens its file beside, and becomes Close preview; again closes it
      const pvb = e.target.closest('[data-cmdd-pv]');
      if (pvb) { const j = +pvb.dataset.cmddPv, pv = at.pvs && at.pvs[j]; if (!pv) return; if (pvOpen() && at.pvOn === j) window.CMFiles.closePeek(dw); else { sideClose(); at.pvOn = j; window.CMFiles.openPeek(dw, pv); } syncPv(); return; }
      if (e.target.closest('[data-cmdd-all]')) { at.i = -1; sideClose(); draw(); return; }
      const cb = e.target.closest('[data-cite]');
      if (cb) { const row = dw.querySelector('#cmdd-cite-' + cb.dataset.cite), open = row.hidden; row.hidden = !open; cb.setAttribute('aria-expanded', String(open)); cb.textContent = open ? 'Hide citation' : 'View citation'; return; }
      const sh = e.target.closest('[data-cite-show]');
      if (sh) { const [j, k] = String(sh.dataset.citeShow).includes(':') ? sh.dataset.citeShow.split(':').map(Number) : [null, +sh.dataset.citeShow]; const pv = j == null ? at.pv : at.pvs && at.pvs[j]; if (pv) window.CMFiles.openPeek(dw, pv, k); return; }
      const st = e.target.closest('[data-step]'); if (st && !st.disabled) { at.i += +st.dataset.step; sideClose(); draw(); }
    });
    // the ALMA drop zone (opts.all.drop): files dropped on it, or Enter / Space to browse
    dw.addEventListener('dragover', (e) => { const d = e.target.closest('[data-cmdd-drop]'); if (!d) return; e.preventDefault(); d.classList.add('is-over'); });
    dw.addEventListener('dragleave', (e) => { const d = e.target.closest('[data-cmdd-drop]'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('is-over'); });
    dw.addEventListener('drop', (e) => { const d = e.target.closest('[data-cmdd-drop]'); if (!d) return; e.preventDefault(); d.classList.remove('is-over'); if (at && at.all && at.all.drop && e.dataTransfer.files.length) at.all.drop.go([...e.dataTransfer.files]); });
    dw.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-cmdd-drop]')) { e.preventDefault(); if (at && at.all && at.all.drop) at.all.drop.go([]); } });
    document.addEventListener('keydown', (e) => {
      if (!at) return;
      if (document.querySelector('.cmu:not([hidden])')) return; // ALMA's upload is open over it: its keys are hers
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.target.closest && e.target.closest('input, textarea')) return;
      else if (side && !side.hidden) return;
      else if (at.i < 0) return;
      else if (e.key === 'ArrowLeft' && at.i > 0) { at.i -= 1; draw(); }
      else if (e.key === 'ArrowRight' && at.i < at.list.length - 1) { at.i += 1; draw(); }
    });
  };
  // one document: what ALMA read on it (its fields, each with her confidence), its file and its preview
  const readOf = (d0) => {
    const cat = catOf(d0.code), h = d0.holder || {};
    const RQ = ((window.DOC_CATALOG || {}).labels || {}).requirement || {};
    const d = d0.requirement || !cat.requirement ? d0 : Object.assign({}, d0, { requirement: RQ[cat.requirement] || '' });
    const has = !NO_FILE.includes(d.status), cn = d.conf != null ? d.conf : confN(d.code + (h.id || h.name || '')); // the one ALMA gave it when it was filed, if the list has it
    const rd = has && d.read ? d.read() : null; // what ALMA read, as the record has it (js/record-vals.js)
    const file = rd ? rd.file : `${String(d.name).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`;
    // what ALMA read: the fields clients see, each with her confidence and its citation.
    // Prototype: the values come from the holder and the document's dates
    const issuer = (rd && rd.issuer) || en(cat.usuallyIssuedBy).split(';')[0].trim(), hn = hashOf(d.code + (h.id || h.name || ''));
    const vt = Date.parse(d.valid), issued = Number.isNaN(vt) ? '' : (() => { const x = new Date(vt); x.setFullYear(x.getFullYear() - 1); return `${x.getDate()} ${MON[x.getMonth()]} ${x.getFullYear()}`; })();
    const valOf = (n) => {
      n = n.toLowerCase();
      if (/expiry|valid until|validity|end date|next exam|next inspection/.test(n)) return d.valid && d.valid !== '—' && !Number.isNaN(vt) ? d.valid : '';
      if (/issue date|date of issue|issued on|^date$/.test(n)) return issued;
      if (/(provider|insurer|issuer|certification body).*tax number/.test(n)) return '';
      if (/tax number|nipc|\bnif\b|vat/.test(n)) return h.nipc || '';
      if (/employer/.test(n)) return h.employer || h.name || '';
      if (/legal name|company name|policyholder|holder|insured|organi[sz]ation|supplier name|full name|worker name/.test(n)) return h.name || '';
      if (/issuer|issued by|insurer|certification body|authority|provider/.test(n)) return issuer;
      if (/address/.test(n)) return h.city || '';
      if (/(certificate|policy|licence|license|reference|registration|document|report) (no|number)|^number$|reference|access code/.test(n)) return `${d.code}/${(String(d.valid).match(/\d{4}/) || ['2026'])[0]}-${1000 + (hn % 9000)}`;
      return '';
    };
    const partOf = (n) => (/date|expir|valid|until|next/i.test(n) ? 'Validity' : /sign|representative|officer/i.test(n) ? 'Signatures' : /number|reference|code|nif|tax/i.test(n) ? 'Identification' : 'Particulars');
    // yours: every field; someone else's: only what they share with clients (a worker's personal data stays with them)
    const priv = !d.own && !!h.employer; // a person's papers, from someone else's company
    const src = priv ? [] : cat.fields && cat.fields.length ? cat.fields.filter((x) => d.own || x.visibleToClients !== false) : BASIC;
    const fields = !has ? [] : (rd ? rd.fields : src).map((x) => ({ name: x.name, type: x.type, value: rd ? x.value : valOf(x.name), conf: Math.min(99, cn + ([...x.name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 7) - 3) })).filter((x) => x.value);
    const pv = !has || !window.CMFiles || d.noFile ? null : { title: d.name, sub: `${h.name || ''} · ${file}`, noFile: true, spec: { title: d.name, file, holder: h.name || '', issuer, fields: d.noRead ? [] : fields.map((x, k) => ({ name: x.name, value: x.value, i: k })) } };
    // its fields' table; j: which document, when the drawer shows them all (its citations' ids)
    const table = (j) => { const id = (k) => (j == null ? k : `${j}-${k}`), at2 = (k) => (j == null ? k : `${j}:${k}`);
      return `<table class="cd-fields"><tbody>${fields.map((x, k) => `<tr><td><span class="n">${esc(x.name)}</span><span class="d">${esc(x.type || '')}</span></td><td>${esc(x.value)}<button type="button" class="esgq-src-btn" data-cite="${id(k)}" aria-expanded="false" aria-controls="cmdd-cite-${id(k)}">View citation</button></td><td>${confB(x.conf)}</td></tr>
      <tr class="cdd-cite-row" id="cmdd-cite-${id(k)}" hidden><td colspan="3"><figure class="esgq-src cdd-src"><figcaption><b>${esc(file)}</b><span>Page 1 &middot; ${partOf(x.name)}</span></figcaption><blockquote>&ldquo;${esc(x.name)}: <mark>${esc(x.value)}</mark>&rdquo;</blockquote>${d.noFile ? '' : `<button type="button" class="esgq-src-open" data-cite-show="${at2(k)}">Show on the page</button>`}</figure></td></tr>`).join('')}</tbody></table>`; };
    const privNote = has && !fields.length && !src.length ? `<p class="cdd-desc">ALMA checked it against the catalog. What&rsquo;s on it is personal data, so it stays with ${esc(h.employer || h.name || 'them')}: you see its status and dates.</p>` : '';
    return { d, cat, h, has, cn, file, issuer, fields, pv, table, privNote };
  };
  // all of one worker's (machine's, product's) documents at once, each with what ALMA read on it
  const drawAll = () => {
    const o = at.all, n = at.list.length, on = at.list.filter((d) => !NO_FILE.includes(d.status)).length;
    dq('t').textContent = o.title || '';
    dq('sub').innerHTML = o.sub || '';
    dq('bar').textContent = o.bar || '';
    dq('st').innerHTML = `<span class="co-badge ${on === n ? 'b-ok' : 'b-neu'}">${on} of ${n} on file</span>`;
    if (window.CMFiles) window.CMFiles.closePeek(dw);
    at.pvs = [];
    const drop = o.drop ? `<div class="co-drop co-drop-h cdd-drop" data-cmdd-drop role="button" tabindex="0" aria-label="${esc(o.drop.aria || 'Drop documents on ALMA, or press to browse')}">${o.drop.html}</div>` : '';
    const help = o.help ? `<div class="cdd-help">${o.help}</div>` : '';
    dq('body').innerHTML = drop + help + at.list.map((d0, j) => {
      const r = readOf(d0); at.pvs[j] = r.pv;
      const open = at.open.has(j), CHEV = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clip-rule="evenodd"/></svg>';
      const head = `<div class="cdd-all-h"><button type="button" class="cdd-all-n" data-cmdd-tog="${j}" aria-expanded="${open}" aria-controls="cmdd-all-${j}">${CHEV}<span>${esc(r.d.name)}</span></button><span class="cdd-all-b"><span class="cdd-all-bb">${r.d.tag || ''}${r.has ? confB(r.cn) : ''}</span>${r.pv ? `<button type="button" class="cdd-all-pv" data-cmdd-pv="${j}" aria-pressed="false"><span>Preview</span></button>` : '<span class="cdd-all-pv is-none" aria-hidden="true"><span>Preview</span></span>'}</span></div>`;
      const meta = `<p class="cdd-all-d">${[esc(r.d.code), r.d.requirement && esc(r.d.requirement), r.has ? `Expires ${esc(!r.d.valid || r.d.valid === '—' ? 'never' : r.d.valid)}` : ''].filter(Boolean).join(' &middot; ')}</p>`;
      const body = !r.has ? `<p class="cdd-all-miss">${r.d.status === 'na' ? 'Not applicable here.' : 'Not uploaded yet, so ALMA has nothing to read.'}</p>`
        : r.fields.length ? `<p class="cdd-all-f">${esc(r.file)}</p>${r.table(j)}` : r.privNote;
      return `<section class="cdd-card cdd-all${r.has ? '' : ' is-miss'}${open ? ' is-open' : ''}">${head}<div class="cdd-all-x" id="cmdd-all-${j}"${open ? '' : ' hidden'}>${meta}${body}<button type="button" class="cdd-all-one" data-cmdd-doc="${j}">Open this document, with its sharing</button></div></section>`;
    }).join('');
    dq('n').textContent = `${n} document${n === 1 ? '' : 's'}`;
    dw.querySelector('[data-step="-1"]').disabled = true;
    dw.querySelector('[data-step="1"]').disabled = true;
    dw.querySelector('.docd-nav').classList.add('is-all'); dw.classList.add('is-all');
    dq('body').scrollTop = 0;
  };
  const draw = () => {
    if (at.i < 0) { drawAll(); return; }
    dw.querySelector('.docd-nav').classList.remove('is-all'); dw.classList.remove('is-all');
    const { d, cat, h, has, cn, file, issuer, fields, pv, table, privNote } = readOf(at.list[at.i]);
    dq('t').textContent = d.name;
    dq('sub').innerHTML = [h.name && esc(h.name), esc(d.code), d.requirement && esc(d.requirement), d.tag].filter(Boolean).join(' &middot; ');
    dq('bar').textContent = d.bar || '';
    dq('st').innerHTML = has && !d.noRead ? confB(cn) : ''; // her confidence: part of what she read
    const fileHtml = !has ? `<div class="cmf-none">${DOCI}<h4>${d.status === 'na' ? 'Not applicable' : d.status === 'missing' || d.status === 'notuploaded' ? 'Missing: not uploaded yet' : 'Not on file yet'}</h4><p>${esc(d.note || 'ALMA has asked for it.')}</p></div>`
      : d.noFile ? `<div class="cmf-none">${DOCI}<h4>Its file isn&rsquo;t shared with you</h4><p>What ALMA read on it is: each value, with a citation from the page.</p></div>`
      : window.CMFiles && window.CMFiles.fileRow ? (d.download ? `<div class="cdd-file">${window.CMFiles.fileRow(file, d.noRead ? 'The file, as it was filed' : 'Simulated: the demo&rsquo;s documents have no files')}<button type="button" class="cdd-dl" data-cmdd-dl aria-label="Download ${esc(file)}">Download</button></div>`
        : window.CMFiles.fileRow(file, d.noRead ? 'The file, as it was filed' : 'Simulated: the demo&rsquo;s documents have no files')) : '';
    at.pv = pv;
    const read = d.noRead ? '' : fields.length ? `<section class="cdd-card"><h4 class="eyebrow">What ALMA read</h4>${table(null)}</section>`
      : privNote ? `<section class="cdd-card"><h4 class="eyebrow">What ALMA read</h4>${privNote}</section>` : '';
    if (window.CMFiles) window.CMFiles.closePeek(dw);
    const kv = (k, v) => (v ? `<div class="pd-kv"><dt>${k}</dt><dd>${v}</dd></div>` : '');
    const desc = en(cat.description) || d.desc || '', legal = cat.legalBasis || d.legal || '';
    const backAll = at.all ? `<button type="button" class="cdd-all-back" data-cmdd-all>${LEFT}All of ${esc(at.all.name || at.all.title || '')}&rsquo;s documents</button>` : '';
    dq('body').innerHTML = backAll + fileHtml + read
      + `<section class="cdd-card"><h4 class="eyebrow">This document</h4><dl class="pd-facts cdd-facts">${kv('Status', d.tag)}${kv('Expiry date', esc(!d.valid || d.valid === '—' ? 'Not on file' : d.valid))}${d.note && has ? kv('Note', esc(d.note)) : ''}${kv('Issued by', esc(issuer))}${kv('Section', esc(d.section || en(cat.section)))}</dl></section>`
      + (d.sharing ? (() => { const sh = d.sharing(); return `<section class="cdd-card"><h4 class="eyebrow">${esc(sh.title)}</h4><dl class="pd-facts cdd-facts">${sh.rows.map(([k, v]) => kv(esc(k), v)).join('')}</dl>${sh.open ? `<button type="button" class="btn btn-quiet btn-sm cdd-share-btn" data-cmdd-share>${esc(sh.btn || 'Manage sharing')}</button>` : ''}</section>`; })() : '')
      + (d.facts && d.facts.length ? `<section class="cdd-card"><h4 class="eyebrow">${esc(d.factsTitle || 'Where it applies')}</h4><dl class="pd-facts cdd-facts">${d.facts.map(([k, v]) => kv(esc(k), v)).join('')}</dl></section>` : '')
      + (desc || cat.renewal || legal ? `<section class="cdd-card"><h4 class="eyebrow">About this document</h4>${desc ? `<p class="cdd-desc">${esc(desc)}</p>` : ''}<dl class="pd-facts cdd-facts">${kv('Requirement', esc(d.requirement || ''))}${kv('Renewal', esc(cat.renewal || '—'))}${kv('Expiry', esc(cat.expiryRule || '—'))}${kv('Legal basis', esc(legal || '—'))}</dl></section>` : '')
      + (d.link ? `<p class="cdd-desc"><a class="co-link" href="${esc(d.link.href)}">${esc(d.link.text)}</a></p>` : '');
    dq('n').textContent = at.nav ? at.nav(at.i, at.list.length) : `${at.i + 1} of ${at.list.length}`;
    dw.querySelector('[data-step="-1"]').disabled = at.i === 0;
    dw.querySelector('[data-step="1"]').disabled = at.i === at.list.length - 1;
    dq('body').scrollTop = 0;
  };
  // the panel beside the drawer (as the file's preview, js/doc-files.js .cmf-peek): built afresh each time
  let side = null;
  const sideOf = () => {
    if (side) return side;
    side = document.createElement('div'); side.className = 'cmf-peek cmdd-side'; side.hidden = true;
    dw.appendChild(side);
    // Escape closes the panel first, the drawer after
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !side.hidden && side.classList.contains('is-open')) { e.stopImmediatePropagation(); e.stopPropagation(); sideClose(); } }, true);
    return side;
  };
  const sideOpen = (o) => {
    if (!dw) return;
    const el = sideOf(), was = el.classList.contains('is-open');
    if (window.CMFiles) window.CMFiles.closePeek(dw);
    el.innerHTML = `<aside class="docd-panel" role="dialog" aria-labelledby="cmdd-sd-t" tabindex="-1">
        <header class="docd-head"><span class="docd-ico" aria-hidden="true">${DOCI}</span><div class="docd-t"><h3 id="cmdd-sd-t">${esc(o.title || '')}</h3><p>${o.sub || ''}</p></div>
          <button type="button" class="dlg-x" data-sd-x aria-label="Close">${XS}</button></header>
        ${o.bar ? `<div class="docd-bar"><span>${o.bar}</span><span></span></div>` : ''}
        <div class="docd-body">${o.body || ''}</div>${o.foot ? `<footer class="docd-foot">${o.foot}</footer>` : ''}</aside>`;
    const aside = el.firstElementChild;
    aside.addEventListener('click', (e) => { if (e.target.closest('[data-sd-x]')) sideClose(); });
    if (o.wire) o.wire(aside);
    el.hidden = false; void el.offsetWidth; el.classList.add('is-open');
    setTimeout(() => aside.focus({ preventScroll: true }), was ? 0 : 320);
  };
  const sideClose = () => {
    if (!side || side.hidden) return;
    side.classList.remove('is-open');
    setTimeout(() => { if (!side.classList.contains('is-open')) side.hidden = true; }, 300);
    const b = dw.querySelector('[data-cmdd-share]'); if (b) b.focus({ preventScroll: true });
  };
  const XS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const open = (list, i = 0, opts = {}) => {
    if (!list || !list.length) return;
    if (!dw) build();
    const was = !!at;
    at = { list, i: opts.all && i < 0 ? -1 : Math.max(0, Math.min(i, list.length - 1)), nav: opts.nav, all: opts.all || null, open: new Set() };
    if (!was) back = document.activeElement;
    dw.hidden = false; document.documentElement.style.overflow = 'hidden'; draw();
    setTimeout(() => dw.classList.add('is-open'), 20); dw.querySelector('.docd-panel').focus();
  };
  const close = () => {
    if (!dw) return;
    if (window.CMFiles) window.CMFiles.closePeek(dw);
    sideClose();
    dw.classList.remove('is-open'); document.documentElement.style.overflow = '';
    setTimeout(() => { if (!at) dw.hidden = true; }, 280);
    if (back && back.isConnected) back.focus({ preventScroll: true });
    at = null;
  };
  return { open, close, isOpen: () => !!at, side: sideOpen, sideClose, redraw: () => { if (at) draw(); } };
})();
