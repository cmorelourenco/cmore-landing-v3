/* Notifications page (notifications.html): what's in the bell, and what came before it, in one
   table. All shows what isn't archived, Unread what's still new, Read what was opened, Archived what was put away. Search
   reads the title, the text and what it's about; Filter narrows by what it's about and how urgent.
   Open one and it's read, and it goes where the bell would take you; each row's ⋮ menu (as
   Documents') marks it read or unread, and archives it or brings it back. What's read and archived is kept for this tab
   (js/nt-state.js), so the bell shows the same. */
(() => {
  const N = window.CMNotes, rows = document.querySelector('[data-nf-rows]'); if (!N || !rows) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PRIO = { 'nt-over': 'Urgent', 'nt-pend': 'Needs a look', 'nt-info': 'For your information' };
  // what came before the bell's: already read, a few weeks back, for each demo company (the test
  // user's company is new, so it has none)
  const PAST = {
    miguel: [
      ['nt-info', 'ALMA filed your Tax Clearance Certificate', 'Valid until 14 April 2027. Clients on your projects see it now.', 'Documents', '12 Oct', 'company-details.html'],
      ['nt-info', 'You were added to EN13 resurfacing, Vila do Conde', 'Infraestruturas de Portugal · it starts on 3 November.', 'Projects', '9 Oct', 'projects.html'],
      ['nt-over', 'Workers&rsquo; compensation insurance expired', 'It ran out on 30 September. You dropped the renewed policy on 6 October.', 'Documents', '1 Oct', 'company-details.html'],
      ['nt-info', 'Sonae MC can now see your certifications', 'You allowed it on 30 September.', 'Consents', '30 Sep', 'my-company.html?filled#consents'],
      ['nt-pend', 'A fit for work certificate expires in 30 days', 'Tiago Sousa · it runs out on 28 October.', 'Documents', '28 Sep', 'company-details.html?area=workers'],
      ['nt-pend', 'ALMA couldn&rsquo;t read a crane inspection report', 'Tower crane · Liebherr 1060. You checked the dates by hand.', 'Documents', '17 Sep', 'company-details.html?area=equipment'],
      ['nt-info', 'Mota&#8209;Engil asked to see your company documents', 'You shared them on 12 September.', 'Consents', '11 Sep', 'my-company.html?filled#consents'],
      ['nt-info', 'Welcome to C&#8209;MORE', 'Your company profile is ready. Drop your documents on ALMA to fill it in.', 'Account', '10 Sep', 'my-company.html?filled'],
    ],
    beatriz: [
      ['nt-pend', 'A client asked for your Conflict Minerals Report', 'You don&rsquo;t have one on file yet. Drop it on ALMA when you do.', 'Documents', '2 Oct', 'company-details.html?open=UN-23'],
      ['nt-pend', 'Your certificate of insurance expires in 30 days', 'The earliest policy on your COI ends 1 November.', 'Documents', '2 Oct', 'company-details.html?open=UN-05'],
      ['nt-pend', 'Asankragwa Cocoa Farmers joined, with gaps', 'Their plot geolocation isn&rsquo;t in yet. ALMA asked them for it.', 'My suppliers', '24 Sep', 'suppliers.html'],
      ['nt-info', 'Belgian Cocoa Works can now see your carbon footprint reports', 'You allowed it on 12 August, with your product overview.', 'Consents', '12 Aug', 'my-company.html?filled#consents'],
      ['nt-info', 'Welcome to C&#8209;MORE', 'Veridian Harvest&rsquo;s profile is ready. Drop your documents on ALMA to fill it in.', 'Account', '10 Aug', 'my-company.html?filled'],
    ],
    walmart: [
      ['nt-pend', 'An associate&rsquo;s food handler card expires in 60 days', 'Maria Gonzalez &middot; it runs out on 5 December.', 'Documents', '6 Oct', 'company-details.html?area=workers'],
      ['nt-pend', 'Cyber insurance expires in 30 days', 'It runs out on 1 November. Drop the renewal on ALMA.', 'Documents', '2 Oct', 'company-details.html?open=UN-27'],
      ['nt-pend', 'Ozark Valley Dairy&rsquo;s insurance expires in 30 days', 'Their certificate of insurance runs out on 31 October.', 'My suppliers', '1 Oct', 'suppliers.html'],
      ['nt-pend', 'The reach truck&rsquo;s inspection needs a look', 'Powered Industrial Truck Inspection Record. Check it before its next shift.', 'Documents', '29 Sep', 'company-details.html?area=equipment'],
      ['nt-info', 'ALMA filed the tractor&rsquo;s DOT inspection', 'DOT Annual Vehicle Inspection Report &middot; valid until 12 September 2027.', 'Documents', '12 Sep', 'company-details.html?area=equipment'],
      ['nt-info', 'Welcome to C&#8209;MORE', 'Walmart&rsquo;s profile is ready. Invite your suppliers from My suppliers.', 'Account', '8 Sep', 'my-company.html?filled'],
    ],
    ajlee: [
      ['nt-pend', 'Your human rights statement expires in 60 days', 'Human Rights and Forced Labour Statement &middot; it runs out on 6 December. Walmart sees it.', 'Documents', '7 Oct', 'company-details.html?open=UN-22'],
      ['nt-info', 'Blue Ridge Outfitters found you on C&#8209;MORE', 'They may ask to see your documents. You choose what they see.', 'Consents', '18 Sep', 'my-company.html?filled#consents'],
      ['nt-info', 'Welcome to C&#8209;MORE', 'Walmart invited Carolina Knits. Drop your documents on ALMA to fill in your profile.', 'Account', '15 Sep', 'my-company.html?filled'],
    ],
    ozark: [
      ['nt-info', 'ALMA filed your cyber insurance', 'Valid until 1 April 2027.', 'Documents', '1 Apr', 'company-details.html?open=UN-27'],
      ['nt-info', 'ALMA filed your OSHA 300A summary', 'Posted 1 February to 30 April. Walmart has asked to see it, with your other health and safety papers.', 'Documents', '28 Jan', 'company-details.html?open=UN-13'],
      ['nt-info', 'Welcome to C&#8209;MORE', 'Walmart invited Ozark Valley Dairy. Drop your documents on ALMA to fill in your profile.', 'Account', '8 Jan', 'my-company.html?filled'],
    ],
  };
  const TEST = (() => { try { return /^test@c-more\.test$/i.test((JSON.parse(sessionStorage.getItem('cm-person')) || {}).email || ''); } catch (e) { return false; } })();
  const st = N.st;
  const decode = (h) => { const t = document.createElement('textarea'); t.innerHTML = h; return t.value; };
  // the bell's, as they are now (the notification scripts add theirs as the page loads)
  const fromBell = () => N.mine().map((a) => {
    const small = (a.querySelector('.nt-body small') || {}).textContent || '', [about, when] = small.split('·').map((s) => s.trim());
    const mark = (a.querySelector('.nt-mark') || {}).className || '';
    return { id: N.idOf(a), el: a, prio: (mark.match(/nt-(over|pend|info)/) || ['nt-info'])[0], t: (a.querySelector('.nt-body b') || {}).innerHTML || '',
      d: (a.querySelector('.nt-body > span') || {}).innerHTML || '', about: about || 'Other', when: when || '', unread: a.classList.contains('is-unread') };
  });
  const past = () => ((!TEST && PAST[N.persona]) || []).map(([prio, t, d, about, when, href], k) => ({ id: `past:${N.persona}:${k}`, prio, t, d, about, when, href, unread: false }));
  let all = [];
  const isUnread = (x) => (st.arch[x.id] ? false : x.id in st.read ? !st.read[x.id] : x.unread);
  const gather = () => { all = fromBell().concat(past()); };

  let tab = 'all', q = '';
  const on = { about: new Set(), prio: new Set() };
  const fold = (s) => decode(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const inTab = (x) => (tab === 'archived' ? !!st.arch[x.id] : !st.arch[x.id] && (tab === 'all' || (tab === 'unread') === isUnread(x)));
  const matches = (x) => (!q || fold(`${x.t} ${x.d} ${x.about}`).includes(q)) && (!on.about.size || on.about.has(x.about)) && (!on.prio.size || on.prio.has(x.prio));

  const ICON = {
    read: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.75 9v.906a2.25 2.25 0 0 1-1.183 1.981l-6.478 3.488M2.25 9v.906a2.25 2.25 0 0 0 1.183 1.981l6.478 3.488m8.839 2.51-4.66-2.51m0 0-1.023-.55a2.25 2.25 0 0 0-2.134 0l-1.022.55m0 0-4.661 2.51m16.5 1.615a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V8.844a2.25 2.25 0 0 1 1.183-1.981l7.5-4.039a2.25 2.25 0 0 1 2.134 0l7.5 4.039a2.25 2.25 0 0 1 1.183 1.98V19.5Z"/></svg>',
    unread: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"/></svg>',
    arch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3"/></svg>',
  };
  const DOTS = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="10" cy="16" r="1.6"/></svg>';
  const tabsEl = document.querySelector('[data-nf-tabs]'), qEl = document.querySelector('[data-q]'), readAll = document.querySelector('[data-readall]'), clear = document.querySelector('[data-clear]');
  const fBtn = document.querySelector('[data-filt-btn]'), fPanel = document.querySelector('[data-filt-panel]'), fN = document.querySelector('[data-filt-n]');
  const TICK = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clip-rule="evenodd"/></svg>';

  // an invitation to a project opens in place, as in the bell, with its Accept and Decline (js/project-notify.js)
  const PN = window.CMProjectNotes, invOf = (x) => (PN && PN.inviteOf && x && x.el && x.el.dataset.pjInvite ? PN.inviteOf(x.el.dataset.pjInvite) : null), isInv = (x) => !!invOf(x);
  const opened = new Set();
  const draw = () => {
    const list = all.filter(inTab).filter(matches);
    rows.innerHTML = list.length ? list.map((x) => {
      const u = isUnread(x), ar = !!st.arch[x.id], plain = decode(x.t), inv = isInv(x), op = inv && opened.has(x.id);
      return `<tr class="nf-row${u ? ' is-unread' : ''}${op ? ' is-open' : ''}" data-id="${esc(x.id)}" tabindex="0" role="${inv ? 'button' : 'link'}"${inv ? ` aria-expanded="${op}"` : ''} aria-label="${esc(plain)}${u ? ', unread' : ''}">
        <td><div class="nf-n"><span class="nt-mark ${x.prio}" title="${PRIO[x.prio]}"></span><div><span class="sr-only">${PRIO[x.prio]}: </span><span class="nf-t">${x.t}${u ? '<span class="nf-dot" aria-hidden="true"></span>' : ''}</span><span class="nf-d">${x.d}</span></div></div></td>
        <td>${esc(x.about)}</td><td class="nf-when">${esc(x.when)}</td>
        <td class="nf-acts"><button type="button" class="cd-up cd-kebab" data-kmenu aria-haspopup="menu" aria-expanded="false" title="More" aria-label="More for ${esc(plain)}">${DOTS}</button></td></tr>${op ? `<tr class="nf-inv-row" data-follows><td colspan="4"><div class="nt-inv nf-inv">${invOf(x).body()}</div></td></tr>` : ''}`;
    }).join('') : `<tr><td class="nf-none" colspan="4">${q || on.about.size || on.prio.size ? 'No notifications match that.' : tab === 'archived' ? 'Nothing archived yet. Archive a notification once it&rsquo;s dealt with.' : tab === 'unread' ? 'You&rsquo;re all caught up.' : tab === 'read' ? 'Nothing read yet.' : 'No notifications yet.'}</td></tr>`;
    const n = { all: all.filter((x) => !st.arch[x.id]).length, unread: all.filter(isUnread).length, read: all.filter((x) => !st.arch[x.id] && !isUnread(x)).length, archived: all.filter((x) => st.arch[x.id]).length };
    tabsEl.querySelectorAll('[data-n]').forEach((s) => { s.textContent = n[s.dataset.n] || ''; });
    readAll.hidden = tab === 'archived' || !n.unread;
    const f = on.about.size + on.prio.size; fN.textContent = f; fN.hidden = !f; clear.hidden = !f && !q;
  };
  const refresh = () => { N.save(); N.apply(); draw(); };

  // the filter: what it's about (as the notifications have it) and how urgent
  const paintFilter = () => {
    const abouts = [...new Set(all.map((x) => x.about))];
    const item = (g, v, l) => `<button type="button" class="co-menu-i" role="menuitemcheckbox" aria-checked="${on[g].has(v)}" data-g="${g}" data-v="${esc(v)}"><span class="co-menu-c">${TICK}</span>${l}<small>${all.filter((x) => inTab(x) && (g === 'about' ? x.about === v : x.prio === v)).length}</small></button>`;
    fPanel.innerHTML = '<div class="co-menu-h">About</div>' + abouts.map((a) => item('about', a, esc(a))).join('')
      + '<div class="co-menu-sep" role="separator"></div><div class="co-menu-h">Priority</div>' + Object.entries(PRIO).map(([k, l]) => item('prio', k, l)).join('');
  };
  const openF = (o) => { fPanel.hidden = !o; fBtn.setAttribute('aria-expanded', String(o)); if (o) paintFilter(); };
  fBtn.addEventListener('click', (e) => { e.stopPropagation(); openF(fPanel.hidden); });
  fPanel.addEventListener('click', (e) => {
    e.stopPropagation(); const b = e.target.closest('[data-g]'); if (!b) return;
    const s = on[b.dataset.g], v = b.dataset.v; s.has(v) ? s.delete(v) : s.add(v); paintFilter(); draw();
  });
  document.addEventListener('click', (e) => { if (!fPanel.hidden && !e.target.closest('.co-filt')) openF(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fPanel.hidden) { openF(false); fBtn.focus(); } });
  clear.addEventListener('click', () => { on.about.clear(); on.prio.clear(); q = ''; qEl.value = ''; draw(); });
  qEl.addEventListener('input', () => { q = fold(qEl.value.trim()); draw(); });
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab; tabsEl.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); draw();
  });
  readAll.addEventListener('click', () => { all.filter((x) => !st.arch[x.id]).forEach((x) => { st.read[x.id] = true; }); refresh(); });

  // a row: its buttons, or the row itself, which opens it (read) where the bell would
  const go = (x) => {
    st.read[x.id] = true; N.save();
    if (x.href) { location.href = x.href; return; }
    const a = x.el; if (a.dataset.go) location.href = 'my-company.html?filled#' + ({ docs: 'documents', consents: 'consents', projects: 'projects' }[a.dataset.go] || '');
    else location.href = a.getAttribute('href');
  };
  rows.addEventListener('click', (e) => {
    // an invitation's Accept or Decline, in the row under it
    const ir = e.target.closest('tr.nf-inv-row'), I = ir && invOf(all.find((y) => y.id === (ir.previousElementSibling || {}).dataset?.id));
    if (I && e.target.closest('[data-inv-yes]')) { I.accept(); return; }
    if (I && e.target.closest('[data-inv-no]')) { const id = ir.previousElementSibling.dataset.id; I.decline(() => { gather(); draw(); setTimeout(() => { const r = rows.querySelector(`tr[data-id="${CSS.escape(id)}"]`); if (r) r.focus({ preventScroll: true }); }, 80); }); return; }
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const x = all.find((y) => y.id === tr.dataset.id); if (!x) return;
    const k = e.target.closest('[data-kmenu]'); if (k) { e.stopPropagation(); menu.toggle(k, x); return; }
    if (isInv(x)) { st.read[x.id] = true; if (opened.has(x.id)) opened.delete(x.id); else opened.add(x.id); refresh(); const r = rows.querySelector(`tr[data-id="${CSS.escape(x.id)}"]`); if (r) r.focus({ preventScroll: true }); return; }
    go(x);
  });
  rows.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-id]')) { e.preventDefault(); e.target.click(); } });

  // a row's ⋮ menu, as Documents' (js/doc-upload.js): Mark as read (or unread), Archive (or back)
  const menu = (() => {
    let m = null, btn = null, cur = null;
    const close = (back) => { if (!m || m.hidden) return; m.hidden = true; if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('is-on'); if (back && btn.isConnected) btn.focus({ preventScroll: true }); } btn = null; };
    const build = () => {
      m = document.createElement('div'); m.className = 'cd-kmenu'; m.setAttribute('role', 'menu'); m.hidden = true; document.body.appendChild(m);
      m.addEventListener('click', (e) => {
        const it = e.target.closest('[data-k]'); if (!it) return; const x = cur; close();
        if (it.dataset.k === 'read') st.read[x.id] = isUnread(x);
        else if (st.arch[x.id]) delete st.arch[x.id]; else { st.arch[x.id] = 1; st.read[x.id] = true; }
        refresh();
      });
      m.addEventListener('keydown', (e) => {
        const its = [...m.querySelectorAll('.cd-km-i')], i = its.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length].focus(); }
        else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close(true); }
      });
      document.addEventListener('click', (e) => { if (!m.hidden && !m.contains(e.target) && !e.target.closest('[data-kmenu]')) close(); });
      addEventListener('scroll', () => close(), { passive: true, capture: true });
      addEventListener('resize', () => close());
    };
    const toggle = (b, x) => {
      if (!m) build();
      if (btn === b && !m.hidden) { close(true); return; }
      close(); btn = b; cur = x;
      const ar = !!st.arch[x.id], u = isUnread(x);
      m.innerHTML = (ar ? '' : `<button type="button" class="cd-km-i" role="menuitem" data-k="read">${u ? ICON.read : ICON.unread}${u ? 'Mark as read' : 'Mark as unread'}</button>`)
        + `<button type="button" class="cd-km-i" role="menuitem" data-k="arch">${ar ? ICON.back : ICON.arch}${ar ? 'Move back to All' : 'Archive'}</button>`;
      m.setAttribute('aria-label', b.getAttribute('aria-label')); m.hidden = false;
      b.setAttribute('aria-expanded', 'true'); b.classList.add('is-on');
      const r = b.getBoundingClientRect(), h = m.offsetHeight, up = r.bottom + 6 + h > innerHeight - 8 && r.top - 6 - h > 8;
      m.style.top = `${up ? r.top - 6 - h : r.bottom + 6}px`; m.style.left = `${Math.max(8, r.right - m.offsetWidth)}px`;
      m.querySelector('.cd-km-i').focus({ preventScroll: true });
    };
    return { toggle };
  })();

  // the bell and this page are the same notifications: a change in one shows in the other
  const nt = document.getElementById('nt');
  let t = 0; const again = () => { clearTimeout(t); t = setTimeout(() => { gather(); draw(); }, 30); };
  if (nt) { new MutationObserver((recs) => { if (recs.some((r) => r.target.closest && r.target.closest('.nt-list'))) again(); }).observe(nt, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); nt.addEventListener('click', () => setTimeout(again, 0)); }
  gather(); draw();
  addEventListener('load', again);
})();
