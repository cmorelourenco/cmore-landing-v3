/* The supplier user (register.html, "Supplier user"; supplier@c-more.test): a supplier that got a project
   by its share link (project.html, Share project), with no C-MORE company of its own. It sees that project
   only (every other page sends it there, in each page's head), and on it only its part (js/project.js GUEST).
   Here, the frame around it: the side menu locked but for the project, Notifications, Help & feedback and
   Log out; the company selector its company's name, nothing to switch; the header as ever, but the account
   has no menu and there's no founding-partner badge. Loaded last on project.html. */
(() => {
  if (document.documentElement.dataset.persona !== 'guest') return;
  const PJ = window.CMProjects, id = (PJ && PJ.GUEST_ID) || 'FC-2026-023', HREF = `project.html?id=${id}`;
  const LOCK = '<svg class="sn-lock" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="1.75"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/></svg>';
  const st = document.createElement('style');
  st.textContent = `
.sn-item.is-locked { color: var(--color-ink-subtle); opacity: .5; cursor: not-allowed; }
.sn-item.is-locked:hover { background: none; color: var(--color-ink-subtle); }
.sn-item.is-locked .sn-l { flex: 1; }
.sn-item .sn-lock { width: 0.875rem; height: 0.875rem; margin-left: auto; }
html[data-sn="rail"] .sn-item .sn-lock { position: absolute; right: 0.25rem; bottom: 0.25rem; width: 0.6875rem; height: 0.6875rem; margin: 0; }
html[data-persona="guest"] .sn-sub { display: none !important; }
html[data-persona="guest"] .cs-chip { cursor: default; }
html[data-persona="guest"] .cs-chip:hover { background: var(--color-surface); }
html[data-persona="guest"] .who-chip { cursor: default; }
html[data-persona="guest"] .who-chip:hover { background: none; }
html[data-persona="guest"] .who-menu { display: none !important; }`;
  document.head.appendChild(st);

  // ---- the side menu: everything locked but these ----
  const OPEN = ['Projects', 'Notifications', 'Help & feedback', 'Log out'];
  document.querySelectorAll('.sn-item').forEach((a) => {
    const t = a.getAttribute('title');
    if (t === 'Projects' && !a.classList.contains('persona-beatriz-only')) { a.setAttribute('href', HREF); a.classList.add('is-on'); a.setAttribute('aria-current', 'page'); return; }
    if (OPEN.includes(t)) return;
    a.classList.add('is-locked'); a.classList.remove('has-soon', 'is-on'); a.removeAttribute('aria-current');
    a.querySelectorAll('.cm-soon').forEach((b) => b.remove());
    a.removeAttribute('href'); a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true'); a.title = `${t} · not available with a shared project`;
    const l = a.querySelector('.sn-l'); if (l && !a.querySelector('.sn-lock')) l.insertAdjacentHTML('afterend', LOCK);
  });
  // a locked one does nothing (before the menu's own handlers)
  document.addEventListener('click', (e) => { const a = e.target.closest('.sn-item.is-locked'); if (a) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // ---- the company selector: its name, nothing to open ----
  const cs = document.querySelector('.cs-chip');
  if (cs) {
    const name = (window.CMOrgs && window.CMOrgs.home && window.CMOrgs.home.name) || 'Your company';
    const fixed = document.createElement('div');
    fixed.className = 'cs-chip'; fixed.title = name;
    fixed.innerHTML = `<span class="cs-logo"><span class="cs-mono">${name.charAt(0)}</span></span><span class="cs-id"><b></b><span class="cs-role">Supplier</span></span>`;
    fixed.querySelector('b').textContent = name;
    cs.replaceWith(fixed);
    const menu = document.getElementById('cs-menu'); if (menu) menu.remove();
  }

  // ---- the header: the account, with no menu (Log out stays in the side menu, which uses its link) ----
  const btn = document.getElementById('who-btn');
  if (btn) {
    const plainBtn = btn.cloneNode(true); // without its listeners: nothing opens
    plainBtn.removeAttribute('aria-haspopup'); plainBtn.removeAttribute('aria-expanded'); plainBtn.removeAttribute('aria-controls');
    plainBtn.setAttribute('aria-label', `Signed in as ${(plainBtn.querySelector('.who-name') || {}).textContent || 'you'}`);
    const chev = plainBtn.querySelector('.who-chev'); if (chev) chev.remove();
    btn.replaceWith(plainBtn);
  }
  // no founding-partner badge: that's CCER's (removed, not hidden: the avatar sits over its end)
  document.querySelectorAll('.top .co-founder').forEach((b) => b.remove());
  const brand = document.querySelector('.top .brand'); if (brand) { brand.setAttribute('href', HREF); brand.setAttribute('aria-label', 'C-MORE, back to the project'); }

  // ---- the breadcrumb: the project, shared with you; nothing behind it to go back to ----
  const crumbs = document.querySelector('.eco-crumbs');
  if (crumbs) {
    const back = crumbs.querySelector('.eco-crumbs-back'); if (back) back.remove();
    const trail = crumbs.querySelector('.eco-crumbs-trail'), cur = document.getElementById('pjp-crumb');
    if (trail && cur) { trail.innerHTML = '<span>Shared with you</span><span aria-hidden="true">/</span>'; trail.appendChild(cur); }
  }
})();
