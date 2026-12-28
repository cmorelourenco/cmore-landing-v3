/* Where Walmart places you on its supplier risk: for Megan Collins at Ozark Valley Dairy, one of Walmart's
   suppliers. On her company page, under Your compliance (after Walmart's corrective action plan, js/cap.js):
   the level (Low / Medium / High on Walmart's own scale), why, and what would lower it.
   It's the same reading as Rian's My suppliers (js/sup-risk.js), from what Walmart sees of the company:
   - how far behind the papers Walmart sees are (its consents, js/clients.js: Company & legal, Insurance,
     Food safety), from her own Documents (js/doc-model.js);
   - the health and safety statistics, once she accepts Walmart's request for her health and safety
     papers (the consent 'walmart-hs', js/co-profile.js): Walmart has them then.
   window.CM_SUP_RISK_VIEW: { read(), draw() }. */
window.CM_SUP_RISK_VIEW = (() => {
  if (document.documentElement.dataset.persona !== 'ozark' || !window.CM_SUP_RISK) return null;
  const R = window.CM_SUP_RISK;
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // what Walmart sees: the documents of the consents it has
  const SEEN = ['UN-01', 'UN-02', 'UN-03', 'UN-05', 'UN-27', 'UN-44', 'PD-12'];
  const accepted = () => { const P = window.CO_PROFILE; if (!P) return false; const c = (P.load().consents || []).find((x) => x.id === 'walmart-hs'); return !!c && c.state === 'accepted'; };
  const read = () => {
    const D = ((window.DOC_MODEL || {}).DOCS || []).filter((d) => SEEN.includes(d.code) && d.status !== 'archived');
    const by = new Map(D.map((d) => [d.code, d]));
    // a code on several products counts at its worst, as Walmart reads it
    D.forEach((d) => { const w = by.get(d.code); if (['missing', 'notuploaded', 'expired'].includes(d.status) && !['missing', 'notuploaded', 'expired'].includes(w.status)) by.set(d.code, d); });
    const u = [...by.values()];
    const k = { bad: u.filter((d) => ['missing', 'notuploaded', 'expired'].includes(d.status)).length, soon: u.filter((d) => ['expiring', 'processing'].includes(d.status)).length };
    const r = R.load(), has = accepted() ? { R19: true } : {};
    const v = R.rate({ id: 'ozark-valley-dairy', status: 'active', consents: [{ state: 'given' }] }, r, k, has);
    return v && Object.assign(v, { risk: r, k, has });
  };
  // a case in Megan's words: what Walmart has or hasn't got from her
  const nameOf = (id) => { const d = (window.CM_RISK_DOCS || []).find((x) => x.id === id); return d ? d.name : id; };
  const sh = (n) => (window.CM_RISK_SHORT ? window.CM_RISK_SHORT(n) : n);
  // a document's name in a sentence: lower case, its acronyms kept (GHG, VSME)
  const lower = (t) => t.split(' ').map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase())).join(' ');
  const doc = (id) => `your ${esc(lower(nameOf(id)))}`;
  const said = (c) => (c.field == null ? `you shared ${doc(c.doc)}` : `on ${doc(c.doc)}, &ldquo;${esc(sh(c.field))}&rdquo; ${c.is === 'ok' ? 'reads OK' : 'doesn&rsquo;t read OK'}`);
  const why = (v) => {
    if (!v.why) return 'You fit none of the cases Walmart counts as a risk';
    const miss = v.why.filter((c) => c.field == null && c.is === 'missing').map((c) => doc(c.doc)), rest = v.why.filter((c) => !(c.field == null && c.is === 'missing')).map(said);
    const m = miss.length === 1 ? `Walmart doesn&rsquo;t have ${miss[0]}` : miss.length === 2 ? `Walmart has neither ${miss[0]} nor ${miss[1]}` : miss.length ? `Walmart doesn&rsquo;t have ${miss.slice(0, -1).join(', ')} or ${miss[miss.length - 1]}` : '';
    const r = rest.join(', and ');
    return m && r ? `${m}, and ${r}` : m || r.charAt(0).toUpperCase() + r.slice(1);
  };
  const col = (c) => (window.CM_RISK_COLOR ? window.CM_RISK_COLOR(c) : c);

  const css = `
.srk { display: flex; align-items: flex-start; gap: 1rem; padding: 1.125rem 1.25rem; border: 1px solid var(--color-mid-beige); border-radius: 0.875rem; background: var(--color-surface); color: var(--color-ink); }
.srk[hidden] { display: none; }
.srk-v { flex: none; display: inline-flex; align-items: center; margin-top: 0.125rem; } /* the level, top right */
.srk-b { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.25rem; }
.srk-b b { font-size: 1rem; font-weight: 600; }
.srk-b p { margin: 0; font-size: 0.875rem; line-height: 1.5; color: var(--color-ink-muted); }
.srk-b p strong { font-weight: 600; color: var(--color-ink); }
.srk-r { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; align-items: center; margin-top: 0.625rem; }
.srk-r .link-btn { font-size: 0.875rem; }
.srk-home { margin-top: 1rem; }
@media (max-width: 40rem) { .srk { flex-direction: column-reverse; gap: 0.625rem; } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const html = (v) => {
    const r = v.risk, top = v.i === r.levels.length - 1, low = v.i === 0;
    // what would lower it: Walmart's request for the health and safety papers, while it waits
    const ask = !v.has.R19 && v.why && v.why.some((c) => c.doc === 'R19');
    const next = low ? (v.k.bad ? 'Walmart still sees papers of yours expired or missing: its corrective action plan asks you for them.' : 'Keep your papers in order and you stay there.')
      : ask ? 'Walmart asked to see your health and safety papers. <strong>Accept, and it has your statistics: that takes you off this level.</strong>'
      : 'Share what Walmart is missing, and keep the papers it sees up to date.';
    return `<section class="srk" role="region" aria-label="Walmart&rsquo;s supplier risk">
      <div class="srk-b"><b>Walmart places you on ${esc(v.level.label)} in its ${esc(r.name.toLowerCase())}${top ? ', its highest level' : low ? ', its lowest level' : ''}</b>
        <p>${why(v)}.${v.k.bad && !low ? ` It also sees ${v.k.bad === 1 ? 'one of your papers' : `${v.k.bad} of your papers`} expired or missing, which weighs on it.` : ''}</p>
        <p>${next}</p>
        <span class="srk-r">${ask ? '<a class="btn btn-primary btn-sm" href="#consents" data-srk-ask>Review Walmart&rsquo;s request</a>' : ''}<a class="link-btn" href="clients.html?id=walmart-inc">See what Walmart sees</a></span></div>
      <span class="srk-v"><span class="co-badge sp-risk-v rk-t-${col(v.level.color)}"><span class="sp-risk-dot rk-d-${col(v.level.color)}"></span>${esc(v.level.label)}</span></span>
    </section>`;
  };

  const draw = () => {
    const kHead = document.getElementById('co-k-head'), filled = document.getElementById('filled');
    if (!kHead || !filled || !filled.contains(kHead) || !/my-company\.html$/.test(location.pathname)) return;
    const v = read();
    let w = document.getElementById('srk-home');
    if (!w) { w = document.createElement('div'); w.id = 'srk-home'; w.className = 'srk-home'; (document.getElementById('cap-home') || kHead.parentElement).after(w); }
    w.innerHTML = v ? html(v) : ''; w.hidden = !v;
  };
  // to the request, on the company page's consents
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-srk-ask]'); if (!a) return; const t = document.querySelector('.co-last-sec'); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
  draw();
  // an answer to the request (js/co-profile.js, js/clients.js), or a document filed again, may move it
  ['cm-doc-updated', 'cm-clients', 'cm-profile', 'cm-consents'].forEach((ev) => document.addEventListener(ev, draw));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-answer]')) setTimeout(draw, 0); });
  return { read, draw };
})();
