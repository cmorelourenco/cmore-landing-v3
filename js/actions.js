/* My actions (actions.html): what a client asked you to do, who asked and by when. For Walmart's two
   suppliers only (AJ Lee at Carolina Knits, Megan Collins at Ozark Valley Dairy).
   The actions:
   - one per document Walmart's corrective action plan asks for (js/cap.js) that the company didn't have
     in order when it first saw it: renew one expired or about to expire, send one missing;
   - for Megan, what would lower Walmart's supplier risk (js/sup-risk.js, js/sup-risk-view.js): send her
     code of conduct, and share her health and safety statistics (by accepting Walmart's request for her
     health and safety papers, js/co-profile.js 'walmart-hs').
   Each has a status: Not started, until the user picks Ongoing or Not applicable from its ⋮ menu. Once
   what it asks for is done (the document filed and in order, or the papers shared), it's Pending
   approval: Walmart's to approve, and the menu is off. An action stays on the list once it was there.
   Opening one shows its documents in the drawer (js/doc-drawer.js), with ALMA above them: what's dropped
   there is read against every open action's documents (js/doc-upload.js 'codes:'), so one upload can
   settle this action, another, or several; the page then says which.
   Kept for the tab: 'cm-actions-<persona>' { st: { id: 'ongoing' | 'na' }, seen: { id: first status }, done: { id: day } }.
   window.CM_ACTIONS: { list(), byId(id), setState(id, state), open(id), upload(ids, files), share(), STATUS }. */
window.CM_ACTIONS = (() => {
  const persona = document.documentElement.dataset.persona;
  if (persona !== 'ajlee' && persona !== 'ozark') return null;
  const M = window.DOC_MODEL, C = window.CM_CAP, P = window.CO_PROFILE;
  if (!M || !C) return null;
  const KEY = 'cm-actions-' + persona, CLIENT = 'Walmart Inc.', CLIENT_ID = 'walmart-inc';
  const esc = (s) => String(s == null ? '' : s).replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = (s) => { const t = document.createElement('textarea'); t.innerHTML = String(s || ''); return t.value; };
  const load = () => { try { return Object.assign({ st: {}, seen: {}, done: {} }, JSON.parse(sessionStorage.getItem(KEY) || 'null') || {}); } catch (e) { return { st: {}, seen: {}, done: {} }; } };
  const keep = (s) => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const NEED = ['missing', 'notuploaded', 'expired', 'rejected', 'expiring'];
  const STATUS = { not: ['Not started', 'b-neu'], ongoing: ['Ongoing', 'b-info'], na: ['Not applicable', 'b-neu'], pending: ['Pending approval', 'b-pend'] };
  const docOf = (code) => M.DOCS.find((x) => x.code === code && !x.kind && x.status !== 'archived');
  const catName = (code) => { const d = ((window.DOC_CATALOG || {}).docs || []).find((x) => x.code === code); return d ? d.name.en : code === 'CO-COC' ? 'Code of Conduct' : code; };
  const nameOf = (code) => { const d = docOf(code); return plain(d ? d.name : catName(code)); };
  const statusOf = (code) => { const d = docOf(code); return d ? d.status : 'missing'; };
  // a document's name in a sentence: lower case, its acronyms kept (COI)
  const lower = (t) => t.split(' ').map((w) => (/^\(?[A-Z0-9]{2,}\)?$/.test(w) ? w : w.toLowerCase())).join(' ');
  const shared = () => { if (!P) return false; const c = (P.load().consents || []).find((x) => x.id === 'walmart-hs'); return !!c && c.state === 'accepted'; };
  const WB_ON = '2 Dec 2026';
  const addDays = (s, n) => { const d = C.parse(s) || new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };

  // what Walmart asks: its plan, and (Megan's) what lowers its risk
  const defs = () => {
    const plan = C.load(), out = [];
    (plan ? plan.docs : []).forEach((it) => out.push({ id: `cap-${it.code}`, from: 'plan', how: 'upload', codes: [it.code], due: C.dueOf(it, plan), sections: it.sections || [] }));
    if (persona === 'ozark' && window.CM_SUP_RISK) {
      const due = addDays(window.CM_SUP_RISK.load().on, 30);
      out.push({ id: 'risk-coc', from: 'risk', how: 'upload', codes: ['CO-COC'], due, sections: [], title: 'Send Walmart your code of conduct' });
      out.push({ id: 'risk-hs', from: 'risk', how: 'share', codes: ['UN-12', 'UN-11', 'UN-13'], due, sections: [], title: 'Share your health and safety statistics with Walmart' });
    }
    // and its whistleblowing channel: the documents that show one is in place (js/company-docs.js), asked on 2 Dec 2026
    [['CO-WBP', 14], ['CO-WBC', 30], ['CO-WBR', 60]].forEach(([code, days]) => out.push({ id: `wb-${code}`, from: 'channel', how: 'upload', codes: [code], due: addDays(WB_ON, days), sections: [] }));
    return out;
  };
  const needs = (d) => (d.how === 'share' ? !shared() : d.codes.some((c) => NEED.includes(statusOf(c))));
  const titleOf = (d, first) => {
    if (d.title) return d.title;
    if (d.from === 'channel') return nameOf(d.codes[0]);
    const n = lower(nameOf(d.codes[0]));
    return ['expired', 'rejected'].includes(first) ? `Renew your ${n}` : first === 'expiring' ? `Renew your ${n} before it runs out` : `Send your ${n}`;
  };
  const today = () => { const t = new Date(); return C.fmt(new Date(t.getFullYear(), t.getMonth(), t.getDate())); };
  const list = () => {
    const s = load(); let dirty = false;
    const out = defs().map((d) => {
      const need = needs(d);
      // on the list from the first time it needs doing (a plan document in order from the start isn't an action)
      if (!(d.id in s.seen)) { if (!need) return null; s.seen[d.id] = d.how === 'share' ? 'share' : statusOf(d.codes[0]); dirty = true; }
      if (!need && !s.done[d.id]) { s.done[d.id] = today(); dirty = true; }
      if (need && s.done[d.id]) { delete s.done[d.id]; dirty = true; }
      const status = need ? s.st[d.id] || 'not' : 'pending';
      return Object.assign({}, d, { title: titleOf(d, s.seen[d.id]), client: CLIENT, clientId: CLIENT_ID, status, doneOn: s.done[d.id] || '',
        source: d.from === 'plan' ? 'Corrective action plan' : d.from === 'channel' ? 'Whistleblowing channel' : 'Supplier risk', docs: d.codes.map((c) => ({ code: c, name: nameOf(c), status: statusOf(c) })) });
    }).filter(Boolean);
    if (dirty) keep(s);
    // by due date, the done ones last
    return out.sort((a, b) => (a.status === 'pending') - (b.status === 'pending') || a.due - b.due);
  };
  const byId = (id) => list().find((a) => a.id === id) || null;
  const setState = (id, state) => { const s = load(); if (state === 'not') delete s.st[id]; else s.st[id] = state; keep(s); document.dispatchEvent(new CustomEvent('cm-actions')); };

  const toast = (m) => { if (window.CMAlmaJob && window.CMAlmaJob.toast) window.CMAlmaJob.toast(m); };
  // ALMA: what's dropped is read against every open action's documents, so it can settle more than this one
  const upload = (ids, files) => {
    const before = list(), open = before.filter((a) => a.status !== 'pending' && a.how === 'upload');
    const first = open.filter((a) => ids.includes(a.id)), rest = open.filter((a) => !ids.includes(a.id));
    const codes = [...new Set(first.concat(rest).flatMap((a) => a.codes))];
    if (!codes.length || !window.CMUpload) return false;
    return window.CMUpload.open('codes:' + codes.join(','), { files,
      title: first.length === 1 ? esc(first[0].title) : 'Upload for your actions',
      lead: 'Drop the documents Walmart asks for. ALMA reads each one, checks which document it is and what it still misses, and files it: one file can settle this action, or others on your list too.',
      onSaved: () => {
        const now = list(), settled = now.filter((a) => a.status === 'pending' && before.some((b) => b.id === a.id && b.status !== 'pending'));
        if (settled.length) toast(settled.length === 1 ? `ALMA filed it: &ldquo;${esc(settled[0].title)}&rdquo; is now pending Walmart&rsquo;s approval.` : `ALMA filed them: ${settled.length} actions are now pending Walmart&rsquo;s approval.`);
        document.dispatchEvent(new CustomEvent('cm-actions'));
      } });
  };
  // the health and safety papers: accepting Walmart's request shares them (on the company page and in My clients too)
  const share = () => {
    if (!P) return;
    const pr = P.load(), c = pr.consents.find((x) => x.id === 'walmart-hs'); if (!c || c.state === 'accepted') return;
    const w = window.CM_CLIENTS && window.CM_CLIENTS.byId(CLIENT_ID), k = w && w.consents.find((x) => x.state === 'pending');
    if (k) window.CM_CLIENTS.setState(k.id, 'given'); // in My clients, and on the company page with it
    const q = P.load(), h = q.consents.find((x) => x.id === 'walmart-hs');
    if (h && h.state !== 'accepted') { h.state = 'accepted'; h.when = P.today(); P.save(q); }
    toast('Walmart can see your health and safety papers now. The action is pending its approval.');
    document.dispatchEvent(new CustomEvent('cm-actions'));
  };

  // ---- the drawer: an action's documents, with ALMA above them -----------------------------------
  const TAG = { valid: ['Valid', 'b-ok'], na: ['Not applicable', 'b-neu'], expiring: ['Expiring', 'b-pend'], processing: ['Being read', 'b-pend'], attention: ['Needs a look', 'b-pend'],
    missing: ['Missing', 'b-over'], notuploaded: ['Missing', 'b-over'], expired: ['Expired', 'b-over'], rejected: ['Rejected', 'b-over'] };
  const FIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z"/></svg>';
  const DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12 3 3m0 0 3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/></svg>';
  const ALMA = () => { const t = document.getElementById('ac-alma'); return t ? t.innerHTML : FIG; };
  const dueText = (a) => { const late = a.status !== 'pending' && a.due < new Date(new Date().toDateString()); return late ? 'Overdue' : `Due by ${C.fmt(a.due)}`; };
  const open = (id) => {
    const a = byId(id); if (!a || !window.CMDocDrawer) return;
    const yes = (v) => (v ? '<span class="co-badge b-ok">Yes</span>' : '<span class="co-badge b-neu">No</span>');
    const docs = a.codes.map((code) => {
      const d = docOf(code), st = d ? d.status : 'missing', t = TAG[st] || [st, 'b-neu'], miss = NEED.includes(st) && st !== 'expiring';
      return { _k: `company:${code}`, name: nameOf(code), code, own: true, status: st === 'notuploaded' ? 'missing' : st, tag: `<span class="co-badge ${t[1]}">${t[0]}</span>`,
        valid: d && d.valid && d.valid !== '—' ? d.valid : '', section: d ? d.section : '', requirement: d ? d.requirement : '',
        note: miss ? (st === 'expired' ? 'Expired. Drop the renewed one on ALMA above.' : 'Not on file yet. Drop it on ALMA above.') : '',
        bar: `${a.source}, from ${CLIENT}`, factsTitle: 'This action', facts: [['Asked by', esc(CLIENT)], ['Due', esc(dueText(a))], ['Status', esc(STATUS[a.status][0])]].concat(a.sections.length ? [['Must include', esc(a.sections.join(', '))]] : []),
        link: { href: `company-details.html?open=${encodeURIComponent(code)}`, text: 'Open it in Documents' },
        sharing: a.how === 'share' ? () => ({ title: `Sharing with ${CLIENT}`, rows: [['Walmart can see it', yes(shared())]], btn: shared() ? null : 'Share with Walmart', open: shared() ? null : () => { share(); window.CMDocDrawer.close(); } }) : null };
    });
    const done = a.status === 'pending';
    // the papers are on file, only not shared: ALMA says so, and pressing her shares them (accepts Walmart's request)
    const ask = !done && a.how === 'share' ? {
      aria: 'Share these papers with Walmart',
      html: `<span class="alma-media" aria-hidden="true">${ALMA()}</span><span class="co-drop-w"><span class="eyebrow">ALMA</span><span class="co-drop-t">They&rsquo;re all on file. Walmart just can&rsquo;t see them yet.</span><span class="co-muted co-drop-s">Walmart asked to see your health and safety papers for Distribution Center #7036. Share them and this action is done: it lowers your supplier risk too.</span><span class="co-drop-acts"><span class="btn btn-primary btn-sm">Share them with Walmart</span></span></span>`,
      go: () => { window.CMDocDrawer.close(); share(); } } : null;
    // a document the company writes itself, and may not have: ALMA's template (js/doc-templates.js)
    const T = window.CM_TEMPLATES, tpls = done || a.how !== 'upload' || !T ? [] : a.codes.filter((c) => { const d = docOf(c); return NEED.includes(d ? d.status : 'missing') && (T.has(c) || T.canAsk(c)); });
    const drop = done || a.how !== 'upload' ? ask : {
      aria: 'Drop the documents for this action on ALMA, or press to browse',
      html: `<span class="alma-media" aria-hidden="true">${ALMA()}</span><span class="co-drop-w"><span class="eyebrow">ALMA</span><span class="co-drop-t">Drop ${a.codes.length === 1 ? `your ${esc(lower(nameOf(a.codes[0])))}` : 'the documents'} on me.</span><span class="co-muted co-drop-s">I read each file, check it&rsquo;s the one Walmart asks for and what it still misses, and file it. If it settles another of your actions too, I&rsquo;ll say so.</span></span>`,
      go: (files) => { window.CMDocDrawer.close(); upload([a.id], files); } };
    // ALMA's template, in a box of its own under the drop zone (the drop zone only takes files)
    const co = (() => { try { const p = P && P.load(); return (p && (p.trading || p.name)) || 'your company'; } catch (e) { return 'your company'; } })();
    const help = tpls.map((c) => {
      const d = docOf(c), st = d ? d.status : 'missing', n = esc(lower(nameOf(c))), renew = ['expired', 'expiring', 'rejected'].includes(st);
      // the company writes it: a template. Someone else issues it: the request to send them
      if (T.has(c)) return `<div class="ac-help"><span class="ac-help-ic" aria-hidden="true">${DOC}</span><span class="ac-help-w"><b>${renew ? `Need a new ${n}?` : `No ${n} yet?`}</b><span>Start from ALMA&rsquo;s template, made out to ${esc(co)}. Fill it in, sign it, then drop it in the box above.</span></span><button type="button" class="btn btn-quiet btn-sm" data-ac-tpl="${esc(c)}" data-ac-id="${esc(a.id)}">Download template</button></div>`;
      return `<div class="ac-help"><span class="ac-help-ic" aria-hidden="true">${DOC}</span><span class="ac-help-w"><b>${renew ? `Need a new ${n}?` : `No ${n} yet?`}</b><span>It comes from ${esc(T.who(c))}. ALMA has drafted the request for you, with what Walmart needs on it. Send it, then drop what they send back in the box above.</span></span><button type="button" class="btn btn-quiet btn-sm" data-ac-req="${esc(c)}" data-ac-id="${esc(a.id)}">Download request</button></div>`;
    }).join('');
    const sub = [esc(`Asked by ${CLIENT}`), esc(dueText(a)), esc(STATUS[a.status][0])].join(' &middot; ');
    window.CMDocDrawer.open(docs, -1, { nav: (i, n) => `${esc(a.title)} · ${i + 1} of ${n}`, all: { title: esc(a.title), name: esc(a.title), sub, bar: done ? `Done on ${esc(a.doneOn)}. ${esc(CLIENT)} has it to approve.` : `${esc(a.source)}, from ${esc(CLIENT)}`, drop, help } });
  };

  // ALMA's template button, under the drop zone in an action's drawer
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ac-tpl],[data-ac-req]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const a = byId(b.dataset.acId), T = window.CM_TEMPLATES, o = { sections: a ? a.sections : [], client: CLIENT };
    if (T) { if (b.dataset.acTpl) T.download(b.dataset.acTpl, o); else T.request(b.dataset.acReq, o); }
  }, true);

  return { list, byId, setState, open, upload, share, STATUS, dueText, lower, nameOf };
})();

// ---- the page --------------------------------------------------------------------------------------
(() => {
  const box = document.getElementById('ac-body'); if (!box) return;
  const A = window.CM_ACTIONS;
  if (!A) { location.replace('my-company.html?filled'); return; }
  const esc = (s) => String(s == null ? '' : s).replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const DOTS = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="10" cy="16" r="1.6"/></svg>';
  const TICK = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clip-rule="evenodd"/></svg>';
  const css = `
.ac-tbl { min-width: 48rem; }
.ac-tbl th:nth-child(2) { width: 10rem; } .ac-tbl th:nth-child(3) { width: 13rem; } .ac-tbl th:nth-child(4) { width: 14rem; }
.ac-tbl td:nth-child(3) { white-space: nowrap; }
.ac-tbl td { vertical-align: middle; }
.ac-tbl tbody tr.ac-row { cursor: pointer; }
.ac-tbl tbody tr.ac-row:hover { background: color-mix(in oklab, var(--color-light-beige) 60%, transparent); }
.ac-tbl tbody tr.ac-row:focus-visible { outline: 2px solid var(--color-graphite); outline-offset: -2px; }
.ac-t { display: block; font-weight: 600; color: var(--color-ink); }
.ac-s { display: block; margin-top: 0.125rem; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.ac-cl { color: inherit; text-decoration: underline; text-decoration-color: var(--color-line); text-underline-offset: 0.2em; }
.ac-cl:hover { text-decoration-color: var(--color-coral); }
.ac-late { font-weight: 600; color: var(--color-critical); }
.ac-st { display: flex; align-items: center; justify-content: flex-end; gap: 0.625rem; }
.ac-st .cd-up[disabled] { opacity: 0.4; cursor: not-allowed; }
.ac-st .cd-up[disabled]:hover { border-color: var(--color-line); background: var(--color-surface, #fff); }
.co-badge.b-info { background: var(--tag-blue-bg); color: var(--tag-blue-fg); }
.ac-sum { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0 0 1rem; }
.ac-none { padding: 2.5rem 0.75rem; text-align: center; color: var(--color-ink-subtle); }
.ac-wb-h { margin: 3rem 0 1rem; }
.cd-kmenu .cd-km-i .ac-tick { margin-left: auto; color: var(--color-ink); }
.cd-kmenu .cd-km-i:not(.is-on) .ac-tick { visibility: hidden; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // two tables: what Walmart asked (its plan, its supplier risk), and its whistleblowing channel's documents
  const sum = (L) => { const n = (s) => L.filter((a) => a.status === s).length;
    return `<div class="ac-sum">${n('not') ? `<span class="co-badge b-over">${n('not')} not started</span>` : ''}${n('ongoing') ? `<span class="co-badge b-info">${n('ongoing')} ongoing</span>` : ''}${n('pending') ? `<span class="co-badge b-pend">${n('pending')} pending approval</span>` : ''}${n('na') ? `<span class="co-badge b-neu">${n('na')} not applicable</span>` : ''}</div>`; };
  const table = (L, key, first, none, wb) => `
      <div class="co-card co-tbl-card">
        <table class="co-tbl ac-tbl" data-paged="${key}">
          <thead><tr><th>${first}</th><th>Client</th><th>Due date</th><th>Status</th></tr></thead>
          <tbody>${L.length ? L.map((a) => {
            const late = a.status !== 'pending' && a.due < new Date(new Date().toDateString()), s = A.STATUS[a.status], lock = a.status === 'pending';
            const sub = wb ? '' : `${esc(a.source)}${a.docs.length > 1 ? ` &middot; ${a.docs.length} documents` : ''}${a.sections.length ? ` &middot; With ${esc(a.sections.join(', '))}` : ''}`;
            return `<tr class="ac-row" data-ac="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.title)}: open ${wb ? 'it' : 'its documents'}">
              <td><span class="ac-t">${esc(a.title)}</span>${sub ? `<span class="ac-s">${sub}</span>` : ''}</td>
              <td><a class="ac-cl" href="clients.html?id=${esc(a.clientId)}">${esc(a.client)}</a></td>
              <td>${late ? '<span class="ac-late">Overdue</span>' : esc(window.CM_CAP.fmt(a.due))}${lock && a.doneOn ? `<span class="ac-s">Done ${esc(a.doneOn)}</span>` : ''}</td>
              <td><div class="ac-st"><span class="co-badge ${s[1]}">${s[0]}</span><button type="button" class="cd-up cd-kebab" data-kmenu="${esc(a.id)}" aria-haspopup="menu" aria-expanded="false" ${lock ? 'disabled title="Waiting on Walmart&rsquo;s approval"' : 'title="Change status"'} aria-label="Change the status of ${esc(a.title)}">${DOTS}</button></div></td></tr>`;
          }).join('') : `<tr><td class="ac-none" colspan="4">${none}</td></tr>`}</tbody>
        </table>
      </div>`;
  const draw = () => {
    const all = A.list(), L = all.filter((a) => a.from !== 'channel'), W = all.filter((a) => a.from === 'channel');
    box.innerHTML = sum(L) + table(L, 'actions', 'Action', 'Nothing to do. When a client asks you for something, it lands here.')
      + `<div class="co-sec-head co-sec-head-stack ac-wb-h"><h2 class="co-h-l">Whistleblowing channel</h2><p class="co-muted">What Walmart asks to see of your whistleblowing channel: how anyone can report a concern safely, and what you do with the reports.</p></div>`
      + sum(W) + table(W, 'whistleblowing', 'Document name', 'Nothing to send. Walmart has everything it asked for on your whistleblowing channel.', true);
    if (window.CMTablePager && window.CMTablePager.refresh) window.CMTablePager.refresh();
  };

  // the status menu: Not started, Ongoing, Not applicable
  const menu = (() => {
    let m = null, btn = null, cur = null;
    const close = (back) => { if (!m || m.hidden) return; m.hidden = true; if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('is-on'); if (back && btn.isConnected) btn.focus({ preventScroll: true }); } btn = null; };
    const build = () => {
      m = document.createElement('div'); m.className = 'cd-kmenu'; m.setAttribute('role', 'menu'); m.hidden = true; document.body.appendChild(m);
      m.addEventListener('click', (e) => { const it = e.target.closest('[data-k]'); if (!it) return; const id = cur; close(true); A.setState(id, it.dataset.k); });
      m.addEventListener('keydown', (e) => {
        const its = [...m.querySelectorAll('.cd-km-i')], i = its.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length].focus(); }
        else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close(true); }
      });
      document.addEventListener('click', (e) => { if (!m.hidden && !m.contains(e.target) && !e.target.closest('[data-kmenu]')) close(); });
      addEventListener('scroll', () => close(), { passive: true, capture: true });
      addEventListener('resize', () => close());
    };
    const toggle = (b) => {
      if (!m) build();
      if (btn === b && !m.hidden) { close(true); return; }
      close(); btn = b; cur = b.dataset.kmenu;
      const a = A.byId(cur); if (!a) return;
      m.innerHTML = ['not', 'ongoing', 'na'].map((k) => `<button type="button" class="cd-km-i${a.status === k ? ' is-on' : ''}" role="menuitemradio" aria-checked="${a.status === k}" data-k="${k}">${A.STATUS[k][0]}<span class="ac-tick">${TICK}</span></button>`).join('');
      m.setAttribute('aria-label', b.getAttribute('aria-label')); m.hidden = false;
      b.setAttribute('aria-expanded', 'true'); b.classList.add('is-on');
      const r = b.getBoundingClientRect(), h = m.offsetHeight, up = r.bottom + 6 + h > innerHeight - 8 && r.top - 6 - h > 8;
      m.style.top = `${up ? r.top - 6 - h : r.bottom + 6}px`; m.style.left = `${Math.max(8, r.right - m.offsetWidth)}px`;
      (m.querySelector('.is-on') || m.querySelector('.cd-km-i')).focus({ preventScroll: true });
    };
    return { toggle };
  })();

  box.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kmenu]'); if (k) { e.stopPropagation(); if (!k.disabled) menu.toggle(k); return; }
    if (e.target.closest('a')) return;
    const r = e.target.closest('[data-ac]'); if (r) A.open(r.dataset.ac);
  });
  box.addEventListener('keydown', (e) => { const r = e.target.closest('tr[data-ac]'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); A.open(r.dataset.ac); } });
  ['cm-actions', 'cm-doc-updated', 'cm-clients'].forEach((ev) => document.addEventListener(ev, draw));
  draw();
  // ?open=<id>: straight to one (from ALMA, or the company page)
  const q = new URLSearchParams(location.search).get('open'); if (q && A.byId(q)) A.open(q);
})();
