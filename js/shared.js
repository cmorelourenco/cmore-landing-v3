/* A project shared by a link (shared.html): someone with no account (VexCivil, register.html) opens a link
   CCER Construções sent from a project's Share (js/project.js). The project itself is the project page,
   read-only and with only what CCER shared (js/project.js, on shared.html). Here: the page's own chrome. */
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
    if (key === 'here' && /[?&]id=/.test(location.search)) { location.href = 'shared.html'; return; } // a project: back to them all
    if (key === 'here') { drawer(false); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (key === 'leave') { leave('index.html'); return; }
    if (key === 'locked') { drawer(false); ask(a.title); }
  }));
})();
