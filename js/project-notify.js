/* A client added you to one of their projects: the bell says so, on every page, and the notification
   opens the project (project.html?id=), where you see only what they share with their suppliers and
   add your part of the team. Miguel's company only (the projects are its; js/projects.js NOTIFIED).
   What you've read is kept for the tab; opening the project reads it too.
   Loaded after js/profile-notify.js and before each page's notifications script, so it is counted.
   Casais, Teixeira Duarte and Mota-Engil have also invited Miguel to join a project each: those notifications
   (Casais's always first) open in place, with Accept and Decline. Accepting puts the project on Projects (js/projects.js, cm-pj-invite) and opens it,
   where ALMA walks him through adding his part (js/project-join.js); declining asks first, then the
   notification stays, saying so.
   window.CMProjectNotes: markRead(id), invites [{ id, data, state(), line(), body(), accept(), decline(done) }],
   inviteOf(id), invite (Casais's). */
window.CMProjectNotes = (() => {
  // log out: the invitations start over (not answered, unread, the project off Projects, ALMA's guide
  // and what was added to it gone), whoever logs out
  const out = document.getElementById('who-logout');
  if (out) out.addEventListener('click', () => {
    try {
      const IDS = ['CS-2027-004', 'TD-2027-011', 'ME-2027-018'];
      ['cm-pj-invite', 'cm-pj-join'].concat(IDS.map((id) => 'cm-pj-team-' + id)).forEach((k) => sessionStorage.removeItem(k));
      const n = JSON.parse(sessionStorage.getItem('cm-nt') || 'null');
      if (n) { ['read', 'arch'].forEach((g) => { if (n[g]) IDS.forEach((id) => delete n[g]['inv:' + id.toLowerCase()]); }); sessionStorage.setItem('cm-nt', JSON.stringify(n)); }
    } catch (e) {}
  }, true);
  const none = { markRead: () => {}, invites: [], inviteOf: () => null };
  // (Beatriz deals in products; the hidden test users, Walmart and AJ Lee, have no projects)
  if (['beatriz', 'walmart', 'ajlee', 'ozark', 'guest'].includes(document.documentElement.dataset.persona)) return none; // (the supplier user's one note is in its page's bell)
  const get = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  // the demo company's own projects: not the test user's, not a company added in this session
  if ((get('cm-org') || 'home') !== 'home' || /^test@c-more\.test$/i.test((get('cm-person') || {}).email || '')) return none;
  const NEW = [
    { id: 'ME-2026-131', by: 'Mota‑Engil', name: 'Data centre shell, Building C', where: 'Matosinhos', when: 'today' },
    { id: 'SN-2026-071', by: 'Sonae MC', name: 'Cold storage annex', where: 'Maia', when: '2 days ago' },
  ];
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const RKEY = 'cm-pj-note-read';
  const readSet = () => new Set(get(RKEY) || []);
  const items = new Map();
  const recount = () => {
    const n = [...document.querySelectorAll('#nt .nt-item.is-unread')].filter((i) => !i.closest('.persona-beatriz-only')).length;
    document.querySelectorAll('[data-sn-count]').forEach((c) => { c.textContent = n; if (!n) c.hidden = true; else if (c.dataset.esgShow) c.hidden = false; });
    const bell = document.getElementById('hdr-bell'); if (bell) bell.setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications');
  };
  const markRead = (id) => {
    if (!NEW.some((x) => x.id === id)) return;
    const s = readSet(); s.add(id); try { sessionStorage.setItem(RKEY, JSON.stringify([...s])); } catch (e) {}
    const a = items.get(id); if (a && a.classList.contains('is-unread')) { a.classList.remove('is-unread'); recount(); }
  };
  // ---- invitations to join a client's project: accept or decline, from the notification itself ----
  // (Casais's first, always; js/projects.js has the same projects, on Projects once accepted)
  const INVITES = [
    { id: 'CS-2027-004', by: 'Casais', name: 'Campanhã intermodal terminal, phase 2', for: 'Metro do Porto', where: 'Porto', from: '1 Feb', to: '30 Nov 2027', when: 'today' },
    { id: 'TD-2027-011', by: 'Teixeira Duarte', name: 'Matosinhos seafront promenade, stage 3', for: 'Câmara Municipal de Matosinhos', where: 'Matosinhos', from: '15 Mar', to: '31 Dec 2027', when: '2 days ago' },
    { id: 'ME-2027-018', by: 'Mota‑Engil', name: 'Gaia riverside hotel, structure', for: 'Douro Hospitality, S.A.', where: 'Vila Nova de Gaia', from: '3 May 2027', to: '28 Feb 2028', when: '5 days ago' },
  ];
  // what was answered: { <id>: { st: 'accepted' | 'declined', on } } (an older tab kept Casais's alone: { st, on })
  const IKEY = 'cm-pj-invite';
  const states = () => { const v = get(IKEY) || {}; return v.st ? { [INVITES[0].id]: v } : v; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const todayIs = () => { const d = new Date(); return `${d.getDate()} ${MON[d.getMonth()]}`; };
  // the count as js/nt-state.js keeps it (this person's list only), once it's there
  const tally = () => (window.CMNotes ? window.CMNotes.apply() : recount());
  const mk = (INV) => {
    const NT_ID = 'inv:' + INV.id.toLowerCase(), href = `project.html?id=${encodeURIComponent(INV.id)}`;
    const st = () => states()[INV.id] || {};
    const line = () => { const s = st().st; return s === 'accepted' ? 'You accepted. It&rsquo;s in your Projects.' : s === 'declined' ? 'You declined this invitation.' : `${esc(INV.for)}&rsquo;s project &middot; ${esc(INV.where)}. Open it to accept or decline.`; };
    const body = () => {
      const s = st();
      if (s.st === 'accepted') return `<p class="nt-inv-st">You accepted on ${esc(s.on)}. ${esc(INV.by)} was told.</p><div class="nt-inv-b"><a class="btn btn-quiet btn-sm" href="${href}">Open the project</a></div>`;
      if (s.st === 'declined') return `<p class="nt-inv-st">You declined on ${esc(s.on)}. ${esc(INV.by)} was told, and the project isn&rsquo;t in your Projects.</p>`;
      return `<dl class="nt-inv-dl"><div><dt>Project</dt><dd>${esc(INV.name)}</dd></div><div><dt>Client</dt><dd>${esc(INV.for)}, run by ${esc(INV.by)}</dd></div><div><dt>Where</dt><dd>${esc(INV.where)}</dd></div><div><dt>When</dt><dd>${esc(INV.from)} to ${esc(INV.to)}</dd></div></dl>
      <p>Accept and it&rsquo;s in your Projects. ${esc(INV.by)} then sees the workers, machines and materials you add, and only the documents you choose.</p>
      <div class="nt-inv-b"><button type="button" class="btn btn-quiet btn-sm" data-inv-no>Decline</button><button type="button" class="btn btn-primary btn-sm" data-inv-yes>Accept invitation</button></div>`;
    };
    const paint = () => {
      document.querySelectorAll(`[data-pj-invite="${INV.id}"]`).forEach((a) => { a.classList.remove('is-unread'); const d = a.querySelector('[data-inv-d]'); if (d) d.innerHTML = line(); });
      document.querySelectorAll(`[data-inv-body="${INV.id}"]`).forEach((b) => { b.innerHTML = body(); });
      tally();
    };
    const set = (v) => {
      const all = states(); all[INV.id] = { st: v, on: todayIs() };
      try { sessionStorage.setItem(IKEY, JSON.stringify(all)); } catch (e) {}
      const N = window.CMNotes; if (N) { N.st.read[NT_ID] = true; N.save(); }
      paint();
    };
    const accept = () => {
      set('accepted');
      // ALMA walks you through your part of it on the project (js/project-join.js)
      try { sessionStorage.setItem('cm-pj-join', JSON.stringify({ id: INV.id, passed: [], ended: false })); sessionStorage.setItem('cm-pj-toast', `You joined ${INV.name}. ${INV.by} was told.`); } catch (e) {}
      location.href = href;
    };
    const decline = (done) => ask(INV, () => { set('declined'); if (done) done(); });
    return { id: INV.id, ntId: NT_ID, data: INV, state: () => st().st || '', line, body, accept, decline };
  };
  // declining asks first (the ESG dialog: centred, Cancel and a red Decline)
  let dlg = null, dlgDone = null, dlgBack = null;
  const shut = () => { dlg.hidden = true; document.documentElement.classList.remove('dlg-open'); dlgDone = null; if (dlgBack && dlgBack.isConnected) dlgBack.focus({ preventScroll: true }); };
  const ask = (INV, done) => {
    if (!dlg) {
      dlg = document.createElement('div'); dlg.className = 'dlg nt-inv-dlg'; dlg.hidden = true;
      dlg.innerHTML = `<div class="dlg-scrim" data-inv-dx></div><div class="dlg-card" role="alertdialog" aria-modal="true" aria-labelledby="inv-dlg-t" aria-describedby="inv-dlg-p">
        <button type="button" class="dlg-x" data-inv-dx aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <div class="dlg-head"><h2 id="inv-dlg-t"></h2><p id="inv-dlg-p"></p></div>
        <div class="dlg-foot is-center"><span class="dlg-btns"><button type="button" class="btn btn-quiet" data-inv-dx>Cancel</button><button type="button" class="btn btn-primary is-danger" data-inv-dgo>Decline invitation</button></span></div></div>`;
      document.body.appendChild(dlg);
      // its clicks and keys stay in it (the bell behind stays open)
      dlg.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target.closest('[data-inv-dgo]')) { const f = dlgDone; shut(); if (f) f(); return; }
        if (e.target.closest('[data-inv-dx]')) shut();
      });
      dlg.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); shut(); return; }
        if (e.key === 'Tab') { const b = [...dlg.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); b[b.length - 1].focus(); } else if (!e.shiftKey && i === b.length - 1) { e.preventDefault(); b[0].focus(); } }
      });
    }
    dlg.querySelector('#inv-dlg-t').textContent = `Decline ${INV.by}’s invitation?`;
    dlg.querySelector('#inv-dlg-p').textContent = `${INV.name} won’t be added to your Projects, and ${INV.by} is told you declined. To join later, they’ll need to invite you again.`;
    dlgDone = done; dlgBack = document.activeElement;
    dlg.hidden = false; document.documentElement.classList.add('dlg-open');
    setTimeout(() => dlg.querySelector('.btn[data-inv-dx]').focus(), 30);
  };
  const invites = INVITES.map(mk);
  const inviteOf = (id) => invites.find((x) => x.id === id) || null;

  const nt = document.getElementById('nt'), list = nt && (nt.querySelector('.nt-list.persona-miguel-only') || nt.querySelector('.nt-list'));
  if (list) {
    const read = readSet();
    const lis = NEW.map((x) => {
      const li = document.createElement('li'), href = `project.html?id=${encodeURIComponent(x.id)}`;
      li.innerHTML = `<a href="${href}" class="nt-item${read.has(x.id) ? '' : ' is-unread'}" data-pj-note="${esc(x.id)}"><span class="nt-mark nt-info" aria-hidden="true"></span><span class="nt-body"><b>${esc(x.by)} added you to a project</b><span>${esc(x.name)} &middot; ${esc(x.where)}. Add the team you&rsquo;re bringing.</span><small>Projects &middot; ${esc(x.when)}</small></span><span class="nt-dot" aria-label="Unread"></span></a>`;
      const a = li.firstElementChild; items.set(x.id, a);
      // first in line, so the page's own handler (which goes to a section of the company page) never sees it
      a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); markRead(x.id); location.href = href; });
      return li;
    });
    // under the clients waiting on your consent, above the rest
    const asks = [...list.querySelectorAll(':scope > li')].filter((li) => li.querySelector('[data-consent]'));
    // the invitations, first of all (Casais's at the top): each opens in place, with its Accept and Decline
    const invLis = invites.map((I) => {
      const inv = document.createElement('li'); inv.className = 'nt-inv-li';
      inv.innerHTML = `<a href="#" class="nt-item${I.state() ? '' : ' is-unread'}" data-pj-invite="${esc(I.id)}" data-nt-id="${I.ntId}" aria-expanded="false" aria-controls="nt-inv-${esc(I.id)}"><span class="nt-mark nt-pend" aria-hidden="true"></span><span class="nt-body"><b>${esc(I.data.by)} has invited you to join ${esc(I.data.name)}</b><span data-inv-d>${I.line()}</span><small>Projects &middot; ${esc(I.data.when)}</small></span><span class="nt-dot" aria-label="Unread"></span></a><div class="nt-inv" id="nt-inv-${esc(I.id)}" data-inv-body="${esc(I.id)}" hidden>${I.body()}</div>`;
      const ia = inv.firstElementChild, ib = inv.lastElementChild;
      ia.addEventListener('click', (e) => {
        e.preventDefault(); e.stopImmediatePropagation();
        const on = ib.hidden; ib.hidden = !on; ia.setAttribute('aria-expanded', String(on)); inv.classList.toggle('is-open', on);
        if (ia.classList.contains('is-unread')) { ia.classList.remove('is-unread'); tally(); }
        if (on) { const b = ib.querySelector('[data-inv-yes], a.btn'); if (b) b.focus({ preventScroll: true }); }
      });
      ib.addEventListener('click', (e) => {
        if (e.target.closest('[data-inv-yes]')) { I.accept(); return; }
        if (e.target.closest('[data-inv-no]')) I.decline(() => { const a = ib.querySelector('a.btn') || ia; a.focus({ preventScroll: true }); });
      });
      return inv;
    });
    if (asks.length) asks[asks.length - 1].after(...lis); else list.prepend(...lis);
    // always the first notifications, in this order, whatever the other scripts add above them later
    const pin = () => { if (invLis.some((li, k) => list.children[k] !== li)) list.prepend(...invLis); };
    pin();
    new MutationObserver(pin).observe(list, { childList: true });
    if (!document.getElementById('nt-inv-css')) {
      const css = document.createElement('style'); css.id = 'nt-inv-css';
      css.textContent = `.nt-inv-li.is-open > .nt-item { background: var(--color-light-beige); border-radius: 0.625rem 0.625rem 0 0; }
.nt-inv { margin: 0 0 0.375rem; padding: 0.25rem 0.75rem 0.875rem 2.125rem; border-radius: 0 0 0.625rem 0.625rem; background: var(--color-light-beige); font-size: 0.8125rem; line-height: 1.45; color: var(--color-ink-muted); }
.nt-inv p { margin: 0.5rem 0 0; }
.nt-inv-dl { display: grid; gap: 0.25rem; margin: 0; }
.nt-inv-dl div { display: grid; grid-template-columns: 4.25rem minmax(0, 1fr); gap: 0.5rem; }
.nt-inv-dl dt { color: var(--color-ink-subtle); } .nt-inv-dl dd { margin: 0; color: var(--color-ink); }
.nt-inv-b { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.75rem; }
.nt-inv-st { color: var(--color-ink); }
.nt-inv-dlg { z-index: 130; }
.nt-inv-dlg .btn.is-danger { background: var(--color-critical) !important; border-color: var(--color-critical) !important; color: #fff !important; }
/* the notifications page: the row and what it opens are one grey block, edge to edge */
.nf-tbl tbody tr.nf-row.is-open, .nf-tbl tbody tr.nf-row.is-open:hover { background: var(--color-light-beige); }
.nf-tbl tbody tr.nf-row.is-open > td { border-bottom-color: transparent; background: var(--color-light-beige) !important; }
.nf-inv-row > td { padding: 0 !important; background: var(--color-light-beige); }
.nt-inv.nf-inv { margin: 0; padding: 0 1.5rem 1.25rem 3rem; border-radius: 0; background: none; }
.nf-inv .nt-inv-b { justify-content: flex-start; }`;
      document.head.appendChild(css);
    }
    recount();
    const all = document.getElementById('nt-readall');
    if (all) all.addEventListener('click', () => NEW.forEach((x) => markRead(x.id)));
  }
  return { markRead, invites, inviteOf, invite: invites[0] };
})();
