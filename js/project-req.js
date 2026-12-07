/* The documents a project asks of its suppliers: picked when it's started (new-project.html, step 2)
   and changed from inside it (project.html, Documents required). Every area (company, workers,
   equipment, products & materials, and the project's own: contract, site declaration, safety, insurance), split by its catalog sections, with the documents that apply in
   the project's country; what the law asks for (mandatory, or when it applies) ticked to begin with.
   The list drives the project's matrices and every status in it (js/project.js).
   window.CMProjectReq: AREAS, catalog(country), defaults(country), reqOf(project), save(id, codes),
   picker(element, { country, selected, onChange, id, mem }) -> { get() } (id: the project's, for the PJ-03 template upload; mem: an object to keep it in instead, for a new project): with a row of presets (sets of documents saved by
   name, 'cm-pj-presets…', to pick on the next project instead of ticking them again).
   Kept for the tab, per company ('cm-pj-req…'); a project started here keeps its own in its record. */
(() => {
  const C = window.DOC_CATALOG; if (!C || !C.docs) return;
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fold = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const en = (x) => (x && typeof x === 'object' ? x.en : x) || '';
  const AREAS = [['company', 'Company'], ['workers', 'Workers'], ['equipment', 'Equipment'], ['products', 'Products &amp; materials'], ['project', 'Project']];
  const REQ = { mandatory: 'Required by law', if_applicable: 'Required when it applies', optional: 'Optional', on_request: 'On request' };
  const LEVEL = { company: 'For the company', all_workers: 'For all their workers', per_worker: 'For each worker', per_equipment: 'For each machine', per_product: 'For each product or material', project: 'For this project' };
  const EU = ['Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Czech Republic', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Ireland', 'Italy', 'Latvia', 'Lithuania',
    'Luxembourg', 'Malta', 'Netherlands', 'Poland', 'Portugal', 'Romania', 'Slovakia', 'Slovenia', 'Spain', 'Sweden'];
  const CODE = { Portugal: 'PT', 'United States': 'US', 'United States of America': 'US', Kenya: 'KE', Spain: 'ES', France: 'FR' };
  // what applies where the project is: its country's own documents, and its region's (EU, US)
  const applies = (d, country) => {
    const cc = CODE[country] || '', region = country === 'United States' || cc === 'US' ? 'US' : EU.includes(country) ? 'EU' : '';
    if (d.countries && d.countries.length && !d.countries.includes(cc)) return false;
    if (region && d.scope && d.scope.length && !d.scope.includes(region)) return false;
    return true;
  };
  // a worker's own papers, which the upload files itself and the catalog doesn't list (js/worker-docs.js
  // CM_WORKER_DOCS): their identity document, driving licence and criminal record
  const W = window.CM_WORKER_DOCS || {};
  const T = (t) => ({ en: t, pt: t });
  const EXTRA = [['ID', 'Identity', 'mandatory'], ['DRV', 'Driving', 'optional'], ['CRM', 'Criminal record', 'optional']].filter(([c]) => W[c])
    .map(([code, sec, req]) => ({ code, category: 'workers', level: 'per_worker', requirement: req, section: T(sec), name: T(W[code].name) }));
  // what each supplier gives for this project in particular, whatever the country (the safety plan's
  // adherence is the EU's rule, and good practice elsewhere; the insurance naming the client mostly the US's)
  const PROJECT = [['PJ-01', 'Contract', 'Subcontract Agreement', 'Contrato de subempreitada'],
    ['PJ-02', 'On site', 'Site Activity Declaration', 'Declara\u00e7\u00e3o de atividade, calendariza\u00e7\u00e3o e respons\u00e1vel em obra'],
    ['PJ-03', 'Safety', 'Safety Plan Adherence Declaration', 'Ades\u00e3o ao Plano de Seguran\u00e7a e Sa\u00fade'],
    ['PJ-04', 'Safety', 'Risk Assessment and Method Statement (RAMS)', 'Avalia\u00e7\u00e3o de riscos e m\u00e9todo de trabalho da obra'],
    ['PJ-06', 'Insurance', 'Project Insurance Certificate', 'Seguro que nomeia o cliente ou a obra']]
    .map(([code, sec, en, pt]) => ({ code, category: 'project', level: 'project', requirement: 'if_applicable', section: T(sec), name: { en, pt } }));
  // and, with them, the project's papers for each worker, whatever the country: the client's induction on site
  // and the PPE handed out for it. Asked of new projects (fresh): the demo's own were started without them
  const PER_W = [['PW-01', 'On site', 'Site Induction Record', 'Registo de acolhimento', 'Usually done by the client, for each worker'],
    ['PW-02', 'Safety', 'Site PPE Delivery Record', 'Registo de entrega de EPI da obra', 'When the client asks for PPE specific to the site']]
    .map(([code, sec, en, pt, desc]) => ({ code, category: 'project', level: 'per_worker', requirement: 'if_applicable', fresh: true, section: T(sec), name: { en, pt }, description: T(desc) }));
  EXTRA.push(...PROJECT, ...PER_W);
  const ALL = EXTRA.slice(0, 1).concat(C.docs, EXTRA.slice(1));
  const cache = {};
  const catalog = (country = 'Portugal') => {
    if (cache[country]) return cache[country];
    const docs = ALL.filter((d) => AREAS.some(([a]) => a === d.category) && applies(d, country));
    return (cache[country] = AREAS.map(([a, label]) => {
      const list = docs.filter((d) => d.category === a), secs = [];
      list.forEach((d) => { const s = en(d.section) || 'Other'; let g = secs.find((x) => x.name === s); if (!g) secs.push(g = { name: s, docs: [] }); g.docs.push(d); });
      return { area: a, label, sections: secs, docs: list };
    }));
  };
  // (old: for a project started before the fresh ones were asked, as the demo's own)
  const defaults = (country, old) => catalog(country).flatMap((a) => a.docs.filter((d) => (d.requirement === 'mandatory' || d.requirement === 'if_applicable') && !(old && d.fresh)).map((d) => d.code));

  // what a project asks for: changed from inside it, else what it was started with, else the law's
  const persona = document.documentElement.dataset.persona;
  const KEY = 'cm-pj-req' + ({ beatriz: '-beatriz', walmart: '-walmart', ajlee: '-ajlee' }[persona] || '');
  const saved = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  // (all: the reference project, FC-2026-100, asks for every document there is; every: the supplier
  // reference project, ME-2026-150, too, without making anything valid)
  const everything = (country) => catalog(country).flatMap((a) => a.docs.map((d) => d.code));
  const reqOf = (p) => { const s = saved()[p.id]; return s || p.req || (p.all || p.every ? everything(p.country || 'Portugal') : defaults(p.country || 'Portugal', true)); };
  const save = (id, codes) => { const s = saved(); s[id] = codes; try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  // presets: sets of documents saved by name, to pick on the next project instead of ticking them again
  // (per company, as the rest: [{ name, codes }])
  const PKEY = KEY.replace('cm-pj-req', 'cm-pj-presets');
  const presets = () => { try { const l = JSON.parse(sessionStorage.getItem(PKEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const putPresets = (l) => { try { sessionStorage.setItem(PKEY, JSON.stringify(l)); } catch (e) {} };

  const css = document.createElement('style');
  css.textContent = `
.prq-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; margin: 0 0 1rem; }
.prq-seg { display: inline-flex; flex-wrap: wrap; gap: 0.25rem; padding: 0.25rem; background: var(--color-light-beige); border-radius: 9999px; }
.prq-seg button { display: inline-flex; align-items: center; gap: 0.375rem; height: 2rem; padding: 0 0.875rem; border: 0; border-radius: 9999px; background: none; font: inherit; font-size: 0.8125rem; font-weight: 500; color: var(--color-ink-subtle); cursor: pointer; }
.prq-seg button:hover { color: var(--color-ink); }
.prq-seg button[aria-selected="true"] { background: var(--color-surface); color: var(--color-ink); box-shadow: 0 1px 3px rgba(52, 52, 52, .12); }
.prq-seg button span { font-size: 0.75rem; color: var(--color-ink-subtle); font-variant-numeric: tabular-nums; }
.prq-search { margin: 0 0 1rem; }
.prq-q { display: block; width: 100%; max-width: 20rem; height: 2.5rem; padding: 0 0.875rem; border: 1px solid var(--color-line); border-radius: 0.625rem; background: var(--color-surface); font: inherit; font-size: 0.875rem; color: var(--color-ink); }
.prq-q:focus { outline: 2px solid var(--color-graphite); outline-offset: 0; border-color: transparent; }
.prq-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; margin: 0 0 0.875rem; font-size: 0.875rem; color: var(--color-ink-subtle); }
.prq-bar b { color: var(--color-ink); font-weight: 600; }
.prq-bar .prq-acts { display: flex; gap: 1rem; }
.prq-sec + .prq-sec { margin-top: 2rem; }
.prq-sec[hidden], .prq-tbl tr[hidden] { display: none; }
.prq-sec-h { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin: 0 0 0.75rem; }
.prq-sec-h label { display: inline-flex; align-items: center; gap: 0.625rem; cursor: pointer; }
.prq-sec-h .eyebrow { margin: 0; }
.prq-sec-h span { font-size: 0.8125rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
.prq-tbl { table-layout: fixed; width: 100%; min-width: 0 !important; }
.prq .co-tbl-card { overflow-x: visible; }
.prq-tbl td { font-size: 0.8125rem; color: var(--color-ink-subtle); }
.prq-doc { display: flex; align-items: flex-start; gap: 0.75rem; cursor: pointer; text-align: left; }
.prq-doc .t { min-width: 0; }
.prq-doc .n { display: block; font-size: 0.875rem; font-weight: 500; color: var(--color-ink); line-height: 1.35; }
.prq-doc .d { display: block; font-size: 0.75rem; color: var(--color-ink-subtle); }
/* the boxes as on the other pickers (js/cap-new.js .nr-fl): graphite, not the browser's blue */
.prq input[type="checkbox"] { flex: none; width: 1.0625rem; height: 1.0625rem; margin: 0.0625rem 0 0; accent-color: var(--color-graphite); cursor: pointer; }
.prq-sec-h input[type="checkbox"] { margin: 0; }
.prq-dlg .btn.is-danger { background: var(--color-critical) !important; border-color: var(--color-critical) !important; color: #fff !important; }
.prq-pre { display: flex; flex-wrap: wrap; align-items: center; gap: 0.625rem 0.75rem; margin: 0 0 1rem; padding: 0.875rem 1rem; border: 1px solid var(--color-line); border-radius: 0.875rem; background: var(--color-surface); }
.prq-pre > label { font-size: 0.875rem; font-weight: 600; color: var(--color-ink); }
.prq-pre select, .prq-pre input { height: 2.375rem; padding: 0 0.75rem; border: 1px solid var(--color-line); border-radius: 0.625rem; background: var(--color-surface); font: inherit; font-size: 0.875rem; color: var(--color-ink); }
.prq-pre select { min-width: 14rem; max-width: 100%; padding-right: 2.25rem; cursor: pointer; appearance: none; -webkit-appearance: none;
  background: var(--color-surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236e6e6a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 0.75rem center / 0.875rem; }
.prq-pre select:hover { border-color: var(--color-sand-400); }
.prq-pre input { flex: 1 1 14rem; max-width: 20rem; }
.prq-pre input:focus { outline: 2px solid var(--color-graphite); outline-offset: 0; border-color: transparent; }
.prq-pre select:focus { outline: none; }
.prq-pre select:focus-visible { outline: 2px solid var(--color-graphite); outline-offset: 1px; }
.prq-pre .prq-pre-acts { display: inline-flex; align-items: center; gap: 0.75rem; margin-left: auto; }
.prq-pre .prq-pre-msg { flex-basis: 100%; margin: 0; font-size: 0.8125rem; color: var(--color-ink-subtle); }
.prq-tpl.d { display: block; margin: 0.375rem 0 0 1.8125rem; font-size: 0.75rem; color: var(--color-ink-subtle); }
.prq-req-tpl { display: inline-flex; flex-direction: column; align-items: flex-end; gap: 0.5rem; }
.prq-tpl.d b { font-weight: 500; color: var(--color-ink); }
.prq-tpl-b { display: inline-flex; align-items: center; gap: 0.3125rem; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--color-line); border-radius: 0.5rem; background: var(--color-surface); font: inherit; font-size: 0.8125rem; font-weight: 500; color: var(--color-ink); white-space: nowrap; cursor: pointer; }
.prq-tpl-b:hover { border-color: var(--color-ink-subtle); background: var(--color-off-white); }
.prq-tpl-b svg { width: 0.9375rem; height: 0.9375rem; color: var(--color-ink-subtle); }
.prq-none { padding: 2rem 1rem; text-align: center; font-size: 0.875rem; color: var(--color-ink-subtle); }
`;
  document.head.appendChild(css);

  // the picker: an area at a time, its sections as cards, a box to tick per document and per section
  // ---- deleting a preset: a word first (the same dialog as removing people in js/team.js) ----------------
  let delDlg = null, delGo = null, delBack = null;
  const delShut = () => { delDlg.hidden = true; document.documentElement.classList.remove('dlg-open'); delGo = null; if (delBack && delBack.isConnected) delBack.focus(); };
  const askDel = (name, n, go) => {
    if (!delDlg) {
      delDlg = document.createElement('div');
      delDlg.className = 'dlg prq-dlg'; delDlg.hidden = true;
      delDlg.innerHTML = `<div class="dlg-scrim" data-prq-dx></div><div class="dlg-card" role="alertdialog" aria-modal="true" aria-labelledby="prq-dlg-t" aria-describedby="prq-dlg-p">
        <button type="button" class="dlg-x" data-prq-dx aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <div class="dlg-head"><h2 id="prq-dlg-t"></h2><p id="prq-dlg-p"></p></div>
        <div class="dlg-foot is-center"><span class="dlg-btns"><button type="button" class="btn btn-quiet" data-prq-dx>Cancel</button><button type="button" class="btn btn-primary is-danger" data-prq-dgo>Delete preset</button></span></div></div>`;
      document.body.appendChild(delDlg);
      delDlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-prq-dgo]')) { const f = delGo; delShut(); if (f) f(); return; }
        if (e.target.closest('[data-prq-dx]')) delShut();
      });
      delDlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); delShut(); } });
    }
    delGo = go; delBack = document.activeElement;
    delDlg.querySelector('#prq-dlg-t').textContent = `Delete the preset “${name}”?`;
    delDlg.querySelector('#prq-dlg-p').textContent = `You won’t be able to pick its ${n} document${n === 1 ? '' : 's'} on your next projects any more. The documents ticked on this project stay as they are. This can’t be undone.`;
    delDlg.hidden = false; document.documentElement.classList.add('dlg-open');
    setTimeout(() => delDlg.querySelector('.btn[data-prq-dx]').focus(), 30);
  };
  // ---- the safety plan adherence declaration (PJ-03) is the owner's own form: they upload their template
  // here, and their suppliers download it from the project, sign it and give it back on ALMA. Kept per
  // project (sessionStorage cm-pj-tpl: { <project id>: { name, at } }); the file itself in js/doc-files.js
  // ('pjtpl:<project id>'). Prototype: nothing is sent to the suppliers.
  const TPL = 'PJ-03', TKEY = KEY.replace('cm-pj-req', 'cm-pj-tpl');
  const tpls = () => { try { return JSON.parse(sessionStorage.getItem(TKEY) || '{}') || {}; } catch (e) { return {}; } };
  const tplOf = (pid, mem) => (mem ? mem.tpl || null : (pid && tpls()[pid]) || null);
  const tplSave = (pid, file, mem) => {
    if (mem) { mem.tpl = { name: file.name, at: Date.now() }; return; }
    const t = tpls(); t[pid] = { name: file.name, at: Date.now() };
    try { sessionStorage.setItem(TKEY, JSON.stringify(t)); } catch (e) {}
    if (window.CMFiles) window.CMFiles.put('pjtpl:' + pid, file);
  };
  const UP_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"/></svg>';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const tplNote = (t) => { const d = t && new Date(t.at); return `<span class="prq-tpl d">${t ? `Your template: <b>${esc(t.name)}</b> &middot; uploaded ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : 'Your own form: upload your template. Your suppliers download it, sign it and give it back.'}</span>`; };
  const tplBtn = (t) => `<button type="button" class="prq-tpl-b" data-prq-tpl>${UP_I}<span>${t ? 'Replace template' : 'Upload template'}</span></button>`;
  const picker = (el, o) => {
    const cat = catalog(o.country), on = new Set(o.selected || defaults(o.country));
    let area = cat[0].area, q = '';
    const all = cat.flatMap((a) => a.docs.map((d) => d.code));
    [...on].forEach((c) => { if (!all.includes(c)) on.delete(c); });
    const nIn = (docs) => docs.filter((d) => on.has(d.code)).length;
    // the preset row: which saved preset the ticks match (if any), Save as preset, Delete
    let naming = false, msg = '';
    const inCat = (codes) => codes.filter((c) => all.includes(c));
    // which preset the ticks are: the one last saved or picked, if they still match it, else the first that does
    let cur = '';
    const same = (x) => { const c = inCat(x.codes); return c.length === on.size && c.every((y) => on.has(y)); };
    const matchOf = () => { const l = presets(), k = l.findIndex((x) => x.name === cur && same(x)); return k >= 0 ? k : l.findIndex(same); };
    const preRow = () => {
      const l = presets(), m = matchOf();
      if (naming) {
        return `<div class="prq-pre" data-prq-pre-row><label for="prq-pre-n">Preset name</label><input id="prq-pre-n" type="text" maxlength="60" placeholder="e.g. Hospital works" value="${esc(m >= 0 ? l[m].name : '')}" data-prq-pre-name>
          <span class="prq-pre-acts"><button type="button" class="btn btn-primary btn-sm" data-prq-pre-ok>Save preset</button><button type="button" class="link-btn" data-prq-pre-no>Cancel</button></span>
          <p class="prq-pre-msg">Saves the ${on.size} document${on.size === 1 ? '' : 's'} ticked now. A name you already use updates that preset.</p></div>`;
      }
      return `<div class="prq-pre" data-prq-pre-row><label for="prq-pre-s">Preset</label>${l.length ? `<select id="prq-pre-s" data-prq-pre>${m < 0 ? `<option value="" selected>${on.size ? 'Your own selection' : 'Choose a preset'}</option>` : ''}${l.map((x, k) => `<option value="${k}"${k === m ? ' selected' : ''}>${esc(x.name)} (${inCat(x.codes).length})</option>`).join('')}</select>` : '<span class="co-muted" style="font-size:0.875rem">None saved yet</span>'}
        <span class="prq-pre-acts">${m >= 0 ? '<button type="button" class="link-btn" data-prq-pre-del>Delete preset</button>' : ''}<button type="button" class="btn btn-quiet btn-sm" data-prq-pre-save>Save as preset</button></span>
        <p class="prq-pre-msg">${msg || (l.length ? 'Pick one to tick its documents, then change any you like.' : 'Save the documents you tick as a preset, to pick them on your next projects instead of ticking them again.')}</p></div>`;
    };
    const paintPre = (focus) => { const r = el.querySelector('[data-prq-pre-row]'); if (!r) return; r.outerHTML = preRow(); if (focus) { const b = el.querySelector(focus); if (b) { b.focus({ preventScroll: true }); if (b.select) b.select(); } } };
    const paint = (focus) => {
      const A = cat.find((a) => a.area === area);
      el.innerHTML = `<div class="prq">
        <div class="prq-top"><div class="prq-seg" role="tablist" aria-label="Areas">${cat.map((a) => `<button type="button" role="tab" aria-selected="${a.area === area}" data-prq-area="${a.area}">${a.label} <span>${nIn(a.docs)} of ${a.docs.length}</span></button>`).join('')}</div></div>
        ${preRow()}
        <div class="prq-search"><input class="prq-q" type="search" placeholder="Search documents" aria-label="Search documents" value="${esc(q)}" data-prq-q></div>
        <div class="prq-bar"><span><b>${on.size}</b> of ${all.length} documents asked for &middot; ${nIn(A.docs)} of ${A.docs.length} in ${A.label}</span><span class="prq-acts"><button type="button" class="link-btn" data-prq-every>Select all in ${A.label}</button><button type="button" class="link-btn" data-prq-clear>Clear ${A.label}</button><button type="button" class="link-btn" data-prq-law>Only what the law asks</button></span></div>
        ${A.docs.length ? A.sections.map((s, k) => `<div class="prq-sec" data-prq-s="${k}"><div class="co-sub-head prq-sec-h"><label><input type="checkbox" data-prq-sec="${k}" aria-label="All of ${esc(s.name)}"><h3 class="eyebrow">${esc(s.name)}</h3></label><span class="co-muted" data-prq-n="${k}"></span></div>
          <div class="co-card co-tbl-card"><table class="co-tbl prq-tbl" data-paged="prq-${A.area}-${k}"><thead><tr><th>Document name</th><th style="width:25%">For</th><th style="width:25%">Requirement</th></tr></thead><tbody>${s.docs.map((d) => `<tr data-text="${esc(fold(en(d.name) + ' ' + d.code + ' ' + s.name))}"><td><label class="prq-doc"><input type="checkbox" data-prq-doc="${esc(d.code)}"${on.has(d.code) ? ' checked' : ''}><span class="t"><span class="n">${esc(en(d.name))}</span><span class="d">${esc(d.code)}</span></span></label>${d.code === TPL && (o.id || o.mem) ? tplNote(tplOf(o.id, o.mem)) : ''}</td><td>${LEVEL[d.level] || ''}</td><td>${d.code === TPL && (o.id || o.mem) ? `<span class="prq-req-tpl">${REQ[d.requirement] || ''}${tplBtn(tplOf(o.id, o.mem))}</span>` : REQ[d.requirement] || ''}</td></tr>`).join('')}</tbody></table></div></div>`).join('')
          : `<p class="prq-none">No ${A.label.toLowerCase()} documents apply in ${esc(o.country)}.</p>`}</div>`;
      sync(); filter();
      if (focus) { const b = el.querySelector(focus); if (b) b.focus({ preventScroll: true }); }
    };
    // each section's box: ticked, empty or in between, and how many of its documents
    const sync = () => {
      const A = cat.find((a) => a.area === area);
      A.sections.forEach((s, k) => {
        const n = nIn(s.docs), box = el.querySelector(`[data-prq-sec="${k}"]`), lab = el.querySelector(`[data-prq-n="${k}"]`);
        if (box) { box.checked = n === s.docs.length; box.indeterminate = n > 0 && n < s.docs.length; }
        if (lab) lab.textContent = `${n} of ${s.docs.length}`;
      });
      const bar = el.querySelector('.prq-bar > span'); if (bar) bar.innerHTML = `<b>${on.size}</b> of ${all.length} documents asked for &middot; ${nIn(A.docs)} of ${A.docs.length} in ${A.label}`;
      el.querySelectorAll('[data-prq-area]').forEach((b) => { const a = cat.find((x) => x.area === b.dataset.prqArea); b.querySelector('span').textContent = `${nIn(a.docs)} of ${a.docs.length}`; });
      if (!naming) { msg = ''; paintPre(); }
      if (o.onChange) o.onChange([...on]);
    };
    const filter = () => {
      const t = fold(q.trim());
      el.querySelectorAll('.prq-sec').forEach((s) => { let any = false; s.querySelectorAll('tbody tr').forEach((tr) => { tr.hidden = !!t && !tr.dataset.text.includes(t); any = any || !tr.hidden; }); s.hidden = !any; });
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-prq-tpl]')) {
        const inp = Object.assign(document.createElement('input'), { type: 'file', accept: '.pdf,.doc,.docx,application/pdf' });
        inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; if (!f) return; tplSave(o.id, f, o.mem); paint('[data-prq-tpl]'); });
        inp.click(); return;
      }
      if (e.target.closest('[data-prq-pre-save]')) { naming = true; paintPre('[data-prq-pre-name]'); return; }
      if (e.target.closest('[data-prq-pre-no]')) { naming = false; paintPre(); return; }
      if (e.target.closest('[data-prq-pre-ok]')) { savePre(); return; }
      if (e.target.closest('[data-prq-pre-del]')) {
        const l = presets(), m = matchOf(); if (m < 0) return; const n = l[m].name;
        // a word first: a preset can't be brought back once deleted
        askDel(n, inCat(l[m].codes).length, () => {
          const l2 = presets(), k = l2.findIndex((x) => x.name === n); if (k < 0) return; l2.splice(k, 1); putPresets(l2);
          msg = `&ldquo;${esc(n)}&rdquo; is deleted. The documents ticked stay as they are.`; paintPre('[data-prq-pre-save]');
        });
        return;
      }
      const a = e.target.closest('[data-prq-area]'); if (a) { area = a.dataset.prqArea; paint(`[data-prq-area="${area}"]`); return; }
      const A = cat.find((x) => x.area === area);
      if (e.target.closest('[data-prq-every]')) { A.docs.forEach((d) => on.add(d.code)); paint('[data-prq-every]'); return; }
      if (e.target.closest('[data-prq-clear]')) { A.docs.forEach((d) => on.delete(d.code)); paint('[data-prq-clear]'); return; }
      if (e.target.closest('[data-prq-law]')) { on.clear(); defaults(o.country).forEach((c) => on.add(c)); paint('[data-prq-law]'); }
    });
    // a click anywhere on a document's row ticks it
    el.addEventListener('click', (e) => { const tr = e.target.closest('.prq-tbl tbody tr'); if (!tr || e.target.closest('label, input, button')) return; const b = tr.querySelector('[data-prq-doc]'); if (b) { b.checked = !b.checked; b.dispatchEvent(new Event('change', { bubbles: true })); } });
    // key: saved from the keyboard (Enter), so the focus moves on to the presets; with the mouse, it stays put
    const savePre = (key) => {
      const inp = el.querySelector('[data-prq-pre-name]'), name = inp ? inp.value.trim().replace(/\s+/g, ' ') : '';
      if (!name) { if (inp) { inp.focus(); inp.setAttribute('aria-invalid', 'true'); inp.placeholder = 'Give it a name'; } return; }
      const l = presets(), k = l.findIndex((x) => x.name.toLowerCase() === name.toLowerCase()), item = { name, codes: [...on] };
      if (k >= 0) l[k] = item; else l.push(item);
      putPresets(l); naming = false; cur = name;
      msg = `&ldquo;${esc(name)}&rdquo; is ${k >= 0 ? 'updated' : 'saved'}. Pick it on your next project to tick the same ${on.size} document${on.size === 1 ? '' : 's'}.`;
      paintPre(key ? '[data-prq-pre]' : null);
    };
    el.addEventListener('keydown', (e) => {
      if (!e.target.matches('[data-prq-pre-name]')) return;
      if (e.key === 'Enter') { e.preventDefault(); savePre(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); naming = false; paintPre('[data-prq-pre-save]'); }
    });
    el.addEventListener('change', (e) => {
      const pr = e.target.closest('[data-prq-pre]');
      if (pr) { const x = presets()[+pr.value]; if (!x) return; cur = x.name; on.clear(); inCat(x.codes).forEach((c) => on.add(c)); paint('[data-prq-pre]'); return; }
      const d = e.target.closest('[data-prq-doc]');
      if (d) { if (d.checked) on.add(d.dataset.prqDoc); else on.delete(d.dataset.prqDoc); sync(); return; }
      const s = e.target.closest('[data-prq-sec]');
      if (s) {
        const sec = cat.find((x) => x.area === area).sections[+s.dataset.prqSec];
        sec.docs.forEach((x) => { if (s.checked) on.add(x.code); else on.delete(x.code); const b = el.querySelector(`[data-prq-doc="${x.code}"]`); if (b) b.checked = s.checked; });
        sync();
      }
    });
    el.addEventListener('input', (e) => { if (e.target.matches('[data-prq-q]')) { q = e.target.value; filter(); } });
    paint();
    return { get: () => [...on] };
  };

  // ---- a supplier's own papers for a client's project (the Project ones above): what ALMA filed --------
  // (js/doc-upload.js 'pj:<project id>', from the project's page). Per project and per company.
  // What ALMA reads each by: the names it goes by, and whether it runs out (only the insurance does).
  const PJ_READ = {
    'PJ-01': { titles: 'Contrato de subempreitada; Subempreitada; Subcontract agreement; Subcontract; Contrato', expiryRule: 'No expiry', by: 'client' },
    'PJ-02': { titles: 'Declaração de atividade; Calendarização; Responsável em obra; Site activity declaration; Activity declaration', expiryRule: 'No expiry', by: 'self' },
    'PJ-03': { titles: 'Adesão ao PSS; Declaração de adesão; Plano de segurança e saúde; Safety plan adherence; PSS', expiryRule: 'No expiry', by: 'self' },
    'PJ-04': { titles: 'RAMS; Avaliação de riscos; Método de trabalho; Risk assessment; Method statement', expiryRule: 'No expiry', by: 'self' },
    'PJ-06': { titles: 'Seguro; Apólice; Certificado de seguro; Insurance certificate; Certificate of insurance; COI; Policy', renewal: '1 year', by: 'insurer' },
  };
  const SKEY = (pid) => KEY.replace('cm-pj-req', 'cm-pj-supdocs') + '-' + pid;
  const supSaved = (pid) => { try { return JSON.parse(sessionStorage.getItem(SKEY(pid)) || '{}') || {}; } catch (e) { return {}; } };
  const supSave = (pid, code, rec) => { const s = supSaved(pid); s[code] = rec; try { sessionStorage.setItem(SKEY(pid), JSON.stringify(s)); } catch (e) {} };
  // the ones this project asks of its suppliers, as each stands for yours: on file (what ALMA read) or missing
  const supDocs = (p) => {
    const codes = reqOf(p), s = supSaved(p.id);
    return PROJECT.filter((d) => codes.includes(d.code)).map((d) => Object.assign({ code: d.code, name: en(d.name), section: en(d.section), read: PJ_READ[d.code] || {}, status: 'missing', issued: '—', valid: '—', ref: '', by: '' }, s[d.code] || {}));
  };

  // ---- the owner's own papers for their project: the four every works has, wherever it is ----------------
  // (filed by ALMA the same way, js/doc-upload.js 'pj:<id>' on your own project). Kept per project.
  const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt3 = (d) => `${d.getDate()} ${MON3[d.getMonth()]} ${d.getFullYear()}`;
  const OWN = [
    { code: 'PJ-CC', name: 'Construction Contract', section: 'Contract', exp: 'Until the works end', read: { titles: 'Contrato de empreitada; Empreitada; Construction contract; Contract; Contrato', expiryRule: 'No expiry', by: 'client' },
      desc: 'The contract for the works between you and your client. Every project has one.' },
    { code: 'PJ-SH', name: 'Site Handover Record', section: 'Contract', exp: 'No expiry', read: { titles: 'Auto de consignação; Consignação; Site handover record; Handover; Notice to proceed; Acta de comprobación del replanteo; Replanteo', expiryRule: 'No expiry', by: 'client' },
      desc: 'The record of the day the site is handed over and the works may start. The auto de consignação in Portugal, the Notice to Proceed in the US and the UK, the acta de comprobación del replanteo in Spain. Above all on public works.' },
    { code: 'PJ-BP', name: 'Building Permit', section: 'Licensing', read: { titles: 'Alvará de licença de construção; Alvará; Licença de construção; Building permit; Permit', renewal: '1 year', by: 'municipality' },
      desc: 'The municipality’s licence for the works, in any country.' },
    { code: 'PJ-HS', name: 'Health and Safety Plan (PSS)', section: 'Health and safety', legal: 'Directive 92/57/EEC (EU)', read: { titles: 'Plano de segurança e saúde; PSS; Health and safety plan; Construction phase plan; Site-specific safety plan; Safety plan', expiryRule: 'No expiry', by: 'self' },
      desc: 'The site’s health and safety plan. Mandatory in the EU. The Construction Phase Plan in the UK; in the US a site-specific safety plan, asked for by clients rather than by federal law.' },
  ];
  const OKEY = (pid) => 'cm-pj-mydocs-' + pid;
  const ownSaved = (pid) => { try { return JSON.parse(sessionStorage.getItem(OKEY(pid)) || '{}') || {}; } catch (e) { return {}; } };
  const ownSave = (pid, code, rec) => { const s = ownSaved(pid); s[code] = rec; try { sessionStorage.setItem(OKEY(pid), JSON.stringify(s)); } catch (e) {} };
  // as each stands: to start with, what the project's alerts say (a new project: none on file yet); then what ALMA filed
  const ownDocs = (p) => {
    const saved = ownSaved(p.id), docs = p.docs || {};
    return OWN.map((d) => {
      let status = p.isNew ? 'missing' : 'valid', exp = d.exp || p.deadline || '';
      if (!p.isNew && d.code === 'PJ-HS' && docs.miss) status = 'missing';
      if (!p.isNew && d.code === 'PJ-BP' && docs.look) { status = 'expiring'; exp = fmt3(new Date(Date.now() + 21 * 864e5)); }
      return Object.assign({}, d, { status, exp: status === 'missing' ? '' : exp, issued: '—', ref: '', by: '' }, saved[d.code] || {});
    });
  };

  window.CMProjectReq = { tplOf, EXTRA, AREAS, REQ, LEVEL, catalog, defaults, reqOf, save, picker, en, supDocs, supSave, ownDocs, ownSave };
})();
