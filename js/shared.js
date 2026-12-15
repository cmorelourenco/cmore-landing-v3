/* What a company shares by link (shared.html): someone with no account (VexCivil, register.html) opens a
   link CCER Construções sent from a project's Share (js/project.js, By email). It shows CCER's valid
   documents on that one project: its workers', machines' and materials', nothing expired, missing or
   expiring. What the link lets them do is what CCER chose when it shared (localStorage cm-share-link):
   view each document (its file), download it, see what ALMA read on it with her citations, each on its
   own and, since the link has them, file by file (files: { key: '101' }); a file with none isn't shown.
   With none of view or ALMA's reading, a document only downloads. */
(() => {
  const PJ = window.CMProjects, DM = window.DOC_MODEL, head = document.getElementById('shl-head'), body = document.getElementById('shl-body');
  if (!PJ || !DM || !head || !body) return;
  const p = PJ.all().find((x) => x.id === PJ.GUEST_ID); if (!p) return;
  const BY = PJ.GUEST_BY, TO = 'VexCivil';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };
  const nb = (t) => String(t).replace(/-/g, '‑');
  const slug = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  document.title = `${p.name} · Shared by ${BY} · C-MORE`;

  // what the link lets them do, as CCER shared it (a link sent before there was a choice: view and download)
  let can = { view: true, dl: true, cite: false };
  try { const v = (JSON.parse(localStorage.getItem('cm-share-link') || '{}') || {})[p.id]; if (v) can = { view: !!v.view, dl: !!v.dl, cite: !!v.cite, on: v.on, files: v.files || null, sups: v.sups || [] }; } catch (e) {}
  // a file's own: as chosen for it (a link from before files: what the link allows, for every one)
  const canOf = (key) => { if (!can.files) return { view: can.view, dl: can.dl, cite: can.cite }; const f = can.files[key] || ''; return { view: f[0] === '1', dl: f[1] === '1', cite: f[2] === '1' }; };

  // CCER's on the project: its workers, machines and materials (as on its project page), each one's valid documents
  const team = PJ.teamOf(p);
  const AREAS = [
    { key: 'workers', title: 'Workers', one: 'Worker', list: team.workers || [], names: DM.WORKERS },
    { key: 'equipment', title: 'Equipment', one: 'Machine', list: team.equipment || [], names: DM.EQUIPMENT },
    { key: 'products', title: 'Materials', one: 'Material', list: team.products || [], names: DM.PRODUCTS },
  ];
  const rowsOf = (A) => A.list.filter((x) => !x.off && A.names[x.i]).flatMap((x) => {
    const [n, sub] = A.names[x.i], who = plain(n), whoSub = plain(sub || '');
    return DM.DOCS.filter((d) => d.kind === A.key && d.roster).flatMap((d) => d.roster.filter((r) => r.i === x.i && r.status === 'valid')
      .map((r) => ({ key: `${A.key}:${x.i}:${d.code}`, code: d.code, name: plain(d.name), section: plain(d.section || ''), exp: r.exp && r.exp !== '—' ? r.exp : '', who, whoSub, kind: A.key })));
  });
  AREAS.forEach((A) => { A.rows = rowsOf(A); });
  // CCER's own company documents that the project asks for (its Company ones, in Documents required): the valid ones
  const RQ = window.CMProjectReq, CAT = Object.fromEntries(((window.DOC_CATALOG || {}).docs || []).map((d) => [d.code, d]));
  const COMP = { key: 'company', title: 'Company', one: 'Company', list: [{}], names: [] };
  COMP.rows = (RQ ? RQ.reqOf(p) : []).filter((c) => CAT[c] && CAT[c].category === 'company').flatMap((c) => {
    const d = DM.DOCS.find((x) => x.area === 'company' && !x.kind && x.code === c);
    const ok = d && (d.status === 'valid' || (DM.RANK[d.status] === 0 && !['na', 'notuploaded', 'notrequested'].includes(d.status)));
    return ok ? [{ key: `company:${c}`, code: c, name: plain(d.name), section: plain(d.section || ''), exp: d.valid && d.valid !== '—' ? d.valid : '', who: BY, whoSub: 'The supplier', kind: 'company' }] : [];
  });
  AREAS.unshift(COMP);
  // CCER's suppliers on the project, as the link keeps them: each one's valid documents in the categories
  // CCER shared (its company documents, all its workers', machines', materials'), with what each allows
  const SUP_OF = { company: 'Company', workers: 'Worker', equipment: 'Machine', materials: 'Material' };
  const SUPS = { key: 'sups', title: 'Suppliers', one: 'Supplier', list: [], names: [] };
  SUPS.rows = (can.sups || []).flatMap((x) => (x.cats || []).flatMap((c) => (c.docs || []).map((d) => ({ key: `sup:${x.id}:${c.k}`, code: d.code, name: d.name, section: d.section || '', exp: d.exp || '',
    who: x.name, whoSub: d.item ? `${SUP_OF[c.k]}: ${d.item}` : c.k === 'company' ? 'The company' : c.l, kind: 'sup', supKind: c.k, item: d.item || '' }))));
  if (SUPS.rows.length) AREAS.push(SUPS);
  // only what was shared: each file with what it allows, those with nothing left out
  AREAS.forEach((A) => { A.rows = A.rows.map((r) => Object.assign(r, { can: canOf(r.key) })).filter((r) => r.can.view || r.can.dl || r.can.cite); A.rows.forEach((r) => { r.opens = r.can.view || r.can.cite; }); });
  const ROWS = AREAS.flatMap((A) => A.rows), any = (k) => ROWS.some((r) => r.can[k]);
  const mixed = ROWS.some((r) => ['view', 'dl', 'cite'].some((k) => r.can[k] !== ROWS[0].can[k]));


  const total = AREAS.reduce((a, A) => a + A.rows.length, 0);

  // ---- a copy to download: one page saying what the document is (the demo's documents have no files) ----
  const pdf = (d) => {
    const tx = (t) => String(t).replace(/[‐-―−]/g, '-').replace(/[‘’]/g, "'").replace(/ /g, ' ').split('')
      .map((c) => { const n = c.charCodeAt(0); return n === 40 || n === 41 || n === 92 ? '\\' + c : n >= 32 && n < 127 ? c : n < 256 ? '\\' + n.toString(8).padStart(3, '0') : '?'; }).join('');
    const L = [[18, d.name], [11, d.code], [11, `For: ${d.who}${d.whoSub ? ` (${d.whoSub})` : ''}`], [11, `Supplier: ${BY}`], [11, `Valid until: ${d.exp || 'No expiry'}`], [11, `Project: ${p.name} (${p.id})`],
      [9, `Shared by ${BY} on C-MORE. C-MORE prototype: a stand-in for the file on record.`]];
    let y = 780; const txt = L.map(([sz, t], k) => { y -= k ? (sz > 11 ? 30 : 22) : 0; return `BT /F1 ${sz} Tf 56 ${y} Td (${tx(t)}) Tj ET`; }).join('\n');
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
      `<< /Length ${txt.length} >>\nstream\n${txt}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
    let out = '%PDF-1.4\n'; const at = objs.map((o, k) => { const n = out.length; out += `${k + 1} 0 obj\n${o}\nendobj\n`; return n; });
    const xref = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([out], { type: 'application/pdf' });
  };
  const download = (d) => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(pdf(d)), download: `${slug(d.name)}-${slug(d.who)}.pdf` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  // ---- the head: the project, who shared it and what the link lets them do ----
  const fact = (t, v, sm) => `<div><dt>${t}</dt><dd>${v}${sm ? `<small>${sm}</small>` : ''}</dd></div>`;
  const CAN = [any('view') && 'view them', any('dl') && 'download them', any('cite') && 'see what ALMA read on each, with her citations'].filter(Boolean);
  const said = CAN.length > 1 ? `${CAN.slice(0, -1).join(', ')} and ${CAN[CAN.length - 1]}` : CAN[0] || 'see them';
  head.innerHTML = `<span class="eyebrow">Shared with you by ${esc(nb(BY))}</span>
    <div class="pjh-id"><h1 class="co-name">${esc(p.name)}</h1></div>
    <dl class="pjh-facts">
      ${fact('Project ID', esc(p.id))}
      ${fact('Client', esc(nb(p.forClient || p.client)))}
      ${fact('Region', esc(p.region))}
      ${fact('Dates', p.start ? esc(p.start) : '&mdash;', p.deadline ? `to ${esc(p.deadline)}` : 'No end date set')}
      ${fact('Supplier', esc(nb(BY)), 'Its company, workers, equipment and materials')}
      ${fact('Shared with', esc(TO), can.on ? `On ${esc(can.on)}` : 'By a link, no account')}
    </dl>`;

  // ---- the documents: one table for each of workers, equipment and materials ----
  const DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>';
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"/><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>';
  const table = (A) => `<section class="shl-sec" aria-labelledby="shl-h-${A.key}">
      <div class="co-sec-head co-sec-head-stack"><h2 class="co-h-l" id="shl-h-${A.key}">${A.title}</h2><p class="co-muted">${A === SUPS ? `${A.rows.length} valid document${A.rows.length === 1 ? '' : 's'} of ${new Set(A.rows.map((r) => r.who)).size === 1 ? `${esc(nb(A.rows[0].who))}, a supplier` : `${new Set(A.rows.map((r) => r.who)).size} suppliers`} of ${esc(nb(BY))} on this project.` : A === COMP ? (A.rows.length ? `${A.rows.length} valid document${A.rows.length === 1 ? '' : 's'} the project asks of ${esc(nb(BY))} itself.` : 'Nothing valid shared here yet.') : A.rows.length ? `${A.rows.length} valid document${A.rows.length === 1 ? '' : 's'}, for ${new Set(A.rows.map((r) => r.who)).size} ${A.title === 'Equipment' ? 'machine' : A.one.toLowerCase()}${new Set(A.rows.map((r) => r.who)).size === 1 ? '' : 's'}.` : `Nothing valid shared here yet.`}</p></div>
      <div class="co-card co-tbl-card"><table class="co-tbl shl-tbl" data-shl="${A.key}"><thead><tr><th style="width:38%">Document</th><th style="width:28%">${A.one}</th><th style="width:16%">Expiration date</th><th style="width:18%" class="r"><span class="sr">Actions</span></th></tr></thead><tbody>
      ${A.rows.length ? A.rows.map((d, k) => `<tr${d.opens ? ` class="is-link" tabindex="0" role="button" data-shl-open="${A.key}:${k}" aria-label="Open ${esc(d.name)}, ${esc(d.who)}"` : ''}><td><span class="n">${esc(d.name)}</span><span class="d">${esc(d.section)}</span></td><td><span class="n">${esc(d.who)}</span><span class="d">${esc(d.whoSub)}</span></td><td>${d.exp ? esc(d.exp) : '<span class="co-subtle">No expiry</span>'}</td>
        <td class="r"><span class="shl-acts">${d.opens ? `<button type="button" class="link-btn" data-shl-open="${A.key}:${k}">${d.can.view ? 'View' : 'ALMA&rsquo;s reading'}</button>` : ''}${d.can.dl ? `<button type="button" class="shl-dl" data-shl-dl="${A.key}:${k}" title="Download" aria-label="Download ${esc(d.name)}, ${esc(d.who)}">${DL}</button>` : ''}</span></td></tr>`).join('')
        : `<tr><td colspan="4" class="co-tbl-empty"><b>Nothing here.</b>${esc(nb(BY))} shares no ${A.title.toLowerCase()} documents on this project with you.</td></tr>`}</tbody></table></div></section>`;
  body.innerHTML = `<p class="pjp-note shl-note">${EYE}<span><b>${esc(nb(BY))} shared its valid documents on ${esc(p.name)} with you.</b> ${total} in all, for the company itself and its workers, equipment and materials${SUPS.rows.length ? ', and its suppliers' : ''}. ${mixed ? `${esc(nb(BY))} chose for each one what you can do: ${CAN.length > 1 ? `${CAN.slice(0, -1).join(', ')} or ${CAN[CAN.length - 1]}` : CAN[0] || 'see them'}, as each row shows` : `With this link you can ${said}`}. No account needed.</span></p>
    ${AREAS.map(table).join('')}`;

  // ---- a document: in the drawer, as the link allows (its file, what ALMA read, Download) ----
  const OF = (key) => AREAS.find((A) => A.key === key);
  // own: what ALMA read on it, all of it: CCER chose to share her reading (a worker's included)
  const drawerDoc = (d) => ({ name: d.name, code: d.code, own: true, status: 'valid', tag: '<span class="co-badge b-ok">Valid</span>', valid: d.exp, section: d.section,
    holder: Object.assign({ name: d.item || d.who, id: `${p.id}:${d.kind}:${d.who}:${d.item}` }, d.kind === 'workers' || d.supKind === 'workers' ? { employer: d.kind === 'sup' ? d.who : BY } : {}), bar: `Shared with you by ${nb(BY)}`, factsTitle: 'On this project',
    facts: [['Project', esc(p.name)]].concat(d.kind === 'sup' ? [['Supplier', esc(nb(d.who))]].concat(d.item ? [[SUP_OF[d.supKind], esc(d.item)]] : []) : d.kind === 'company' ? [['Asked for', `By ${esc(nb(p.forClient || p.client))}`]] : [[d.kind === 'workers' ? 'Worker' : d.kind === 'equipment' ? 'Machine' : 'Material', esc(d.who)]], d.kind === 'sup' ? [] : [['Supplier', esc(nb(BY))]]),
    noFile: !d.can.view, noRead: !d.can.cite, download: d.can.dl ? () => download(d) : null });
  const open = (ref) => {
    const [key, k] = ref.split(':'), A = OF(key); if (!A || !window.CMDocDrawer || !(A.rows[+k] || {}).opens) return;
    const tb = body.querySelector(`[data-shl="${key}"] tbody`), shown = [...tb.querySelectorAll('tr[data-shl-open]')].filter((r) => !r.hidden && !r.classList.contains('pg-x'));
    const idx = shown.map((r) => +r.dataset.shlOpen.split(':')[1]);
    const list = idx.map((j) => drawerDoc(A.rows[j]));
    window.CMDocDrawer.open(list, Math.max(0, idx.indexOf(+k)), { nav: (i, n) => `${i + 1} of ${n}` });
  };
  body.addEventListener('click', (e) => {
    const dl = e.target.closest('[data-shl-dl]'); if (dl) { const [key, k] = dl.dataset.shlDl.split(':'); download(OF(key).rows[+k]); return; }
    const o = e.target.closest('[data-shl-open]'); if (o) open(o.dataset.shlOpen);
  });
  body.addEventListener('keydown', (e) => { const r = e.target.closest('tr[data-shl-open]'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(r.dataset.shlOpen); } });

})();

/* The side menu (shared.html): an account's places, locked. Without an account only this project opens;
   any other place asks them to create one (a free C-MORE account, register.html). Leave ends the visit. */
(() => {
  // no account to sign out of: the demo login goes, then the start page (or sign-up, to create one)
  const leave = (to) => {
    ['cm-person', 'cm-photo', 'cm-done', 'cm-company'].forEach((k) => { try { sessionStorage.removeItem(k); } catch (err) {} });
    ['cm-last-person', 'cm-last-company'].forEach((k) => { try { localStorage.removeItem(k); } catch (err) {} });
    location.href = to;
  };
  const out = document.querySelector('[data-shl-leave]');
  if (out) out.addEventListener('click', (e) => { e.preventDefault(); leave('index.html'); });

  const sn = document.getElementById('sn'); if (!sn) return;
  const root = document.documentElement, collapseBtn = document.getElementById('sn-collapse');
  const toggle = document.getElementById('sn-toggle'), scrim = document.getElementById('sn-scrim');
  let closed = false;
  try { closed = localStorage.getItem('cm-sn-closed') === '1'; } catch (e) {}
  const narrow = () => innerWidth < 104.5 * 16; // the open menu fits beside the page's column from here up
  let over = false;
  const mode = () => {
    const m = innerWidth <= 640 ? 'drawer' : narrow() ? (over ? 'full' : 'rail') : closed ? 'rail' : 'full';
    root.dataset.sn = m; root.classList.toggle('sn-over', m === 'full' && narrow());
    const open = m === 'full';
    collapseBtn.setAttribute('aria-expanded', String(open));
    collapseBtn.setAttribute('aria-label', open ? 'Collapse menu' : 'Expand menu');
    collapseBtn.title = open ? 'Collapse menu' : 'Expand menu';
    scrim.hidden = !(m === 'drawer' && sn.classList.contains('is-open'));
  };
  collapseBtn.addEventListener('click', () => { if (narrow()) { over = !over; mode(); return; } closed = !closed; try { localStorage.setItem('cm-sn-closed', closed ? '1' : '0'); } catch (e) {} mode(); });
  const drawer = (open) => { sn.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', String(open)); mode(); };
  toggle.addEventListener('click', () => drawer(!sn.classList.contains('is-open')));
  scrim.addEventListener('click', () => drawer(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !(dlg && !dlg.hidden)) drawer(false); });
  addEventListener('resize', mode);
  document.addEventListener('click', (e) => { if (over && !sn.contains(e.target) && !(dlg && dlg.contains(e.target))) { over = false; mode(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && over && !(dlg && !dlg.hidden)) { over = false; mode(); } });
  mode();

  // a locked place: the same centred dialog as the rest (Cancel, and the way in)
  let dlg = null, back = null;
  const shut = () => { dlg.hidden = true; root.classList.remove('dlg-open'); if (back && back.isConnected) back.focus(); };
  const ask = (place) => {
    if (!dlg) {
      dlg = document.createElement('div'); dlg.className = 'dlg'; dlg.hidden = true;
      dlg.innerHTML = `<div class="dlg-scrim" data-shl-dx></div><div class="dlg-card" role="dialog" aria-modal="true" aria-labelledby="shl-dlg-t" aria-describedby="shl-dlg-p">
        <button type="button" class="dlg-x" data-shl-dx aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <div class="dlg-head"><h2 id="shl-dlg-t"></h2><p id="shl-dlg-p"></p></div>
        <div class="dlg-foot is-center"><span class="dlg-btns"><button type="button" class="btn btn-quiet" data-shl-dx>Cancel</button><button type="button" class="btn btn-primary" data-shl-join>Create account</button></span></div></div>`;
      document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-shl-join]')) { leave('register.html'); return; }
        if (e.target.closest('[data-shl-dx]')) shut();
      });
      dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } });
    }
    dlg.querySelector('#shl-dlg-t').textContent = `Create an account to use ${place}`;
    dlg.querySelector('#shl-dlg-p').textContent = 'Without an account you can only see the project shared with you. A free C-MORE account opens the rest: your own documents, projects and suppliers.';
    back = document.activeElement; dlg.hidden = false; root.classList.add('dlg-open');
    dlg.querySelector('[data-shl-join]').focus();
  };
  sn.querySelectorAll('.sn-item').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const key = a.dataset.sn;
    if (key === 'here') { drawer(false); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (key === 'leave') { leave('index.html'); return; }
    if (key === 'locked') { drawer(false); ask(a.title); }
  }));
})();
